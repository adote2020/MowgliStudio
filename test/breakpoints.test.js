import test from 'node:test'
import assert from 'node:assert/strict'
import { EditorState } from '@codemirror/state'
import { movePoints, restoreBreakpoints, togglePoint } from '../src/breakpoints.js'
import { analyzeProject, analyzePolicy, ROOT_POLICY } from '../src/language.js'
import { createSimulation, simulate } from '../src/runtime.js'
import { defaults } from '../src/samples.js'

const main = 'test.mwg'
const points = (...lines) => new Map([[main, new Set(lines)]])
function program(source) {
  const p = analyzeProject({ [main]: source }, main)
  assert.deepEqual(p.issues, [])
  return p
}
const value = (r, name) => r.vars.find((v) => v.name === name)?.value

test('Pause avant écriture et décision, pas à pas sans rejouer les appels', t => {
  t.mock.method(performance, 'now', () => 0) // Comparer les deux exécutions à horloge constante.
  const p = program('NUMBER n=1\nn=n+1\nDEBUG(n)\nMWG.Block("stop")')
  const session = createSimulation(p, defaults)
  const before = session.resume(points(2))
  assert.equal(before.decision, 'paused')
  assert.equal(before.line, 2)
  assert.equal(value(before, 'n'), '1')
  assert.equal(before.logs.length, 0)
  const after = session.resume(points(2), true)
  assert.equal(after.line, 3)
  assert.equal(value(after, 'n'), '2')
  assert.equal(after.logs.length, 0)
  const decision = session.resume(points(4))
  assert.equal(decision.decision, 'paused')
  assert.equal(decision.logs.filter((log) => log.type === 'debug').length, 1)
  assert.equal(decision.history.at(-1).instruction, 'MWG.Block("stop")')
  const result = session.resume(points(4))
  assert.equal(result.decision, 'blocked')
  assert.deepEqual(result, simulate(p, defaults))
  assert.equal(session.resume(), result)
  assert.equal(value(before, 'n'), '1')
})

test('Le pas à pas sans point d’arrêt conserve le contexte en cas d’erreur', t => {
  t.mock.method(performance, 'now', () => 0) // Comparer les deux exécutions à horloge constante.
  const p = program('ROUTINE A ON ANY {\nNUMBER n=2\nLOOP 99999999 {}\n}')
  const session = createSimulation(p, defaults)
  assert.equal(session.resume(undefined, true).line, 1)
  const declaration = session.resume(undefined, true)
  assert.equal(declaration.line, 2)
  assert.equal(value(declaration, 'n'), undefined)
  const loop = session.resume(undefined, true)
  assert.equal(loop.line, 3)
  assert.equal(value(loop, 'n'), '2')
  const result = session.resume()
  assert.equal(result.decision, 'unknown')
  assert.equal(value(result.history.at(-1), 'n'), '2')
  assert.deepEqual(result, simulate(p, defaults))
})

test('Arrêt à chaque passage de boucle et suppression à chaud', t => {
  t.mock.method(performance, 'now', () => 0) // Comparer les deux exécutions à horloge constante.
  const p = program('NUMBER n=0\nLOOP 4 {\nn=n+1\n}\nDEBUG(n)')
  const session = createSimulation(p, defaults)
  assert.equal(value(session.resume(points(3)), 'n'), '0')
  assert.equal(value(session.resume(points(3)), 'n'), '1')
  assert.deepEqual(session.resume(new Map()), simulate(p, defaults))
})

test('Ignorer les branches non prises, les routines désactivées et les enfants après arrêt', () => {
  const p = program('ROUTINE A ON ANY [enabled="false"] {\nDEBUG("skip")\n}\n' +
    'ROUTINE B ON ANY {\nIF FALSE THEN {\nDEBUG("skip")\n}\nINCLUDE "C"\nMWG.Block("stop")\n}\n' +
    'ROUTINE C ON ANY {\nDEBUG("skip")\n}')
  assert.equal(createSimulation(p, defaults).resume(points(1, 2, 6, 8, 11, 12)).decision, 'blocked')
})

test('Root Policy, CALL, INCLUDE différé, variables partagées du Ruleset et pile des routines', t => {
  t.mock.method(performance, 'now', () => 0) // Comparer les deux exécutions à horloge constante.
  const files = {
    [ROOT_POLICY]: 'IF TRUE THEN {\nNUMBER n=1\n}',
    [main]: 'ROUTINE A ON ANY {\nSTRING x="A"\nCALL "B"\nINCLUDE "C"\nn=n+1\n}',
    'b.mwg': 'ROUTINE B ON () {\nMWG.SetUserDefinedVar("k", TRUE)\nn=n+1\n}',
    'c.mwg': 'ROUTINE C ON ANY {\nDEBUG(n)\n}',
    'd.mwg': 'ROUTINE D ON ANY {\nDEBUG(x)\n}',
  }
  const group = { name: 'Test', enabled: true, events: ['Web.Request'], members: [main, 'd.mwg'] }
  const p = analyzePolicy(files, [], new Map(), undefined, group)
  assert.deepEqual(p.issues, [])
  const session = createSimulation(p, defaults)
  const stops = restoreBreakpoints({ [ROOT_POLICY]: [2], 'b.mwg': [3], [main]: [4], 'c.mwg': [2], 'd.mwg': [2] }, files)
  const root = session.resume(stops)
  assert.equal(root.file, ROOT_POLICY)
  assert.equal(value(root, 'n'), undefined)
  const call = session.resume(stops)
  assert.equal(call.history.at(-1).routine, 'A → B')
  assert.equal(value(call, 'n'), '1')
  assert.ok(call.vars.some((v) => v.userDefined && v.name === 'k'))
  const child = session.resume(stops)
  assert.equal(child.line, 4)
  assert.equal(value(child, 'n'), '3')
  assert.equal(session.resume(stops, true).file, 'c.mwg')
  assert.equal(session.resume(stops).history.at(-1).routine, 'A → C')
  const last = session.resume(stops)
  assert.equal(last.file, 'd.mwg')
  assert.equal(value(last, 'x'), 'A')
  assert.deepEqual(session.resume(stops), simulate(p, defaults))
})

test('Une pause reste consultable après saturation de la trace', t => {
  t.mock.method(performance, 'now', () => 0) // Comparer les deux exécutions à horloge constante.
  const p = program('NUMBER n=0\nLOOP 1200 { n=n+1 }\nDEBUG(n)')
  const session = createSimulation(p, defaults)
  const pause = session.resume(points(3))
  assert.ok(pause.omitted > 0)
  assert.equal(value(pause.history.at(-1), 'n'), '1200')
  assert.deepEqual(session.resume(), simulate(p, defaults))
})

test('Points par fichier, décalage après insertion, suppression de ligne et restauration', () => {
  const files = { [main]: 'A\nB\nC', other: 'X' }
  const initial = restoreBreakpoints({ [main]: [2, 0, 9], other: [1], missing: [1] }, files)
  const pts = togglePoint(initial, 'other', 1)
  assert.deepEqual(pts, points(2))
  const edit = EditorState.create({ doc: files[main] }).update({ changes: { from: 2, insert: 'I\n' } })
  const next = { ...files, [main]: edit.state.doc.toString() }
  assert.deepEqual(movePoints(pts, files, next, edit), points(3))
  assert.deepEqual(movePoints(pts, files, next), points(3))
  assert.equal(movePoints(pts, files, { ...files, [main]: 'A\nC' }).size, 0)
  assert.equal(movePoints(pts, files, { other: 'X' }).size, 0)
})
