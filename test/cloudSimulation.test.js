import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { singleCycle as defaults } from '../src/samples.js'
import { analyze, analyzeProject } from '../src/language.js'
import { simulate, simulationStatus } from '../src/runtime.js'
import { signatures } from '../src/catalog.js'
import { cloudExample, appRisks, urlRisks, validateCloud, cloudAPI } from '../src/cloudSimulation.js'
import { coverageCsv } from '../src/coverage.js'
import { makeConfig, defaultConfigs } from '../src/configuration.js'

const ctx = { ...defaults, url: 'https://example.org/', cloud: cloudExample }
const debug = result => result.logs.filter(log => log.type === 'debug').map(log => log.message.slice(8))
function run(code, cloud = {}, decision = 'neutral') {
  const p = analyze(code)
  assert.deepEqual(p.issues, [])
  const r = simulate(p, { ...ctx, cloud: { ...cloudExample, ...cloud } })
  assert.equal(r.decision, decision, r.reason)
  return debug(r)
}

test('Exemple Cloud, identifiants texte et décision modifiable', () => {
  const code = readFileSync(new URL('../exemples/Cloud_Risques.mwg', import.meta.url), 'utf8')
  assert.deepEqual(run(code, {}, 'blocked'), ['Demo Drive','High','35','Suspicious','00123:Upload'])
  assert.equal(run(code, { appRisk: 'Low' })[1], 'Low')
})

test('Un identifiant de configuration reste prioritaire pour le service et ses groupes', () => {
  const config = makeConfig({ id: 'CloudServiceID', type: 'MWG.ApplicationType', description: '', value: '005' }, defaultConfigs)
  const p = analyze('MWG.ApplicationServiceGroupType grp = "Storage" DEBUG(MWG.ApplicationID()) DEBUG(MWG.CloudServiceID) DEBUG(MWG.ApplicationServiceGroup(grp))', [], [], [...defaultConfigs, config])
  assert.deepEqual(p.issues, [])
  assert.deepEqual(debug(simulate(p, ctx)), ['005','005','["005"]'])
})

test('Identités, activité et groupes typés, propagation entre routines et remise à zéro', () => {
  const p = analyzeProject({
    a: 'ROUTINE A ON ANY { DEBUG(MWG.ApplicationID()) CALL "B" DEBUG(MWG.ApplicationID) DEBUG(MWG.CloudServiceID()) DEBUG(MWG.ApplicationServiceName()) }',
    b: 'ROUTINE B ON ANY { MWG.SetApplicationActivity("Read_only") }',
  }, 'a')
  assert.equal(p.valid, true)
  for (let i=0; i<2; i++)
    assert.deepEqual(debug(simulate(p,ctx)), ['00123','00123:Read_only','00123','Demo Drive:Read_only'])
  assert.deepEqual(run([
    'MWG.ApplicationServiceGroupType grp = "Storage"',
    'VECTOR<MWG.ApplicationServiceGroupType> groups = ["One","Storage"]',
    'VECTOR<MWG.ServiceGroupAndActivityType> pairs = ["Storage:Upload"]',
    'VECTOR<MWG.ServiceCategoryAndActivityType> categories = ["Productivity:Upload"]',
    'VECTOR<MWG.ServiceSubCategoryAndActivityType> sub = ["12:Upload"]',
    'DEBUG(MWG.ApplicationIsInServiceGroup(grp)) DEBUG(MWG.ApplicationServiceGroup(grp))',
    'DEBUG(MWG.ServiceIsContainedInServiceGroups(groups)) DEBUG(MWG.ServiceAndActivityContained(pairs))',
    'MWG.SetApplicationActivity("Upload") DEBUG(MWG.ServiceAndActivityContained(pairs))',
    'DEBUG(MWG.ServiceAndActivityContained(categories)) DEBUG(MWG.ServiceAndActivityContained(sub))',
    'DEBUG(MWG.ApplicationCategory()) DEBUG(MWG.ApplicationSubCategory())',
    'DEBUG(ToString(MWG.ApplicationCategoryID)) DEBUG(ToString(MWG.ApplicationSubCategoryID))',
    'DEBUG(MWG.InTheCloud()) DEBUG(MWG.ApplicationID() == "00123:Upload")',
  ].join('\n'), {groups: 'Storage = 00123, 00345'}), ['TRUE','["00123","00345"]','TRUE','FALSE','TRUE','TRUE','TRUE','Productivity','Storage','10','12','TRUE','TRUE'])
  for (const token of ['-Upload','_invalid','two words','A1',''])
    assert.match(simulate(analyze('MWG.SetApplicationActivity("' + token + '")'),ctx).reason, /Activité invalide/)
})

test('Niveaux de risques indépendants des scores et des deux moteurs de catégorisation', () => {
  for (const appRisk of appRisks) {
    const flags = appRisks.map(risk => 'DEBUG(MWG.ApplicationHas' + risk + (risk === 'Unverified' ? 'Risc' : 'Risk') + '())')
    assert.deepEqual(run('DEBUG(MWG.ApplicationRisk()) DEBUG(MWG.ApplicationRiskType()) ' + flags.join(' '), { appRisk }),
      ['75',appRisk,...appRisks.map(r => r === appRisk ? 'TRUE' : 'FALSE')])
  }
  for (const setting of ['MWG.InternalSetting','MWG.UrlCategorizationSetting']) {
    for (const urlRisk of urlRisks) {
      const flags = urlRisks.map(risk => 'DEBUG(MWG.UrlHas' + risk + 'Risk(' + setting + '))')
      assert.deepEqual(run(flags.join(' '), { urlRisk }), urlRisks.map(r => r === urlRisk ? 'TRUE' : 'FALSE'))
    }
    const checks = ['UrlCategorizationCloudLookupDone','UrlCategorizedByCloundLookup','UrlCategorizedByDCC','UrlCategorizedByForwardDNS']
      .map(name => 'DEBUG(MWG.' + name + '(' + setting + '))').join(' ')
    assert.deepEqual(run(checks), ['TRUE','TRUE','FALSE','FALSE'])
    assert.deepEqual(run(checks, { source:'DCC', lookup:true }), ['TRUE','FALSE','TRUE','FALSE'])
    assert.deepEqual(run(checks, { source:'Network' }), ['FALSE','FALSE','FALSE','TRUE'])
  }
})

test('Réputation par URL, changement de destination et absence de données', () => {
  const overrides = [{ url:'https://demo.example/path', risk:'High', label:'Bad', score:'-20' }]
  assert.deepEqual(run([
    'DEBUG(MWG.URLReputation(MWG.UrlCategorizationSetting, "https://DEMO.example:443/path#one"))',
    'DEBUG(MWG.URLReputationString(MWG.UrlCategorizationSetting, "https://demo.example/path"))',
    'MWG.Set(MWG.Url(), "https://demo.example/path") DEBUG(MWG.UrlHasHighRisk(MWG.InternalSetting))',
    'MWG.SetHost(MWG.Url(), "other.example") DEBUG(MWG.UrlHasUnverifiedRisk(MWG.InternalSetting))',
    'DEBUG(MWG.URLReputation(MWG.InternalSetting)) DEBUG(MWG.URLReputationString(MWG.InternalSetting))',
  ].join('\n'), {overrides}), ['-20','Bad','TRUE','TRUE','0','Unverified'])
  assert.throws(() => validateCloud({ overrides: [...overrides, ...overrides] }))
  for (const bad of [{urlRisk:'Low'}, {activity:'!'}, {body:'bad'}, {appScore:'3.8'}, {lookup:1}, {overrides:null}])
    assert.throws(() => validateCloud(bad))
})

test('Réputation du contenu, TIE et état RBI simulés localement', () => {
  for (const setting of ['MWG.InternalSetting','MWG.UrlCategorizationSetting']) {
    const code = ['Known','Good','Bad'].map(s => 'DEBUG(MWG.BodyReputationIs' + s + '(' + setting + '))').join(' ')
    assert.deepEqual(run(code, {body:'Unknown'}), ['FALSE','FALSE','FALSE'])
    assert.deepEqual(run(code, {body:'Good'}), ['TRUE','TRUE','FALSE'])
    assert.deepEqual(run(code, {body:'Bad'}), ['TRUE','FALSE','TRUE'])
  }
  assert.deepEqual(run('DEBUG(MWG.TIEFileReputation(MWG.TIEFileReputationSetting)) ' +
    'RBI.ApplyRiskyWebSettings(TRUE,FALSE,FALSE,TRUE,FALSE,TRUE,FALSE,FALSE) DEBUG(RBI.UrlIsRisky()) DEBUG(RBI.IsRiskyWebSession())',
    {riskyUrl:true}), ['85','TRUE','FALSE'])
})

test('Couverture des surcharges Cloud et export CSV de la référence filtrée', () => {
  const methods = Object.keys(cloudAPI(ctx, {url:ctx.url}))
  const rows = signatures.filter(s => methods.includes(s.name))
  assert.deepEqual(new Set(rows.map(s => s.name)), new Set(methods))
  assert.ok(rows.every(s => ['configurable','partial'].includes(simulationStatus(s))))
  const csv = coverageCsv(rows)
  assert.equal(csv.trim().split('\r\n').length,rows.length + 1)
  assert.match(csv,/MWG.URLReputation\(MWG.UrlCategorizationSetting, STRING\) → NUMBER/)
  assert.match(csv,/Partielle/)
  assert.doesNotMatch(csv,/MWG.DNSLookupHost|Demo Drive/)
})
