import test from 'node:test'
import assert from 'node:assert/strict'
import { analyze, analyzePolicy } from '../src/language.js'
import { createSimulation, simulate } from '../src/runtime.js'
import { defaultConfigs } from '../src/configuration.js'
import { singleCycle as defaults } from '../src/samples.js'
import { ruleEvents } from '../src/ruleSettings.js'

function run(program) {
  assert.deepEqual(program.issues, [])
  const result = simulate(program, defaults)
  assert.notEqual(result.decision, 'unknown', result.reason)
  return result
}
const debug = (r) => r.logs.filter((log) => log.type === 'debug').map((log) => log.message.slice(8))
const connection = (r) => r.vars.filter((v) => v.connection)

test('Groupes Azure convertis en chaîne et relus dans DEBUG', () => {
  const configs = defaultConfigs.map((c) => c.id === 'MWG.AzureDirLookupSetting'
    ? { ...c, azureGroups: { adote: ['Groupe A', 'VPN'] } } : c)
  const code = [
    'ROUTINE Get_AD_Group ON (Web.Request, Web.Response, EmbeddedObject) [enabled="true"] {',
    '  VECTOR<STRING> usergroups_simulation = MWG.UserGroups',
    '  VECTOR<STRING> usergroups_from_azure = MWG.GetUserAzureGroups(MWG.AzureDirLookupSetting, "adote")',
    '  MWG.ConnectionVariablesAdd("usergroups_azure", usergroups_from_azure.ToString)',
    '  DEBUG(usergroups_simulation)',
    '  DEBUG(usergroups_from_azure)',
    '  DEBUG(MWG.ConnectionVariablesGet("usergroups_azure"))',
    '}',
  ].join('\n')
  const result = run(analyze(code, [], [], configs))
  assert.deepEqual(debug(result), ['["Employés","IT"]', '["Groupe A","VPN"]', '["Groupe A","VPN"]'])
  assert.deepEqual(connection(result), [
    { name: 'usergroups_azure', type: 'STRING', value: '["Groupe A","VPN"]', connection: true },
  ])
  assert.equal(result.history.filter((s) => s.line === 4).length, 1)
  assert.equal(analyze(code.replace('usergroups_from_azure.ToString)', 'usergroups_from_azure)')).valid, false)
})

test('Mémoire séparée des UDV et des locales, remplacement et suppression préservant les instantanés', () => {
  const p = analyze([
    'STRING x="locale"',
    'MWG.SetUserDefinedVar("x", TRUE)',
    'MWG.ConnectionVariablesAdd("x", "première")',
    'MWG.ConnectionVariablesAdd("x", MWG.ConnectionVariablesGet("x") + " suite")',
    'STRING lecture = MWG.ConnectionVariablesGet("x")',
    'MWG.ConnectionVariablesRemove("x")',
    'DEBUG(lecture) DEBUG(x) DEBUG(MWG.UserDefinedVar("x"))',
    'DEBUG(MWG.ConnectionVariablesHave("x")) DEBUG(MWG.ConnectionVariablesGet("x"))',
  ].join('\n'))
  const result = run(p)
  assert.deepEqual(debug(result), ['première suite', 'locale', 'TRUE', 'FALSE', '""'])
  assert.deepEqual(connection(result), [])
  assert.deepEqual(result.history.filter((s) => s.changedConnection === 'x').map((s) => connection(s)[0].value),
    ['première', 'première suite'])
  assert.equal(connection(result.history.find((s) => s.line === 6)).length, 0)
})

test('Clé absente ou vide, casse, branches ignorées et réinitialisation entre simulations', () => {
  const p = analyze('DEBUG(MWG.ConnectionVariablesHave("k"))\n' +
    'MWG.ConnectionVariablesRemove("absente") MWG.ConnectionVariablesAdd("k", "")\n' +
    'IF FALSE THEN MWG.ConnectionVariablesAdd("k", "ignorée")\n' +
    'DEBUG(MWG.ConnectionVariablesGet("k")) DEBUG(MWG.ConnectionVariablesHave("k"))\n' +
    'DEBUG(MWG.ConnectionVariablesHave("K")) MWG.Block("stop") MWG.ConnectionVariablesRemove("k")')
  for (let i = 0; i < 2; i++) {
    const result = run(p)
    assert.deepEqual(debug(result), ['FALSE', '""', 'TRUE', 'FALSE'])
    assert.equal(connection(result)[0].value, '')
  }
})

test('Clés calculées et mémoire partagée entre CALL, INCLUDE, points d’arrêt et Ruleset', t => {
  t.mock.method(performance, 'now', () => 0) // Comparer les deux exécutions à horloge constante.
  const files = {
    'p.mwg': 'ROUTINE P ON ANY { MWG.ConnectionVariablesAdd("test." + "a", "1") CALL "Appel" INCLUDE "Enfant" }',
    'appel.mwg': 'ROUTINE Appel ON () { MWG.ConnectionVariablesAdd("test.a", MWG.ConnectionVariablesGet("test.a")+"2") }',
    'enfant.mwg': 'ROUTINE Enfant ON ANY {\nDEBUG(MWG.ConnectionVariablesGet("test.a"))\nMWG.ConnectionVariablesAdd("test.a","3")\n}',
    'suite.mwg': 'ROUTINE Suite ON ANY { IF MWG.ConnectionVariablesHave("test.a") THEN MWG.Allow(MWG.ConnectionVariablesGet("test.a")) }',
  }
  const group = { name: 'Test', events: ruleEvents, enabled: true, members: ['p.mwg', 'suite.mwg'] }
  const p = analyzePolicy(files, [], new Map(), undefined, group)
  const session = createSimulation(p, defaults)
  const pause = session.resume(new Map([['enfant.mwg', new Set([2])]]))
  assert.equal(pause.decision, 'paused')
  assert.equal(connection(pause)[0].value, '12')
  const result = session.resume()
  assert.equal(result.decision, 'allowed')
  assert.equal(result.reason, '3')
  assert.deepEqual(debug(result), ['12'])
  assert.equal(connection(pause.history.at(-1))[0].value, '12')
  assert.deepEqual(result, run(p))
})

test('La limite d’affichage de l’inspecteur ne tronque pas la valeur relue', () => {
  const value = 'a'.repeat(2200)
  const result = run(analyze('MWG.ConnectionVariablesAdd("long", "' + value + '")\n' +
    'DEBUG(MWG.ConnectionVariablesGet("long") == "' + value + '")'))
  assert.deepEqual(debug(result), ['TRUE'])
  assert.ok(connection(result)[0].value.length < value.length)
})
