import test from 'node:test'
import assert from 'node:assert/strict'
import { analyze, ROOT_POLICY } from '../src/language.js'
import { index } from '../src/catalog.js'
import { simulate } from '../src/runtime.js'
import { clientInfoExample, singleCycle as defaults, generate, template } from '../src/samples.js'
import { exportProject, importProject } from '../src/project.js'

const ctx = {
  ...defaults,
  clientHostname: 'poste.example.org',
  scpClientInfo: JSON.stringify(clientInfoExample, null, 2),
}
function run(code, context = ctx) {
  const program = analyze(code)
  assert.deepEqual(program.issues, [])
  return simulate(program, context)
}

test('AuthenticationMethod renvoie la méthode choisie en STRING avec ou sans parenthèses', () => {
  const code = [
    'STRING method = MWG.AuthenticationMethod()',
    'IF NOT (EqualsCaseInsensitive(MWG.AuthenticationMethod, "swps")) THEN { END }',
    'DEBUG(method)',
  ].join('\n')
  assert.equal(defaults.authenticationMethod, 'SWPS')
  for (const authenticationMethod of ['SWPS', 'SAML', 'DIRECT', 'RBI']) {
    const result = run(code, { ...ctx, authenticationMethod })
    assert.notEqual(result.decision, 'unknown', result.reason)
    assert.deepEqual(result.vars.find(v => v.name === 'method'),
      { name: 'method', type: 'STRING', value: authenticationMethod })
    assert.equal(result.logs.some(log => log.message === 'DEBUG · SWPS'), authenticationMethod === 'SWPS')
  }
  const old = { ...ctx }
  delete old.authenticationMethod
  assert.equal(run(code, old).vars[0].value, 'SWPS')
  assert.equal(analyze('BOOLEAN flag = MWG.AuthenticationMethod()').valid, false)
  assert.equal(analyze('STRING x = MWG.AuthenticationMethod("SAML")').valid, false)
})

test('Le générateur compare la méthode choisie indépendamment du nom d’utilisateur', () => {
  const code = generate({ ...template, conditions: [
    { field: 'Authentication Method', op: 'est égal à', value: 'RBI' },
  ] })
  assert.equal(run(code, { ...ctx, authenticationMethod: 'RBI', user: '' }).decision, 'blocked')
  assert.equal(run(code, { ...ctx, authenticationMethod: 'DIRECT', user: 'test' }).decision, 'neutral')
})

test('HostName et ClientSystemInfo restent indépendants et respectent les types du catalogue', () => {
  const result = run(
    'STRING host = MWG.HostName()\n' +
    'STRING clientHostname = JSON.GetAsString(MWG.ClientSystemInfo, "systemname")\n' +
    'DEBUG(host) DEBUG(clientHostname)\n' +
    'IF host != clientHostname THEN MWG.Allow(clientHostname)',
  )
  assert.equal(result.decision, 'allowed', result.reason)
  assert.equal(result.reason, 'desktop-demo')
  assert.deepEqual(result.logs.filter((log) => log.type === 'debug').map((log) => log.message), [
    'DEBUG · poste.example.org', 'DEBUG · desktop-demo',
  ])
  assert.equal(index.has('MWG.Hostname'), false)
  for (const bad of [
    'STRING x = MWG.Hostname()',
    'BOOLEAN x = MWG.HostName()',
    'STRING x = MWG.ClientSystemInfo',
    'STRING x = JSON.GetAsString(MWG.HostName(), "av")',
    'STRING x = JSON.GetAsString(MWG.ClientSystemInfo, 1)',
  ]) assert.equal(analyze(bad).valid, false, bad)
})

test('Les 18 clés SCP se lisent sans altérer la casse, les accents et les chemins Windows', () => {
  const keys = Object.keys(clientInfoExample)
  assert.equal(keys.length, 18)
  const result = run('JSON info = MWG.ClientSystemInfo()\n' + keys.map((key, i) =>
    'STRING item' + i + ' = JSON.GetAsString(info, "' + key + '")').join('\n'))
  assert.equal(result.decision, 'neutral', result.reason)
  assert.deepEqual(result.vars.slice(1).map((v) => v.value), Object.values(clientInfoExample))
})

test('Clé absente ou nulle, propriétés propres, booléens et nombres', () => {
  const keys = ['systemname', 'SystemName', 'constructor', 'av', 'timezone', 'mcp-id']
  const result = run(keys.map((key, i) =>
    'STRING item' + i + ' = JSON.GetAsString(MWG.ClientSystemInfo, "' + key + '")').join('\n'),
    { ...ctx, scpClientInfo: '{"systemname":"PC","av":false,"timezone":0,"mcp-id":null}' })
  assert.deepEqual(result.vars.map((v) => v.value), ['PC', '', '', 'false', '0', ''])
  const empty = run('STRING h = MWG.HostName() STRING s = JSON.GetAsString(MWG.ClientSystemInfo, "systemname")', defaults)
  assert.deepEqual(empty.vars.map((v) => v.value), ['', ''])
})

test('Un contexte SCP invalide interrompt la simulation avant la première décision', () => {
  for (const scpClientInfo of ['{"a":', 'null', '[]', '"PC"', 'false']) {
    const result = run('MWG.Allow("OK")', { ...ctx, scpClientInfo })
    assert.equal(result.decision, 'unknown')
    assert.match(result.reason, /SCP Client Info/)
    assert.equal(result.steps, 0)
  }
})

test('Le générateur emploie la casse du catalogue et accepte une clé SCP personnalisée', () => {
  const code = generate({ ...template, conditions: [
    { field: 'Client Hostname', op: 'est égal à', value: ctx.clientHostname },
    { field: 'SCP Client Info', op: 'est égal à', scpKey: 'av-up-to-date', value: 'true' },
  ] })
  assert.match(code, /MWG\.HostName\(\)/)
  assert.equal(run(code).decision, 'blocked')
})

test('Les deux champs survivent au transfert du projet, les anciens projets les initialisent à vide', () => {
  const file = 'Test.mwg'
  const project = {
    file, files: { [ROOT_POLICY]: '', [file]: 'DEBUG(MWG.HostName())' }, tabs: [file],
    lists: [], configs: [], settings: { theme: 'Clair', size: 14, wrap: false }, ctx,
  }
  const saved = exportProject(project)
  assert.deepEqual(importProject(saved).ctx, ctx)
  const old = JSON.parse(saved)
  delete old.simulation.clientHostname
  delete old.simulation.scpClientInfo
  assert.deepEqual(importProject(JSON.stringify(old)).ctx, defaults)
  old.simulation.scpClientInfo = []
  assert.throws(() => importProject(JSON.stringify(old)), /scpClientInfo/)
})
