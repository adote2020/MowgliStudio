import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { analyze, analyzeProject } from '../src/language.js'
import { simulate, simulationStatus, createSimulation } from '../src/runtime.js'
import { defaults, singleCycle } from '../src/samples.js'
import { uceDefaults } from '../src/privateApps.js'
import { validateServices, createUCEServices } from '../src/uceServices.js'
import { signatures } from '../src/catalog.js'

const demo = readFileSync(new URL('../exemples/UCE_Egress.mwg', import.meta.url), 'utf8')
const debug = result => result.logs.filter(l => l.type === 'debug').map(l => l.message.slice(8))
const network = { dns:[], OutboundIPFromPool:['198.51.100.10','192.0.2.11'], OutboundPort:5050 }
function run(source, services = {}, ctx = {}) {
  const program = analyze(source)
  assert.deepEqual(program.issues, [])
  const result = simulate(program, { ...singleCycle, ...ctx, uce:{ ...uceDefaults, services } })
  assert.notEqual(result.decision, 'unknown', result.reason)
  return result
}

test('Exemple complet et expiration à la frontière Web.Response', () => {
  const initial = simulate(analyze(demo), defaults)
  const messages = debug(initial)
  assert.deepEqual(messages.slice(0,4), ['FR','100','TRUE','192.0.2.35'])
  assert.deepEqual(JSON.parse(messages[4]), JSON.parse(messages[6]))
  assert.equal(messages[5], 'TRUE')
  assert.equal(messages[7], 'TRUE')
  const expired = run(demo, { country:'be', seats:0, responseDelay:30 }, { autoResponse:true })
  assert.deepEqual(debug(expired).slice(0,2), ['BE','0'])
  assert.equal(debug(expired).at(-1), 'FALSE')
  assert.deepEqual(expired.http.coaching,[{id:'training',remaining:0}])
})

test('IPv6 dédiée, profil inactif, choix inchangé puis repli sur la sortie réseau', () => {
  const r = run([
    'DEBUG(UCE.CustomEgressAvailable("Backup"))', 'DEBUG(UCE.CustomEgressAvailable("unknown"))',
    'UCE.ApplyCustomEgress("Brussels")', 'DEBUG(MWG.OutboundIPFromPool(0))',
    'UCE.ApplyCustomEgress("Backup")', 'DEBUG(MWG.OutboundIPFromPool(0))',
    'UCE.EnforceCustomEgressIP("unknown")', 'DEBUG(MWG.OutboundIPFromPool(0))',
    'DEBUG(MWG.OutboundIPFromPool(1))', 'DEBUG(MWG.OutboundPort())',
  ].join('\n'), {}, {network})
  assert.deepEqual(debug(r), ['FALSE','FALSE','2001:db8::36','2001:db8::36','198.51.100.10','192.0.2.11','5050'])
  assert.deepEqual(r.http.network.egress, {id:'', ip:'198.51.100.10', dedicated:false})
  assert.deepEqual(network.OutboundIPFromPool,['198.51.100.10','192.0.2.11'])
  assert.equal(run('UCE.EnforceCustomEgressIP("Backup")').http.network.egress.ip,'192.0.2.1')
})

test('La surcharge stricte applique MWG.BlockSetting et interrompt aussi le cycle automatique', () => {
  for (const id of ['Backup','unknown']) {
    const r = run('UCE.EnforceCustomEgressIP("' + id + '",MWG.default_block_setting)\nDEBUG("end")', {}, {autoResponse:true})
    assert.equal(r.decision,'blocked')
    assert.match(r.reason,/MWG\.default_block_setting/)
    assert.equal(r.trigger,'Web.Request')
    assert.equal(r.http.status,undefined)
    assert.deepEqual(debug(r),[])
  }
  const ok = run('UCE.EnforceCustomEgressIP("New",MWG.BlockSetting)\nDEBUG(MWG.OutboundIPFromPool(0))',
    {egress:[{id:'New',ip:'203.0.113.10',available:true}]})
  assert.deepEqual(debug(ok),['203.0.113.10'])
})

test('La connexion JSON utilise les identifiants, la destination, le DNS local et les réponses personnalisées', () => {
  const r = run([
    'UCE.ApplyCustomEgress("Paris")','DEBUG(UCE.GetOutboundConnectionInfo("example.org"))',
    'DEBUG(UCE.GetOutboundConnectionInfo(MWG.ConnectionID()))',
    'DEBUG(UCE.GetOutboundConnectionInfo("Paris"))',
    'DEBUG(UCE.GetOutboundConnectionInfo("absent.example"))',
    'DEBUG(JSON.GetAsString(UCE.GetOutboundConnectionInfo("custom"),"region"))',
  ].join('\n'), {connections:{custom:{region:'EU'}}})
  const [host, byId, active, missing, region] = debug(r)
  assert.deepEqual(JSON.parse(host), {destination:'example.org',destinationIP:'192.0.2.10',outboundIP:'192.0.2.35',
    outboundPort:49153,egressId:'Paris',dedicated:true,ingressCountry:'FR'})
  assert.equal(byId,active)
  assert.equal(missing,'{}')
  assert.equal(region,'EU')
})

test('Sessions initiales, renouvellement, durée nulle ou négative et expiration en temps actif', () => {
  let ms = 0
  const { api, snapshot } = createUCEServices({sessions:[{id:'a',ttl:5},{id:'old',ttl:0}]},
    {isResponse:false}, {}, () => {}, () => {}, () => ms)
  const start = api['UCE.StartCoachingSession'], active = api['UCE.IsCoachingSessionActive']
  assert.ok(active('a'))
  assert.ok(!active('old'))
  start('b', 0)
  start('c', -1)
  assert.ok(!active('b') && !active('c'))
  ms = 4999
  start('a', 2)
  start('a', 0)
  ms = 5000
  assert.ok(active('a'))
  assert.equal(snapshot()[0].remaining,2)
  ms = 6999
  assert.ok(!active('a'))
})

test('Les pauses ne consomment pas la durée restante et les états ne fuient pas vers une autre simulation', () => {
  const code = 'DEBUG(UCE.IsCoachingSessionActive("t"))\nUCE.StartCoachingSession("t",1)\nDEBUG(UCE.IsCoachingSessionActive("t"))'
  const p = analyzeProject({'demo.mwg':code},'demo.mwg')
  let clock = 0
  const session = createSimulation(p,singleCycle,() => clock)
  const pause = session.resume(new Map([['demo.mwg',new Set([3])]]))
  assert.equal(pause.decision,'paused')
  clock += 5000
  assert.deepEqual(debug(session.resume()),['FALSE','TRUE'])
  assert.deepEqual(debug(simulate(p,singleCycle)),['FALSE','TRUE'])
})

test('Sortie et session communes aux sous-routines, puis à la réponse', () => {
  const p = analyzeProject({
    'main.mwg':'ROUTINE Main ON ANY { IF Trigger()=="Web.Request" THEN CALL "Child" DEBUG(UCE.IsCoachingSessionActive("A")) DEBUG(MWG.OutboundIPFromPool(0)) }',
    'child.mwg':'ROUTINE Child ON ANY { UCE.StartCoachingSession("A",120) UCE.ApplyCustomEgress("Paris") }',
  }, 'main.mwg')
  assert.deepEqual(p.issues,[])
  assert.deepEqual(debug(simulate(p,defaults)), ['TRUE','192.0.2.35','TRUE','192.0.2.35'])
  const response = run('DEBUG(UCE.IsCoachingSessionActive("A"))',
    {responseDelay:90,sessions:[{id:'A',ttl:50}]},{trigger:'Web.Response'})
  assert.deepEqual(debug(response),['TRUE'])
})

test('Contrôle des profils, des durées et des réponses de connexion', () => {
  const row = { id:'test', ip:'192.0.2.20', available:true }
  for (const input of [null, {egress:[row,row]}, {egress:[{...row,ip:'invalid'}]},
    {egress:[{...row,available:1}]}, {country:'FRA'}, {seats:-1}, {responseDelay:-1},
    {sessions:[{id:'',ttl:2}]}, {sessions:[{id:'x',ttl:1.5}]}, {connections:{host:[]}}])
    assert.throws(() => validateServices(input))
})

test('Toutes les signatures UCE sont reconnues par la référence', () => {
  const uce = signatures.filter(s => s.name.startsWith('UCE.'))
  assert.equal(uce.length,26)
  assert.deepEqual(uce.filter(s => simulationStatus(s)==='unavailable'),[])
  assert.equal(simulationStatus(uce.find(s => s.name === 'UCE.GetOutboundConnectionInfo')),'partial')
})
