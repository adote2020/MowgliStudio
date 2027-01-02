import test from 'node:test'
import assert from 'node:assert/strict'
import { analyze } from '../src/language.js'
import { createSimulation, simulate } from '../src/runtime.js'
import { singleCycle as defaults } from '../src/samples.js'
import { makeList } from '../src/lists.js'

function program(source, lists = []) {
  const p = analyze(source, lists)
  assert.deepEqual(p.issues, [], source)
  return p
}

function debug(source, groups = '', lists = []) {
  const result = simulate(program(source, lists), { ...defaults, groups, mediaTypes: ['text/html'] })
  assert.equal(result.decision, 'neutral', result.reason)
  return result.logs.filter(l => l.type === 'debug').map(l => l.message.slice(8))
}

test('Motif dynamique sur les groupes AD, avec et sans correspondance', () => {
  const p = program([
    'STRING role = "Editors"',
    'IF MWG.UserGroups.ContainsMatch(ToRegExJSi("^Docs-" + role + "$")) THEN {',
    '  MWG.Allow("Edit")',
    '} ELSE { MWG.Block("Read only") }',
  ].join('\n'))
  for (const [groups, decision] of [
    ['Support, Docs-Editors', 'allowed'],
    ['Docs-Editors-Extra', 'blocked'],
    ['Docs-Readers', 'blocked'],
    ['', 'blocked'],
  ]) {
    const result = simulate(p, { ...defaults, groups })
    assert.equal(result.decision, decision, result.reason)
    const step = result.history.find(s => s.tests)
    assert.equal(step.tests[0].value, decision === 'allowed')
  }
})

test('ContainsMatch recherche dans chaque élément et respecte les ancres et les options RE2', () => {
  assert.deepEqual(debug([
    'VECTOR<STRING> groups = MWG.UserGroups()',
    'RegExJSi exact = ToRegExJSi("^VPN$")',
    'DEBUG(ContainsMatch(groups, ToRegExJSi("VPN")))',
    'DEBUG(groups.ContainsMatch(exact))',
    'DEBUG(groups.ContainsMatch("(?i)^vpn$".ToRegExJSi()))',
    'DEBUG(groups.ContainsMatch(ToRegExJSi("VPN.*Support")))',
    'MWG.SetUserGroups("IT|VPN".Split("|"))',
    'DEBUG(MWG.UserGroups().ContainsMatch(exact))',
    'DEBUG(exact.ToString())',
  ].join('\n'), 'Paris-VPN, Support, vpn'), ['TRUE', 'FALSE', 'TRUE', 'FALSE', 'TRUE', '^VPN$'])
})

test('Conversion des variables temporaires STRING et RegExJSi, y compris au point d’arrêt', () => {
  const p = program([
    'MWG.SetUserDefinedVar("pattern", "^IT$")',
    'RegExJSi expr = ToRegExJSi(MWG.UserDefinedVar("pattern"))',
    'MWG.SetUserDefinedVar("compiled", expr)',
    'BOOLEAN ok = MWG.UserGroups.ContainsMatch(MWG.UserDefinedVar("compiled").ToRegExJSi())',
    'DEBUG(ok)',
  ].join('\n'))
  const session = createSimulation(p, { ...defaults, groups: 'IT' })
  const pause = session.resume(new Map([[undefined, new Map([[5, 'MWG.UserGroups.ContainsMatch(expr)']])]]))
  assert.equal(pause.decision, 'paused', pause.reason)
  assert.deepEqual(pause.vars.find(v => v.name === 'expr'), { name: 'expr', type: 'RegExJSi', value: '^IT$' })
  assert.deepEqual(pause.vars.find(v => v.name === 'ok'), { name: 'ok', type: 'BOOLEAN', value: 'TRUE' })
  assert.equal(session.resume().decision, 'neutral')
})

test('Les expressions des listes SSE et les types de média restent utilisables', () => {
  const patterns = makeList({ name: 'Patterns', kind: 'REGEX', content: '^Support$' }, [])
  assert.deepEqual(debug([
    'DEBUG(MWG.UserGroups.ContainsMatch(list_Patterns.Get(0)))',
    'DEBUG(MediaType.Ensured().ContainsMatch(ToRegExJSi("text/.*")))',
    'DEBUG(RegExJSi.Matches(ToRegExJSi("IT"), "IT"))',
  ].join('\n'), 'Support', [patterns]), ['TRUE', 'TRUE', 'TRUE'])
})

test('Un motif absent ou de type incompatible ne doit pas produire de correspondance', () => {
  for (const setup of ['', 'MWG.SetUserDefinedVar("missing", 42)']) {
    const p = program(setup + '\nDEBUG(MWG.UserGroups.ContainsMatch(ToRegExJSi(MWG.UserDefinedVar("missing"))))')
    const result = simulate(p, defaults)
    assert.equal(result.decision, 'unknown')
    assert.match(result.reason, /ToRegExJSi/)
  }
})

test('Un motif invalide est signalé à la conversion, même sans groupe à tester', () => {
  const p = program('STRING bad = "[abc"\nRegExJSi expr = ToRegExJSi(bad)\nDEBUG("suite")')
  const result = simulate(p, { ...defaults, groups: '' })
  assert.equal(result.decision, 'unknown')
  assert.match(result.reason, /ToRegExJSi.*invalide/)
  assert.equal(result.history.at(-1).line, 2)
  assert.ok(!result.logs.some(l => l.type === 'debug'))
  assert.deepEqual(debug('IF FALSE THEN DEBUG(ToRegExJSi("["))'), [])
  assert.equal(analyze('BOOLEAN b = MWG.UserGroups.ContainsMatch("VPN")').valid, false)
  assert.equal(analyze('RegExJSi bad = ToRegExJSi(42)').valid, false)
})
