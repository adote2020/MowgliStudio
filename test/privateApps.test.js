import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { analyze, analyzeProject } from '../src/language.js'
import { simulate, simulationStatus, createSimulation } from '../src/runtime.js'
import { singleCycle, defaults } from '../src/samples.js'
import { uceDefaults, validateUCE, privateAppMethods } from '../src/privateApps.js'
import { signatures } from '../src/catalog.js'

const demo = readFileSync(new URL('../exemples/Applications_Privees.mwg', import.meta.url), 'utf8')
const url = 'https://rh.example.org/jobs'
const debug = result => result.logs.filter(l => l.type === 'debug').map(l => l.message.slice(8))
function run(code, ctx = {}) {
  const program = analyze(code)
  assert.deepEqual(program.issues, [])
  const result = simulate(program, { ...singleCycle, url, ...ctx })
  assert.notEqual(result.decision, 'unknown', result.reason)
  return result
}

test('Exemple UCE, quatre applications et refus de l’accès par navigateur à Git', () => {
  const result = run(demo)
  assert.deepEqual(debug(result), ['Atlas RH','app-101','["RH","Interne"]','HTTPS','Paris-01','cert-rh',
    'TRUE','FALSE','TRUE','101'])
  assert.equal(result.decision, 'allowed')
  const git = run(demo,{uce:{...uceDefaults,selected:'app-103'}})
  assert.equal(git.decision, 'blocked')
  assert.equal(debug(git)[3], 'SSH')
  assert.equal(debug(run(demo,{url:'https://demo.lab.example.org/'}))[0], 'Nova Lab')
  assert.equal(debug(run(demo,{url:'https://finance.example.org/'}))[0], 'Orion Finance')
})

test('Sans détection, les contrôles NULL, Valid et IsPrivateApp concordent', () => {
  const code = [
    'UCE.PrivateApp app=UCE.GetPrivateApp()','DEBUG(app == NULL)','DEBUG(Valid(app))',
    'DEBUG(UCE.IsPrivateApp(app))','DEBUG(app)','DEBUG(UCE.Name(app))','DEBUG(UCE.AppGroups(app))',
    'UCE.MarkForRBI(app)','DEBUG(UCE.IsMarkedForRBI(app))',
  ].join('\n')
  for (const ctx of [{uce:{apps:[]}},{uce:{...uceDefaults,selected:''}, engines:{common:{rbi:{marked:true}}}},
    {url:'https://lab.example.org'},{url:'https://notlab.example.org'},{url:'https://rh.example.org.bad'}]) {
    const result = run(code,ctx)
    assert.deepEqual(debug(result), ['TRUE','FALSE','FALSE','NULL','""','[]','FALSE'])
    assert.equal(result.vars[0].value, 'NULL')
  }
})

test('Application ajoutée, priorité à l’hôte exact puis au suffixe le plus précis', () => {
  const apps = ['*.example.org','*.dev.example.org','Api.Dev.Example.Org.'].map((domain,i) =>
    ({id:'000' + i,name:'App ' + i,domain}))
  const code = 'DEBUG(UCE.ID(UCE.GetPrivateApp()))'
  for (const [domain,id] of [['rh.example.org','0000'],['sub.dev.example.org','0001'],['API.dev.example.org:8443','0002']])
    assert.deepEqual(debug(run(code,{url:'https://' + domain + '/path',uce:{apps}})), [id])
  assert.deepEqual(debug(run(code,{uce:{apps,selected:'0002'}})), ['0002'])
})

test('Une réécriture de l’URL réévalue la détection et conserve la première application', () => {
  const code = [
    'UCE.PrivateApp a = UCE.GetPrivateApp()', 'UCE.MarkForRBI(a)',
    'MWG.SetRaw(MWG.Url(), "https://git.example.org/")','UCE.PrivateApp b = UCE.GetPrivateApp()',
    'DEBUG(UCE.Name(a))','DEBUG(UCE.Name(b))','DEBUG(UCE.IsMarkedForRBI(a))','DEBUG(UCE.IsMarkedForRBI(b))',
  ].join('\n')
  assert.deepEqual(debug(run(code)), ['Atlas RH','Forge Git','TRUE','FALSE'])
  assert.deepEqual(debug(run(code,{uce:{...uceDefaults,selected:'app-101'}})), ['Atlas RH','Atlas RH','TRUE','TRUE'])
})

test('Les profils du terminal se comparent sans tenir compte de la casse', () => {
  const uce = {...uceDefaults,profiles:['MaNaGeD','VPN']}
  assert.deepEqual(debug(run([
    'VECTOR<UCE.DeviceProfile> profiles=UCE.GetClientDeviceProfiles()',
    'DEBUG(Size(profiles))','DEBUG(UCE.ContainsProfile(profiles,"managed"))',
    'DEBUG(MWG.ListLastMatches())','DEBUG(UCE.ContainsProfile(profiles,"personal"))',
  ].join('\n'),{uce})), ['2','TRUE','MaNaGeD','FALSE'])
  assert.equal(debug(run(demo,{uce})).at(-2), 'FALSE')
})

test('Le tag et le marquage RBI sont partagés dans CALL et Web.Response, puis réinitialisés', () => {
  const p = analyzeProject({
    'main.mwg':'ROUTINE Main ON ANY { DEBUG(UCE.GetTagID()) DEBUG(UCE.IsMarkedForRBI(UCE.GetPrivateApp())) IF Trigger()=="Web.Request" THEN CALL "Child" }',
    'child.mwg':'ROUTINE Child ON ANY { UCE.MarkForRBI(UCE.GetPrivateApp()) UCE.ApplyTagID(400) }',
  }, 'main.mwg')
  assert.deepEqual(p.issues,[])
  const ctx = {...defaults,url,uce:{...uceDefaults,tagId:25}}
  for (let n=0;n<2;n++) assert.deepEqual(debug(simulate(p,ctx)), ['25','FALSE','400','TRUE'])
  assert.equal(ctx.uce.apps[0].marked,false)
  assert.equal(ctx.uce.tagId,25)
})

test('Le point d’arrêt conditionnel lit l’application courante', () => {
  const p = analyzeProject({'demo.mwg':'UCE.PrivateApp a=UCE.GetPrivateApp()\nDEBUG(UCE.ID(a))'},'demo.mwg')
  const session = createSimulation(p,{...singleCycle,url})
  const pause = session.resume(new Map([['demo.mwg',new Map([[2,'UCE.Name(a)=="Atlas RH"']])]]))
  assert.equal(pause.decision,'paused')
  assert.equal(pause.vars[0].type,'UCE.PrivateApp')
  assert.deepEqual(debug(session.resume()),['app-101'])
})

test('Validation du catalogue UCE et des références à la sélection', () => {
  const first = uceDefaults.apps[0]
  for (const bad of [null, {}, {apps:[null]}, {apps:[first,{...first,id:'APP-101',domain:'other.org'}]},
    {apps:[first,{...first,id:'other',domain:'RH.example.org.'}]}, {apps:[],selected:'404'},
    {apps:[],tagId:-1}, {apps:[],profiles:'Managed'}]) assert.throws(() => validateUCE(bad))
  for (const patch of [{name:''},{id:'  '},{domain:'*'},{domain:'https://example.org/'},
    {domain:'*example.org'},{sticky:1},{browser:'false'},{groups:[1]},{protocol:' '}])
    assert.throws(() => validateUCE({apps:[{...first,...patch}]}))
})

test('Les méthodes UCE du catalogue sont signalées dans la référence', () => {
  const items = signatures.filter(s => privateAppMethods.includes(s.name))
  assert.equal(items.length, 17)
  for (const item of items) assert.notEqual(simulationStatus(item),'unavailable',item.label)
  assert.equal(simulationStatus(items.find(s=>s.name==='UCE.GetPrivateApp')), 'configurable')
})
