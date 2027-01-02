import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { analyzePolicy, analyzeProject, analyzeStandalone, ROOT_POLICY } from '../src/language.js'
import { importProject } from '../src/project.js'
import { createSimulation, simulate } from '../src/runtime.js'
import { layoutFlow } from '../src/ruleFlow.js'
import { singleCycle as defaults } from '../src/samples.js'

const project = importProject(readFileSync(new URL('../exemples/parcours.mowgli.json', import.meta.url), 'utf8'))
const demo = analyzePolicy(project.files, project.lists, new Map(), project.configs, project.rulesets[0])
const names = (r) => r.flow.nodes.map((n) => n.name)
function run(files) {
  const p = analyzeProject(files, 'main.mwg')
  assert.equal(p.valid, true, JSON.stringify(p.issues))
  return simulate(p, defaults)
}

test('Exemple importable · appels, enfants différés, lignes et hiérarchie du Ruleset', () => {
  assert.deepEqual(demo.issues, [])
  const result = simulate(demo, { ...project.ctx, autoResponse: false })
  assert.equal(result.decision, 'allowed')
  assert.deepEqual(names(result), ['Web', 'Journal', 'Acces', 'Identite', 'Domaine', 'Decision'])
  const { nodes } = result.flow
  assert.deepEqual(nodes.map((n) => n.parent), [undefined, 0, 0, 2, 2, 0])
  assert.deepEqual(nodes.map((n) => n.kind), [undefined, 'CALL', 'INCLUDE', 'CALL', 'INCLUDE', 'INCLUDE'])
  assert.deepEqual(nodes.map((n) => n.status), ['interrupted', 'done', 'done', 'done', 'done', 'allowed'])
  for (const card of nodes.slice(1)) {
    const call = result.history[card.callStep]
    assert.equal(call.file, nodes[card.parent].file)
    assert.equal(call.line, card.from)
    assert.equal(call.flowId, card.parent)
  }
  assert.equal(nodes.at(-1).stopLine, 2)
  const { rows, columns, cards } = layoutFlow(nodes)
  assert.deepEqual([rows, columns], [4, 3])
  assert.deepEqual(cards.map((c) => c.row), [1.5, 0, 1.5, 1, 2, 3])
  assert.deepEqual(cards.map((c) => c.column), [0, 1, 1, 2, 2, 1])
})

test('Un appel local n’est pas affiché une seconde fois lors de sa déclaration ON ()', () => {
  const result = run({
    'main.mwg': 'ROUTINE A ON ANY { CALL "B" } ROUTINE B ON () { DEBUG("OK") }',
  })
  assert.deepEqual(names(result), ['A', 'B'])
  assert.equal(result.flow.nodes[1].parent, 0)
})

test('Un blocage dans un appel ou un enfant écarte les règles jamais atteintes', () => {
  const blocked = simulate(demo, { ...project.ctx, url: 'https://blocked.example.org' })
  assert.deepEqual(names(blocked), ['Web', 'Journal', 'Acces', 'Identite', 'Domaine'])
  assert.equal(blocked.flow.nodes.at(-1).status, 'blocked')
  assert.equal(blocked.flow.nodes.at(-1).stopLine, 3)
  const anonymous = simulate(demo, { ...project.ctx, user: '' })
  assert.deepEqual(names(anonymous), ['Web', 'Journal', 'Acces', 'Identite'])
  assert.equal(anonymous.flow.nodes[2].status, 'interrupted')
  assert.equal(anonymous.flow.nodes.at(-1).status, 'blocked')
})

test('Pause en profondeur, pas à pas puis reprise sans modifier le parcours de la pause', t => {
  t.mock.method(performance, 'now', () => 0) // Comparer les deux exécutions à horloge constante.
  const session = createSimulation(demo, project.ctx)
  const paused = session.resume(new Map([['Identite.mwg', new Set([1])]]))
  assert.equal(paused.decision, 'paused')
  assert.deepEqual(paused.flow.nodes.map((n) => n.status), ['waiting', 'done', 'waiting', 'paused'])
  assert.equal(paused.history.at(-1).flowId, 3)
  const next = session.resume(undefined, true)
  assert.equal(next.flow.nodes[3].stopLine, 2)
  assert.deepEqual(session.resume(), simulate(demo, project.ctx))
  assert.equal(paused.flow.nodes[3].stopLine, 1)
  assert.equal(paused.flow.nodes[0].status, 'waiting')
})

test('Fichier libre, Root Policy, CALL dynamique répété et INCLUDE différé', () => {
  const result = run({
    [ROOT_POLICY]: 'STRING cible="Audit"',
    'main.mwg': 'INCLUDE "enfant"\nIF FALSE THEN CALL "Audit"\nLOOP 2 { CALL cible }',
    'appel.mwg': 'ROUTINE Audit ON () { END (1) }',
    'enfant.mwg': 'DEBUG("fin")',
  })
  assert.deepEqual(names(result), [ROOT_POLICY, 'main', 'Audit', 'Audit', 'enfant'])
  assert.deepEqual(result.flow.nodes.map((n) => n.parent), [undefined, undefined, 1, 1, 1])
  assert.deepEqual(result.flow.nodes.map((n) => n.status), ['done', 'done', 'end', 'end', 'done'])
  assert.equal(result.flow.nodes[4].from, 1)
})

test('Distinguer les règles ignorées et une sortie explicite', () => {
  const result = run({
    'main.mwg': 'ROUTINE A ON ANY { CALL "Desactive" INCLUDE "Reponse" INCLUDE "Sortie" }',
    'inactif.mwg': 'ROUTINE Desactive ON ANY [enabled="false"] { DEBUG("non") }',
    'rep.mwg': 'ROUTINE Reponse ON (Web.Response) { DEBUG("non") }',
    'exit.mwg': 'ROUTINE Sortie ON ANY { MWG.Exit("fin") }',
  })
  assert.deepEqual(result.flow.nodes.map((n) => n.status), ['interrupted', 'disabled', 'trigger', 'exit'])
  assert.equal(result.flow.nodes[1].file, 'inactif.mwg')
  assert.equal(result.flow.nodes[2].kind, 'INCLUDE')
})

test('Les règles autonomes gardent leur ordre sans lien parent artificiel', () => {
  const files = { 'a.mwg': 'ROUTINE A ON ANY {}', 'b.mwg': 'ROUTINE B ON ANY {}' }
  const p = analyzeStandalone(files, [{ file: 'b.mwg' }, { file: 'a.mwg' }])
  const result = simulate(p, defaults)
  assert.deepEqual(names(result), ['B', 'A'])
  assert.ok(result.flow.nodes.every((node) => node.parent == null))
})

test('Une erreur de résolution revient sur la ligne de l’appel', () => {
  const result = run({ 'main.mwg': 'ROUTINE Main ON ANY {\nCALL "Absent"\n}' })
  const failed = result.flow.nodes.at(-1)
  assert.equal(failed.status, 'unknown')
  assert.equal(failed.file, 'main.mwg')
  assert.equal(failed.stopLine, 2)
  assert.equal(failed.parent, 0)
})

test('Limiter le dessin sans raccourcir la simulation', () => {
  const result = run({
    'main.mwg': 'LOOP 1010 { CALL "C" }\nMWG.Allow("fin")',
    'c.mwg': 'ROUTINE C ON () {}',
  })
  assert.equal(result.flow.nodes.length, 1000)
  assert.equal(result.flow.omitted, 11)
  assert.equal(result.flow.nodes[0].status, 'allowed')
  assert.equal(result.decision, 'allowed')
  assert.equal(layoutFlow(result.flow.nodes).rows, 999)
})
