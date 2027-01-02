import test from 'node:test'
import assert from 'node:assert/strict'
import { analyze, analyzePolicy, ROOT_POLICY } from '../src/language.js'
import { createSimulation, simulate } from '../src/runtime.js'
import { ruleEvents } from '../src/ruleSettings.js'
import { singleCycle as defaults } from '../src/samples.js'
import { variableKey, watchName, parseWatch, restoreWatches, watchRows } from '../src/watch.js'
import { symbolAt } from '../src/navigation.js'

function run(code, ctx = defaults) {
  const p = analyze(code)
  assert.deepEqual(p.issues, [])
  const result = simulate(p, ctx)
  assert.equal(result.decision, 'neutral', result.reason)
  return result
}
const debug = result => result.logs.filter(l => l.type === 'debug').map(l => l.message.slice(8))

test('Le nom et les propriétés suivent CALL, INCLUDE, une pause et les règles suivantes du Ruleset', () => {
  const files = {
    [ROOT_POLICY]: 'MWG.SetPropertyValue("name", MWG.Username)',
    'start.mwg': 'ROUTINE Start ON ANY { CALL "Rename" DEBUG(MWG.Username()) INCLUDE "Child" }',
    'rename.mwg': 'ROUTINE Rename ON () { MWG.SetUserName("Élodie") MWG.SetPropertyValue("role", "Reader") }',
    'child.mwg': 'ROUTINE Child ON ANY { DEBUG(MWG.GetStringProperty("role")) MWG.SetPropertyValue("role", MWG.Username + "-Editor") }',
    'next.mwg': [
      'ROUTINE Next ON ANY {',
      '  DEBUG(MWG.GetPropertyValue("name").ToString)',
      '  DEBUG(MWG.GetPropertyValue("role"))',
      '  DEBUG(MWG.Username)',
      '}',
    ].join('\n'),
  }
  const group = { name: 'Test', events: ruleEvents, enabled: true, members: ['start.mwg', 'next.mwg'] }
  const p = analyzePolicy(files, [], new Map(), undefined, group)
  assert.deepEqual(p.issues, [])
  const ctx = Object.freeze({ ...defaults, user: 'Initial' })
  const session = createSimulation(p, ctx)
  const pause = session.resume(new Map([['next.mwg', new Map([[2,
    'MWG.Username == "Élodie" AND MWG.GetStringProperty("role") == "Élodie-Editor"']])]]))
  assert.equal(pause.decision, 'paused', pause.reason)
  const result = session.resume()
  assert.deepEqual(debug(result), ['Élodie', 'Reader', 'Initial', 'Élodie-Editor', 'Élodie'])
  assert.deepEqual(debug(simulate(p, ctx)), debug(result))
  assert.equal(ctx.user, 'Initial')
  const rows = result.history.filter(s => s.changedProperty === 'role')
  assert.deepEqual(rows.map(s => s.vars.find(v => v.property && v.name === 'role').value), ['Reader', 'Élodie-Editor'])
  const ref = symbolAt({ files, file: 'next.mwg', groups: [group] }, files['next.mwg'].indexOf('"role"') + 1)
  assert.equal(ref.kind, 'property')
  assert.equal(ref.rows.filter(r => r.definition).length, 2)
})

test('Un nom vide rétablit le mode anonyme, les étapes ignorées ne changent rien', () => {
  const result = run([
    'DEBUG(MWG.Username())',
    'IF FALSE THEN MWG.SetUserName("ignore")',
    'MWG.SetUserName(MWG.Username + "-test")',
    'DEBUG(MWG.Username) DEBUG(MWG.IsAuthenticated())',
    'MWG.SetUserName("")',
    'DEBUG(MWG.Username()) DEBUG(MWG.IsAuthenticated)',
  ].join('\n'), { ...defaults, user: 'guest' })
  assert.deepEqual(debug(result), ['guest', 'guest-test', 'TRUE', '""', 'FALSE'])
  assert.equal(analyze('MWG.SetUserName(1)').valid, false)
})

test('Les cinq types sont conservés et les propriétés peuvent être lues et converties', () => {
  const r = run([
    'MWG.SetPropertyValue("flag", FALSE)',
    'MWG.SetPropertyValue("ip", MWG.ClientIP)',
    'MWG.SetPropertyValue("count", 0)',
    'MWG.SetPropertyValue("label", "")',
    'MWG.SetPropertyValue("teams", "Support|IT".Split("|"))',
    'DEBUG(MWG.GetBooleanProperty("flag")) DEBUG(Valid(MWG.GetPropertyValue("flag")))',
    'DEBUG(ToIPAddress(MWG.GetPropertyValue("ip")))',
    'DEBUG(MWG.GetNumberProperty("count")) DEBUG(MWG.GetStringProperty("label"))',
    'DEBUG(ToStringVector(MWG.GetPropertyValue("teams")).Join(","))',
  ].join('\n'))
  assert.deepEqual(debug(r), ['FALSE', 'TRUE', defaults.ip, '0', '""', 'Support,IT'])
  assert.deepEqual(r.vars.filter(v => v.property).map(v => v.type), ['BOOLEAN', 'Net.IP', 'NUMBER', 'STRING', 'VECTOR<STRING>'])
  assert.equal(analyze('VECTOR<NUMBER> v MWG.SetPropertyValue("n",v)').valid, false)
})

test('Clés homonymes, écrasement, Watch et réinitialisation entre simulations', () => {
  const r = run([
    'STRING key = "tag"',
    'MWG.ConnectionVariablesAdd(key, "connection")',
    'MWG.SetUserDefinedVar(key, TRUE)',
    'MWG.SetPropertyValue(key, 1)',
    'MWG.SetPropertyValue(key, MWG.ConnectionVariablesGet(key) + "#2")',
    'DEBUG(MWG.GetPropertyValue(key)) DEBUG(MWG.UserDefinedVar(key)) DEBUG(MWG.ConnectionVariablesGet(key))',
    'DEBUG(Valid(MWG.GetPropertyValue("TAG")))',
  ].join('\n'))
  assert.deepEqual(debug(r), ['connection#2', 'TRUE', 'connection', 'FALSE'])
  const keys = r.vars.filter(v => v.name === 'tag').map(variableKey)
  assert.equal(new Set(keys).size, 3)
  assert.deepEqual(restoreWatches(keys), keys)
  assert.equal(parseWatch(watchName('property:tag')), 'property:tag')
  const i = r.history.findLastIndex(step => step.changedProperty === 'tag')
  const [watch] = watchRows(['property:tag'], r.history, i)
  assert.equal(watch.changed, true)
  assert.equal(watch.before.type, 'NUMBER')
  assert.equal(watch.variable.value, 'connection#2')
  const next = run('DEBUG(Valid(MWG.GetPropertyValue("tag"))) DEBUG(MWG.GetStringProperty("tag"))')
  assert.deepEqual(debug(next), ['FALSE', '""'])
})
