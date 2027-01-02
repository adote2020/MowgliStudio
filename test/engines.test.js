import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { analyze } from '../src/language.js'
import { simulate, simulationStatus } from '../src/runtime.js'
import { signatures } from '../src/catalog.js'
import { defaultConfigs, makeConfig } from '../src/configuration.js'
import { engineMethods } from '../src/engineSimulation.js'
import { engineExamples, validateEngines } from '../src/engineSettings.js'
import { singleCycle } from '../src/samples.js'

const example = readFileSync(new URL('../exemples/Moteurs.mwg', import.meta.url), 'utf8')
const common = { av:{}, dlp:{}, rbi:{}, ssl:{} }
const sample = (name, index) => engineExamples[name][index][1]
function run(code, engines, opts = {}) {
  const program = analyze(code)
  assert.deepEqual(program.issues, [])
  return simulate(program, { ...singleCycle, engines, ...opts })
}
const debug = result => result.logs.filter(l => l.type === 'debug').map(l => l.message.slice(8))

test('Les moteurs respectent le cycle et le blocage de la requête', () => {
  const normal = run(example, { common }, { autoResponse:true })
  assert.equal(normal.decision, 'allowed')
  assert.equal(normal.trigger, 'Web.Response')
  for (const [name,index] of [['av',1],['dlp',1],['rbi',2],['ssl',1]]) {
    const override = { [name]:sample(name,index) }
    const blocked = run(example, { common, response:override }, { autoResponse:true })
    assert.equal(blocked.decision, 'blocked')
    assert.equal(blocked.reason, name.toUpperCase())
    assert.equal(blocked.trigger, 'Web.Response')
    assert.ok(blocked.logs.some(l => l.message === 'Web.Request · Autorisé · OK'))
    const early = run(example, { common, request:override }, { autoResponse:true })
    assert.equal(early.trigger, 'Web.Request')
    assert.equal(early.decision, 'blocked')
    assert.equal(early.reason, name.toUpperCase())
    assert.ok(!debug(early).includes('Web.Response'))
  }
})

test('Un moteur absent reste indéterminé ou utilise les anciennes réponses par objet', () => {
  const code = 'DEBUG(MWG.BodyInfected(MWG.AntimalwareSetting))'
  assert.equal(run(code, {common:{ssl:{}}}).decision, 'unknown')
  const fixtures = JSON.stringify({ 'MWG.BodyInfected':{ 'MWG.AntimalwareSetting':true } })
  assert.deepEqual(debug(run(code, { common:{ssl:{}} }, { fixtures })), ['TRUE'])
  assert.deepEqual(debug(run(code, { common }, { fixtures })), ['FALSE'])
})

test('Antivirus et DLP renvoient les types attendus et acceptent une chaîne explicite', () => {
  const r = run(`MWG.AntimalwareEnableStreamScanner()
DEBUG(MWG.VirusNames(MWG.AntimalwareSetting))
DEBUG(MWG.AVMitreTags(MWG.AntimalwareSetting))
DEBUG(MWG.MalwareProbability(MWG.AntimalwareSetting))
DEBUG(MWG.DLPDictionaryMatches(MWG.DLPDictionarySetting,"Restricted"))
DEBUG(MWG.DLPClassificationMatchedTerms(MWG.DLPClassificationSetting,"Internal only"))`, {common:{av:sample('av',1),dlp:sample('dlp',2)}})
  assert.deepEqual(debug(r), ['["Demo.TestFile"]','["T1204"]','98','TRUE','["Internal only"]'])
  assert.ok(r.logs.some(l => l.message.includes('EnableStreamScanner')))
})

test('Classifieur DLP, en-têtes, corps de substitution et exclusions', () => {
  const r = run(`DLP.Classifier c = MWG.GetDLPClassifier()
DLP.Classification classificationId = ToDLPClassification("Confidential")
DEBUG(DLP.LocationMatch(c,classificationId,DLP.ScanHeaders()))
DEBUG(DLP.LocationMatch(c,classificationId,DLP.ScanAttachments()))
DLP.SetBody(c,ToDataRef("Internal only"))
DEBUG(DLP.Match(c,classificationId))
VECTOR<STRING> ignore = Split("html|pdf", "|")
DLP.SetBypassList(c,ignore)
DEBUG(DLP.Match(c,classificationId))
DEBUG(DLP.DLPServiceCallCount(c))`, { common:{dlp:sample('dlp',2)} },
    { url:'https://demo.example/file.html', headers:'X-Text: INTERNAL ONLY', requestBody:'public' })
  assert.deepEqual(debug(r), ['TRUE','FALSE','TRUE','FALSE','3'])
})

test('Le dictionnaire lit le corps reçu pendant Web.Response', () => {
  const r = run('ROUTINE CheckDLP ON ANY { DEBUG(MWG.DLPDictionaryMatches(MWG.DLPDictionarySetting)) }',
    { common:{dlp:sample('dlp',2)} }, { autoResponse:true, requestBody:'public', responseBody:'{"label":"restricted"}' })
  assert.deepEqual(debug(r), ['FALSE','TRUE'])
})

test('Les incidents DLP et les seuils restent locaux', () => {
  const r = run(`DLP.Classifier c = MWG.GetDLPClassifier()
DLP.IncidentCollector coll = DLP.StartRoutine(c, "Upload")
DLP.StartRule(coll, "UploadForm")
DLP.Add(coll, DLP.SeverityMajor(), "Demo")
DEBUG(DLP.HasAtLeast(coll, DLP.SeverityMinor()))
DEBUG(DLP.HasAtLeast(coll, DLP.SeverityCritical()))
DLP.CreateIncident(c,coll,"Local")`, {})
  assert.deepEqual(debug(r), ['TRUE','FALSE'])
  assert.ok(r.logs.some(l => l.message === 'DLP.CreateIncident · Local · Upload · 1'))
})

test('Session RBI, requêtes de contrôle et marquage privé par simulation', () => {
  const code = `DEBUG(RBI.GetSessionID())
DEBUG(RBI.IsInIsolation())
RBI.SetSiteReadOnly()
UCE.PrivateApp app = UCE.GetPrivateApp()
DEBUG(UCE.IsMarkedForRBI(app))
UCE.MarkForRBI(app)
DEBUG(UCE.IsMarkedForRBI(app))`
  const engines = { common:{rbi:sample('rbi',1)} }
  for (let i=0; i<2; i++) {
    const result = run(code, engines)
    assert.deepEqual(debug(result), ['session-demo','TRUE','FALSE','TRUE'])
    assert.ok(result.logs.some(l => l.message === 'RBI.SetSiteReadOnly'))
  }
})

test('Expiration, CN générique et contexte TLS du client', () => {
  const code = `MWG.CertificateAuthorityList ca = MWG.CreateCertificateAuthorityList()
DEBUG(MWG.ServerChainContainsViolation(MWG.CertificateVerificationSetting, ca))
DEBUG(MWG.HasMatchingCertificate(MWG.ClientContextRevProxySetting, "demo.example"))
DEBUG(MWG.IsSSLClientContextApplied())
MWG.SetSSLClientContextFwdProxy(MWG.ClientContextFwdProxySetting)
DEBUG(MWG.IsSSLClientContextApplied())
DEBUG(MWG.HasMatchingCertificate(MWG.ClientContextRevProxySetting, "sub.demo.example"))`
  for (const [index,violation] of [[0,'FALSE'],[1,'TRUE'],[2,'TRUE'],[3,'TRUE']]) {
    const r = run(code, { common:{ssl:{ ...sample('ssl',index),cn:'*.example' }} })
    assert.deepEqual(debug(r), [violation,'TRUE','FALSE','TRUE','FALSE'])
  }
})

test('Chaque surcharge des quatre moteurs se valide et s’exécute dans une règle', () => {
  const configs = [...defaultConfigs]
  for (const type of ['RBI.ClipboardControlList','UCE.FileTransferControlList'])
    configs.push(makeConfig({ type, description:'', id:'MWG.' + type.split('.')[1] }, configs))
  const argumentsByType = {
    'DLP.Classifier':'MWG.GetDLPClassifier()',
    'DLP.IncidentCollector':'DLP.StartRoutine(MWG.GetDLPClassifier(), "Test")',
    'DLP.Classification':'ToDLPClassification("Demo")',
    'MWG.CertificateAuthorityList':'MWG.CreateCertificateAuthorityList()',
    'UCE.PrivateApp':'UCE.GetPrivateApp()', DATAREF:'ToDataRef("Demo")',
    'VECTOR<STRING>':'Split("doc|jpg", "|")', BOOLEAN:'TRUE', NUMBER:'1', STRING:'"Demo"',
  }
  for (const s of signatures.filter(s => engineMethods.has(s.name))) {
    const params = s.args.map(type => argumentsByType[type] ?? configs.find(c => c.type === type)?.id)
    const call = s.name + '(' + params.join(', ') + ')'
    const code = s.result === 'VOID' ? call : s.result + ' valueTest = ' + call
    const program = analyze(code, [], [], configs)
    const r = simulate(program, { ...singleCycle, engines:{ common } })
    assert.deepEqual(program.issues, [], code)
    assert.equal(r.decision, 'neutral', code + ' · ' + r.reason)
  }
})

test('Référence et validation des scénarios de moteur', () => {
  for (const [name, presets] of Object.entries(engineExamples))
    for (const [,values] of presets) validateEngines({ common:{[name]:values} })
  for (const invalid of [null,{other:{}},{response:{av:{probability:101}}},{request:{dlp:{location:'other'}}},
    {common:{ssl:{days:1.2}}},{common:{rbi:{isolated:'true'}}},{common:{av:{tags:[1]}}}])
    assert.throws(() => validateEngines(invalid))
  for (const name of engineMethods) {
    const items = signatures.filter(s => s.name === name)
    assert.ok(items.length, name)
    for (const item of items) assert.notEqual(simulationStatus(item), 'unavailable', item.label)
  }
})
