import test from 'node:test'
import assert from 'node:assert/strict'
import { analyze } from '../src/language.js'
import { createSimulation, simulate } from '../src/runtime.js'
import { defaults } from '../src/samples.js'
import { index } from '../src/catalog.js'
import { makeList } from '../src/lists.js'

function run(source, lists = []) {
  const program = analyze(source, lists)
  assert.deepEqual(program.issues, [], source)
  const result = simulate(program, defaults)
  assert.equal(result.decision, 'neutral', result.reason)
  return Object.fromEntries(result.vars.map(v => [v.name, [v.type, v.value]]))
}

test('Split et Join sur les groupes AD conservent le type en pause et à la reprise', () => {
  const p = analyze([
    'STRING separator = ";"',
    'STRING groups = "Support|VPN|Web"',
    'MWG.SetUserGroups(groups.Split("|"))',
    'VECTOR<STRING> current = MWG.UserGroups()',
    'MWG.ConnectionVariablesAdd("demo.UserGroups", MWG.UserGroups.Join(separator))',
    'DEBUG(MWG.ConnectionVariablesGet("demo.UserGroups"))',
  ].join('\n'))
  assert.deepEqual(p.issues, [])
  const session = createSimulation(p, defaults)
  const paused = session.resume(new Map([[undefined, new Set([6])]]))
  assert.equal(paused.decision, 'paused', paused.reason)
  assert.deepEqual(paused.vars.find(v => v.name === 'current'),
    { name: 'current', type: 'VECTOR<STRING>', value: '["Support","VPN","Web"]' })
  assert.deepEqual(paused.vars.find(v => v.connection),
    { name: 'demo.UserGroups', type: 'STRING', value: 'Support;VPN;Web', connection: true })
  const result = session.resume()
  assert.equal(result.decision, 'neutral', result.reason)
  assert.ok(result.logs.some(log => log.message === 'DEBUG · Support;VPN;Web'))
})

test('Join distingue le séparateur et le vecteur, sans modifier les sources', () => {
  const values = run([
    'VECTOR<STRING> a = Split("a||b|", "|")',
    'VECTOR<STRING> b = "b","c"',
    'VECTOR<STRING> both = a.Join(b)',
    'STRING text = Join(both, "::")',
    'STRING original = a.Join("")',
    'STRING chained = "x|y".Split("|").Join(",")',
    'VECTOR<STRING> empty',
    'STRING nothing = Join(empty,"|")',
    'VECTOR<NUMBER> numbers = 3,1',
    'VECTOR<NUMBER> more = Join(numbers,numbers)',
  ].join('\n'))
  assert.deepEqual(values.a, ['VECTOR<STRING>', '["a","","b",""]'])
  assert.deepEqual(values.both, ['VECTOR<STRING>', '["a","","b","","b","c"]'])
  assert.deepEqual(values.text, ['STRING', 'a::::b::::b::c'])
  assert.deepEqual(values.original, ['STRING', 'ab'])
  assert.deepEqual(values.chained, ['STRING', 'x,y'])
  assert.deepEqual(values.nothing, ['STRING', ''])
  assert.deepEqual(values.more, ['VECTOR<NUMBER>', '[3,1,3,1]'])
})

test('Split distingue le séparateur littéral, le jeu de séparateurs et les caractères à retirer', () => {
  const values = run([
    'VECTOR<STRING> literal = Split("a|.b.c", "|.", FALSE)',
    'VECTOR<STRING> many = "a|b.c-d]".Split("|.-]", TRUE)',
    'VECTOR<STRING> clean = Split(" -alpha beta- ,--, gamma ", ",", " -")',
    'VECTOR<STRING> unicode = Split("a🌐b;c", "🌐;", TRUE)',
  ].join('\n'))
  assert.deepEqual(values.literal, ['VECTOR<STRING>', '["a","b.c"]'])
  assert.deepEqual(values.many, ['VECTOR<STRING>', '["a","b","c","d",""]'])
  assert.deepEqual(values.clean, ['VECTOR<STRING>', '["alpha beta","","gamma"]'])
  assert.deepEqual(values.unicode, ['VECTOR<STRING>', '["a","b","c"]'])
})

test('Join respecte les types de collection du catalogue, y compris les listes REGEX', () => {
  for (const { result } of index.get('Join')) {
    if (result === 'STRING') continue
    const values = run(result + ' leftList\n' + result + ' rightList\n' + result + ' combined = Join(leftList,rightList)')
    assert.deepEqual(values.combined, [result, '[]'])
  }
  const list = makeList({ name: 'Patterns', kind: 'REGEX', content: '^test$' }, [])
  const values = run('RegExJSi.List combined = Join(list_Patterns,list_Patterns)', [list])
  assert.deepEqual(values.combined, ['RegExJSi.List', '["^test$","^test$"]'])
})

test('Les types de retour et les arguments incompatibles sont refusés à la validation', () => {
  for (const source of [
    'STRING x = Split("a,b",",")',
    'MWG.SetUserGroups(Join(MWG.UserGroups(),","))',
    'STRING x = Join(MWG.UserGroups(),MWG.UserGroups())',
    'VECTOR<STRING> x = Split("a,b",",",1)',
    'VECTOR<NUMBER> n\nSTRING x = n.Join(";")',
  ]) assert.equal(analyze(source).valid, false, source)
})
