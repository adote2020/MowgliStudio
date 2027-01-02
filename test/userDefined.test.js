import test from 'node:test'
import assert from 'node:assert/strict'
import { analyze, analyzePolicy } from '../src/language.js'
import { singleCycle as defaults } from '../src/samples.js'
import { simulate } from '../src/runtime.js'
import { ruleEvents } from '../src/ruleSettings.js'

function run(source) {
  const program = analyze(source)
  assert.deepEqual(program.issues, [])
  const result = simulate(program, defaults)
  assert.notEqual(result.decision, 'unknown', result.reason)
  return result
}
const debug = (r) => r.logs.filter((log) => log.type === 'debug').map((log) => log.message.slice(8))
const temporary = (r) => r.vars.filter((v) => v.userDefined)

test('Les deux écritures de la règle de débogage sont relues avec leur type', () => {
  const result = run('ROUTINE Test ON ANY {\n' +
    '  MWG.SetUserDefinedVar ("demo.doAllow", TRUE)\n' +
    '  MWG.SetUserDefinedVar ("demo.allowBy", "Test")\n' +
    '  DEBUG(MWG.UserDefinedVar("demo.doAllow"))\n' +
    '  IF MWG.UserDefinedVar("demo.doAllow").ToBoolean THEN {\n' +
    '    MWG.Allow(ToString(MWG.UserDefinedVar("demo.allowBy")))\n' +
    '  }\n}')
  assert.equal(result.decision, 'allowed')
  assert.equal(result.reason, 'Test')
  assert.deepEqual(debug(result), ['TRUE'])
  const writes = result.history.filter((s) => s.changedUserDefined)
  assert.deepEqual(writes.map((s) => s.line), [2, 3])
  assert.deepEqual(temporary(writes[0]), [
    { name: 'demo.doAllow', type: 'BOOLEAN', value: 'TRUE', userDefined: true },
  ])
  assert.deepEqual(temporary(result), temporary(writes[1]))
})

test('Un remplacement préserve les anciens instantanés et les variables locales homonymes', () => {
  const result = run('STRING x = "locale"\n' +
    'MWG.SetUserDefinedVar("x", FALSE)\n' +
    'MWG.InternalVariant avant = MWG.UserDefinedVar("x")\n' +
    'MWG.SetUserDefinedVar("x", 0)\n' +
    'MWG.SetUserDefinedVar("x", MWG.UserDefinedVar("x").ToNumber() + 1)\n' +
    'DEBUG(avant) DEBUG(x) DEBUG(MWG.UserDefinedVar("x"))')
  assert.deepEqual(debug(result), ['FALSE', 'locale', '1'])
  assert.deepEqual(result.history.filter((s) => s.changedUserDefined).map((s) => temporary(s)[0].value),
    ['FALSE', '0', '1'])
  assert.equal(temporary(result).length, 1)
  assert.equal(temporary(result)[0].type, 'NUMBER')
})

test('Absence, casse, valeurs vides et fausses, aucune fuite entre simulations', () => {
  const program = analyze('DEBUG(Valid(MWG.UserDefinedVar("k")))\n' +
    'DEBUG(MWG.UserDefinedVar("k").ToString()) DEBUG(ToBoolean(MWG.UserDefinedVar("k")))\n' +
    'MWG.SetUserDefinedVar("k", FALSE) DEBUG(Valid(MWG.UserDefinedVar("k")))\n' +
    'MWG.SetUserDefinedVar("k", "") DEBUG(Valid(MWG.UserDefinedVar("k")))\n' +
    'DEBUG(Valid(MWG.UserDefinedVar("K"))) DEBUG(MWG.UserDefinedVar("k"))')
  assert.deepEqual(program.issues, [])
  for (let i = 0; i < 2; i++) {
    const result = simulate(program, defaults)
    assert.deepEqual(debug(result), ['FALSE', '""', 'FALSE', 'TRUE', 'TRUE', 'FALSE', '""'])
    assert.equal(temporary(result).length, 1)
  }
})

test('Les clés dynamiques partagent la même transaction dans CALL, INCLUDE et le Ruleset', () => {
  const files = {
    'p.mwg': 'ROUTINE P ON ANY { MWG.SetUserDefinedVar("test." + "a", 1) CALL "Appel" INCLUDE "Enfant" }',
    'appel.mwg': 'ROUTINE Appel ON ANY { MWG.SetUserDefinedVar("test.a", ToNumber(MWG.UserDefinedVar("test.a")) + 1) }',
    'enfant.mwg': 'ROUTINE Enfant ON ANY { DEBUG(MWG.UserDefinedVar("test.a")) MWG.SetUserDefinedVar("test.a", 3) }',
    'suite.mwg': 'ROUTINE Suite ON ANY { DEBUG(MWG.UserDefinedVar("test.a")) }',
  }
  const group = { name: 'Test', events: ruleEvents, enabled: true, members: ['p.mwg', 'suite.mwg'] }
  const program = analyzePolicy(files, [], new Map(), undefined, group)
  assert.deepEqual(program.issues, [])
  const result = simulate(program, defaults)
  assert.deepEqual(debug(result), ['2', '3'])
  assert.equal(temporary(result.history.at(-1))[0].value, '3')
})

test('Les collections, les objets JSON et les adresses restent utilisables après lecture', () => {
  const result = run('MWG.SetUserDefinedVar("groupes", MWG.UserGroups())\n' +
    'DEBUG(Contains(ToStringVector(MWG.UserDefinedVar("groupes")), "IT"))\n' +
    'MWG.SetUserDefinedVar("info", JSON.Set(JSON.CreateEmptyObject(), "nom", "PC"))\n' +
    'DEBUG(JSON.GetAsString(ToJSON(MWG.UserDefinedVar("info")), "nom"))\n' +
    'MAP<STRING,STRING> m = ("cle", "valeur")\n' +
    'MWG.SetUserDefinedVar("map", m)\n' +
    'DEBUG(Get(ToStringToStringMap(MWG.UserDefinedVar("map")), "cle"))\n' +
    'MWG.SetUserDefinedVar("ip", MWG.ClientIP)\n' +
    'DEBUG(ToIPAddress(MWG.UserDefinedVar("ip")))')
  assert.deepEqual(debug(result), ['TRUE', 'PC', 'valeur', defaults.ip])
})

test('Un bloc ignoré ou une interruption ne crée aucune variable supplémentaire', () => {
  const result = run('IF FALSE THEN MWG.SetUserDefinedVar("test", 0)\n' +
    'MWG.SetUserDefinedVar("v", TRUE) MWG.Block("stop") MWG.SetUserDefinedVar("v", FALSE)')
  assert.equal(result.decision, 'blocked')
  assert.deepEqual(temporary(result).map((v) => [v.name, v.value]), [['v', 'TRUE']])
  assert.equal(analyze('MWG.SetUserDefinedVar(1, TRUE)').valid, false)
  assert.equal(analyze('MWG.UserDefinedVar("v", TRUE)').valid, false)
})
