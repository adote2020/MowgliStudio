import test from 'node:test'
import assert from 'node:assert/strict'
import { analyzeProject, breakpointExpression, ROOT_POLICY } from '../src/language.js'
import { createSimulation, simulate } from '../src/runtime.js'
import { defaults } from '../src/samples.js'
import { movePoints, restoreBreakpoints, serializeBreakpoints, togglePoint } from '../src/breakpoints.js'
import { inlineValues, parseWatch, restoreWatches, watchName, watchRows } from '../src/watch.js'
import { exportProject, importProject } from '../src/project.js'

const file = 'demo.mwg'
const loop = 'NUMBER n=0\nLOOP 5 {\nn=n+1\n}\nDEBUG(n)'
const program = (src = loop, files = {}) => {
  const p = analyzeProject({ [file]: src, ...files }, file)
  assert.deepEqual(p.issues, [])
  return p
}
const at = (line, condition) => togglePoint(new Map(), file, line, condition)

test('Pause avant écriture dans une boucle, condition modifiable à chaud, sans effet sur la simulation', t => {
  t.mock.method(performance, 'now', () => 0) // Comparer les deux exécutions à horloge constante.
  const p = program()
  const run = createSimulation(p, defaults)
  const r = run.resume(at(3, 'n == 2'))
  assert.equal(r.decision, 'paused')
  assert.equal(r.line, 3)
  assert.equal(r.vars[0].value, '2')
  assert.match(r.reason, /n == 2/)
  assert.equal(run.resume(at(3, 'n == 4')).vars[0].value, '4')
  assert.deepEqual(run.resume(), simulate(p, defaults))
})

test('Arrêts simples et pas à pas indépendants des points conditionnels', t => {
  t.mock.method(performance, 'now', () => 0) // Comparer les deux exécutions à horloge constante.
  const p = program()
  const points = togglePoint(at(3, 'TRUE'), file, 5)
  assert.equal(createSimulation(p, defaults).resume(points, false, false).line, 5)
  const run = createSimulation(p, defaults)
  assert.equal(run.resume(at(1, 'FALSE'), true).line, 1)
  assert.deepEqual(run.resume(at(3, 'n > 9')), simulate(p, defaults))
})

test('Refuser les procédures, les instructions supplémentaires et les types non booléens', () => {
  const p = program()
  for (const text of ['n', 'n ==', 'n == 1 DEBUG(n)', 'TRUE\nFALSE', 'missing == 1',
    'MWG.Block("stop")', 'Valid(MWG.SetUserDefinedVar("n", TRUE))', 'DEBUG(n)'])
    assert.throws(() => breakpointExpression(text, p, 3), undefined, text)
  assert.equal(breakpointExpression('n >= 2 AND n < 4', p, 3).type, 'BOOLEAN')
  const result = createSimulation(p, defaults).resume(at(3, '1 / n > 1'))
  assert.equal(result.logs.filter(l => l.type === 'warn').length, 1)
  assert.equal(result.steps, simulate(p, defaults).steps)
  assert.equal(result.vars[0].value, '5')
})

test('La saisie respecte les portées avant déclaration, dans une branche et à sa sortie', () => {
  const p = program('IF TRUE THEN {\nNUMBER i=1\nDEBUG(i)\n}\nDEBUG(2)')
  assert.throws(() => breakpointExpression('i == 1', p, 2))
  assert.equal(breakpointExpression('i == 1', p, 3).type, 'BOOLEAN')
  assert.throws(() => breakpointExpression('i == 1', p, 4))
  assert.throws(() => breakpointExpression('i == 1', p, 5))
})

test('Watch et conditions distinguent les trois espaces de noms', () => {
  const p = program('STRING k="local"\nMWG.SetUserDefinedVar("k",TRUE)\nMWG.ConnectionVariablesAdd("k","test")\nDEBUG(k)')
  const condition = 'k == "local" AND MWG.UserDefinedVar("k").ToBoolean AND MWG.ConnectionVariablesGet("k") == "test"'
  assert.equal(breakpointExpression(condition, p, 4).type, 'BOOLEAN')
  const r = createSimulation(p, defaults).resume(at(4, condition))
  assert.equal(r.decision, 'paused')
  const keys = ['var:k', 'udv:k', 'connection:k']
  const rows = watchRows(keys, r.history, r.history.length - 1)
  assert.deepEqual(rows.map(row => row.variable.value), ['local', 'TRUE', 'test'])
  assert.deepEqual(keys.map(k => parseWatch(watchName(k))), keys)
  assert.deepEqual(restoreWatches([...keys, 'bad', 'var:k', null]), keys)
  assert.equal(parseWatch('DEBUG(k)'), null)
  assert.equal(watchRows(keys)[0].variable, undefined)
  assert.equal(watchRows(keys, r.history, 0)[2].variable, undefined)
})

test('Valeurs en ligne et valeur précédente à la pause, puis relecture de l’historique', () => {
  const p = program()
  const r = createSimulation(p, defaults).resume(at(3, 'n == 2'))
  const last = r.history.length - 1
  const row = watchRows(['var:n'], r.history, last)[0]
  assert.equal(row.changed, true)
  assert.equal(row.before.value, '1')
  assert.equal(row.variable.value, '2')
  assert.equal(inlineValues(r.history[last], p).get(3)[0].value, '2')
  assert.equal(inlineValues(r.history[0], p).get(1)[0].value, '0')
  assert.equal(inlineValues(r.history[last], { file: 'autre.mwg' }).size, 0)
  const end = createSimulation(p, defaults).resume(at(5, 'TRUE'))
  assert.equal(inlineValues(end.history.at(-1), p).get(5)[0].value, '5')
})

test('Une condition dans un enfant lit la Root Policy et le contexte de la requête', () => {
  const p = program('INCLUDE "Enfant"', { [ROOT_POLICY]: 'NUMBER seuil=3', 'Enfant.mwg': 'DEBUG(seuil)' })
  const points = togglePoint(new Map(), 'Enfant.mwg', 1, 'seuil == 3 AND MWG.Username() == "jean"')
  const r = createSimulation(p, { ...defaults, user: 'jean' }).resume(points)
  assert.equal(r.decision, 'paused')
  assert.equal(r.file, 'Enfant.mwg')
})

test('La condition accède aux variables déclarées dans la règle précédente du Ruleset', () => {
  const files = {
    'init.mwg': 'ROUTINE Init ON ANY { NUMBER n=2 }',
    [file]: 'ROUTINE Suite ON ANY {\nDEBUG(n)\n}',
  }
  const group = { name: 'Test', enabled: true, events: ['Web.Request'], members: ['init.mwg', file] }
  const p = analyzeProject(files, file, [], new Map(), undefined, group)
  assert.deepEqual(p.issues, [])
  assert.equal(breakpointExpression('n == 2', p, 2).type, 'BOOLEAN')
  const all = analyzeProject(files, null, [], new Map(), undefined, group)
  const result = createSimulation(all, defaults).resume(at(2, 'n == 2'))
  assert.equal(result.decision, 'paused')
  assert.equal(result.file, file)
  assert.equal(result.vars[0].value, '2')
})

test('Points simples historiques, déplacement, sérialisation et conversion en point simple', () => {
  const files = { [file]: loop }
  const points = togglePoint(restoreBreakpoints({ [file]: [1] }, files), file, 3, 'n == 2')
  const moved = movePoints(points, files, { [file]: '\n' + loop })
  assert.deepEqual(serializeBreakpoints(moved), { [file]: [2, { line: 4, condition: 'n == 2' }] })
  assert.deepEqual(restoreBreakpoints(serializeBreakpoints(points), files), points)
  assert.deepEqual(serializeBreakpoints(togglePoint(points, file, 3, '')), { [file]: [1, 3] })
})

test('Projet avec préférences de débogage, sans points ni surveillance locale', () => {
  const settings = { theme: 'Clair', size: 14, wrap: false, debugTools: true, watch: false, conditional: true, inlineValues: false }
  const project = { files: { [file]: loop, [ROOT_POLICY]: '' }, file, tabs: [file], lists: [],
    configs: [], ctx: defaults, settings, watches: ['var:n'], breakpoints: { [file]: [1] } }
  const saved = exportProject(project)
  assert.doesNotMatch(saved, /"watches"|"breakpoints"/)
  assert.deepEqual(importProject(saved).settings, settings)
  settings.conditional = 'false'
  assert.throws(() => importProject(exportProject(project)))
})
