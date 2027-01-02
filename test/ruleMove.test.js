import test from 'node:test'
import assert from 'node:assert/strict'
import { analyzeProject, analyzePolicy, ROOT_POLICY } from '../src/language.js'
import { moveRule, moveExplorerRule } from '../src/ruleMove.js'
import { ruleTree } from '../src/ruleSettings.js'
import { exportProject, importProject } from '../src/project.js'
import { simulate } from '../src/runtime.js'
import { singleCycle as defaults, examples } from '../src/samples.js'

const files = {
  [ROOT_POLICY]: 'NUMBER n=0',
  'parent.mwg':
    'ROUTINE Parent ON ANY {\r\n  DEBUG("INCLUDE")\r\n  INCLUDE "AI" // premier\r\n  INCLUDE "Translator"\r\n}',
  'autre.mwg': 'ROUTINE Autre ON ANY { DEBUG("autre") }',
  'a.mwg': 'ROUTINE AI ON ANY { DEBUG("AI") INCLUDE "Audit" }',
  'b.mwg': 'ROUTINE Translator ON ANY { DEBUG("B") }',
  'c.mwg': 'ROUTINE Audit ON ANY { DEBUG("C") }',
}
function tree(input = files) {
  return analyzeProject(input, Object.keys(input)[0]).includes
}
function debug(input, file = 'parent.mwg') {
  const p = analyzeProject(input, file)
  assert.deepEqual(p.issues, [])
  return simulate(p, defaults)
    .logs.filter((l) => l.type === 'debug')
    .map((l) => l.message.slice(8))
}

const group = (name, ...members) => ({ name, members, enabled: true, events: ['Web.Request'] })
const members = (project) => project.groups.map((g) => g.members)
const standalone = (project) =>
  ruleTree(tree(project.files).roots, project.groups).standalone.map((r) => r.file)
function move(project, file, from, to, anchor, position = 'root') {
  const includes = tree(project.files)
  const find = (rows, name) =>
    rows.find((r) => r.file === name) || rows.map((r) => find(r.children, name)).find(Boolean)
  return moveExplorerRule(
    project.files,
    project.groups,
    includes,
    { row: find(includes.roots, file), group: project.groups[from] },
    { row: anchor && find(includes.roots, anchor), group: project.groups[to] },
    position,
    (name, owner) => analyzeProject(project.files, name, [], new Map(), undefined, owner).valid,
  )
}
function simulateGroup(project, index) {
  const policy = analyzePolicy(project.files, [], new Map(), undefined, project.groups[index])
  assert.deepEqual(policy.issues, [])
  const r = simulate(policy, defaults)
  assert.equal(r.decision, 'neutral', r.reason)
  return r.logs.filter((log) => log.type === 'debug').map((log) => log.message.slice(8))
}

test('Transfert entre Standalone et deux Rulesets avec le sous-arbre, sans réécriture du code', () => {
  const initial = { files, groups: [group('A'), group('B', 'autre.mwg')] }
  const a = move(initial, 'parent.mwg', null, 0)
  assert.equal(a.files, files)
  assert.deepEqual(standalone(a), [])
  assert.deepEqual(members(a), [['parent.mwg'], ['autre.mwg']])
  const b = move(a, 'parent.mwg', 0, 1, 'autre.mwg', 'before')
  assert.equal(b.files, files)
  assert.deepEqual(members(b), [[], ['parent.mwg', 'autre.mwg']])
  assert.deepEqual(simulateGroup(b, 1), ['INCLUDE', 'AI', 'C', 'B', 'autre'])
  const c = move(b, 'parent.mwg', 1, 1, 'autre.mwg', 'after')
  assert.deepEqual(simulateGroup(c, 1), ['autre', 'INCLUDE', 'AI', 'C', 'B'])
  assert.equal(move(c, 'parent.mwg', 1, 1).groups, c.groups)
  const d = move(c, 'autre.mwg', 1, null)
  const e = move(d, 'parent.mwg', 1, null, 'autre.mwg', 'after')
  assert.deepEqual(standalone(e), ['autre.mwg', 'parent.mwg'])
  assert.deepEqual(members(e), [[], []])
  assert.deepEqual(members(initial), [[], ['autre.mwg']])
})

test('Déplacer un enfant vers un autre groupe et changer le parent et l’ordre des INCLUDE', () => {
  const initial = { files, groups: [group('A', 'parent.mwg'), group('B', 'autre.mwg')] }
  const a = move(initial, 'a.mwg', 0, 1)
  assert.deepEqual(members(a), [['parent.mwg'], ['autre.mwg', 'a.mwg']])
  assert.deepEqual(simulateGroup(a, 0), ['INCLUDE', 'B'])
  assert.deepEqual(simulateGroup(a, 1), ['autre', 'AI', 'C'])
  const b = move(a, 'a.mwg', 1, 0, 'parent.mwg', 'inside')
  assert.deepEqual(members(b), [['parent.mwg'], ['autre.mwg']])
  assert.deepEqual(simulateGroup(b, 0), ['INCLUDE', 'B', 'AI', 'C'])
  const c = move(b, 'a.mwg', 0, 0, 'b.mwg', 'before')
  assert.deepEqual(simulateGroup(c, 0), ['INCLUDE', 'AI', 'C', 'B'])
  assert.throws(() => move(c, 'parent.mwg', 0, 0, 'c.mwg', 'inside'), /circulaire/)
})

test('Variables, déplacement, changement de portée et export du nouvel ordre', () => {
  const initial = {
    files: {
      [ROOT_POLICY]: '',
      'init.mwg': 'ROUTINE Init ON ANY { NUMBER x = 1 }',
      'fin.mwg': 'ROUTINE Fin ON ANY { DEBUG(x) }',
      'extra.mwg': 'ROUTINE Extra ON ANY { DEBUG(x+1) }',
    },
    groups: [group('A', 'fin.mwg', 'init.mwg')],
  }
  assert.equal(analyzePolicy(initial.files, [], new Map(), undefined, initial.groups[0]).valid, false)
  const a = move(initial, 'init.mwg', 0, 0, 'fin.mwg', 'before')
  const b = move(a, 'extra.mwg', null, 0, 'fin.mwg', 'inside')
  assert.deepEqual(simulateGroup(b, 0), ['1', '2'])
  const restored = importProject(exportProject({
    files: b.files, rulesets: b.groups, file: 'fin.mwg', tabs: ['fin.mwg'],
    settings: { theme: 'Sombre', size: 14, wrap: false }, lists: [], configs: [], ctx: defaults,
  }))
  assert.deepEqual(simulateGroup({ files: restored.files, groups: restored.rulesets }, 0), ['1', '2'])
})

test('Une référence partagée reste dans les autres groupes et ne peut pas être dupliquée', () => {
  const initial = { files, groups: [group('A', 'parent.mwg'), group('B', 'parent.mwg'), group('C')] }
  const detached = move(initial, 'parent.mwg', 0, null)
  assert.deepEqual(detached.alsoRemoved, ['B'])
  assert.deepEqual(members(detached), [[], [], []])
  assert.throws(() => move(initial, 'parent.mwg', 0, 1), /déjà/)
  const moved = move(initial, 'parent.mwg', 0, 2)
  assert.deepEqual(members(moved), [[], ['parent.mwg'], ['parent.mwg']])
})

test('Les règles de démonstration peuvent être regroupées dans les deux sens', () => {
  const names = Object.keys(examples)
  for (const order of [names, [...names].reverse()]) {
    const policy = analyzePolicy(examples, [], new Map(), undefined, group('Exemples', ...order))
    assert.deepEqual(policy.issues, [])
    assert.equal(simulate(policy, defaults).decision, 'neutral')
    assert.equal(simulate(policy, { ...defaults, user: 'demo@example.org' }).decision, 'allowed')
  }
})

test('Déposer après ou avant un frère change la simulation, conserve les fins de ligne et les commentaires', () => {
  const t = tree(),
    [a, b] = t.roots[0].children
  const next = moveRule(files, t, a, b, 'after')
  assert.equal(
    next['parent.mwg'],
    'ROUTINE Parent ON ANY {\r\n  DEBUG("INCLUDE")\r\n  INCLUDE "Translator"\r\n  INCLUDE "AI" // premier\r\n}',
  )
  assert.deepEqual(debug(next), ['INCLUDE', 'B', 'AI', 'C'])
  assert.deepEqual(moveRule(files, t, b, a, 'before'), next)
  assert.equal(moveRule(files, t, a, b, 'before'), files)
  const u = tree(next),
    [first, last] = u.roots[0].children
  assert.deepEqual(moveRule(next, u, last, first, 'before'), files)
})

test('Un changement de parent transfère uniquement la bonne inclusion et tout le sous-arbre', () => {
  const t = tree(),
    [p, other] = t.roots
  const next = moveRule(files, t, p.children[0], other, 'inside')
  assert.doesNotMatch(next[p.file], /INCLUDE "AI"/)
  assert.match(next[other.file], /INCLUDE "AI" \/\/ premier\n}/)
  assert.deepEqual(debug(next), ['INCLUDE', 'B'])
  assert.deepEqual(debug(next, other.file), ['autre', 'AI', 'C'])
  assert.equal(tree(next).roots[1].children[0].children[0].name, 'Audit')
  assert.equal(next['a.mwg'], files['a.mwg'])
  assert.equal(next[ROOT_POLICY], files[ROOT_POLICY])
})

test('Un parent peut devenir enfant, puis revenir à la racine avant ou après une autre règle', () => {
  const t = tree(),
    [p, o] = t.roots
  const next = moveRule(files, t, o, p.children[1], 'before')
  assert.deepEqual(debug(next), ['INCLUDE', 'AI', 'C', 'autre', 'B'])
  const u = tree(next),
    root = u.roots[0]
  assert.deepEqual(moveRule(next, u, root.children[1], null, 'root'), {
    ...files,
    'autre.mwg': files['autre.mwg'],
  })
  const ordered = moveRule(next, u, root.children[1], root, 'before')
  assert.deepEqual(
    tree(ordered).roots.map((r) => r.name),
    ['Autre', 'Parent'],
  )
  const v = tree(ordered)
  assert.deepEqual(
    tree(moveRule(ordered, v, v.roots[0], v.roots[1], 'after')).roots.map((r) => r.name),
    ['Parent', 'Autre'],
  )
})

test('Refus des cycles, inclusions conditionnelles et doublons', () => {
  const t = tree(),
    [p] = t.roots
  assert.throws(() => moveRule(files, t, p, p.children[0].children[0], 'inside'), /circulaire/)
  const conditional = { ...files, 'parent.mwg': 'ROUTINE P ON ANY { IF TRUE THEN { INCLUDE "AI" } }' }
  const c = tree(conditional)
  assert.throws(() => moveRule(conditional, c, c.roots[0].children[0], null, 'root'), /condition/)
  const shared = { ...files, 'autre.mwg': 'ROUTINE Autre ON ANY { INCLUDE "AI" }' }
  const s = tree(shared)
  assert.throws(() => moveRule(shared, s, s.roots[0].children[0], s.roots[1], 'inside'), /déjà incluse/)
})

test('Plusieurs routines dans un même fichier, inclusions en ligne et commentaires ignorés', () => {
  const original = {
    'all.mwg':
      '// INCLUDE "B"\nROUTINE P ON ANY { INCLUDE "A" INCLUDE "B" } ROUTINE A ON ANY { DEBUG("a") } ROUTINE B ON ANY { DEBUG("b") }',
  }
  const t = tree(original)
  const [a, b] = t.roots[0].children
  const next = moveRule(original, t, b, a, 'before')
  assert.deepEqual(debug(next, 'all.mwg'), ['b', 'a'])
  assert.ok(next['all.mwg'].startsWith('// INCLUDE "B"\n'))
  const u = tree(next)
  const nested = moveRule(next, u, u.roots[0].children[1], u.roots[0].children[0], 'inside')
  assert.deepEqual(debug(nested, 'all.mwg'), ['b', 'a'])
  assert.equal(tree(nested).roots[0].children[0].children[0].name, 'A')
})

test('Simulation complète dans l’ordre des racines, décision terminale et initialisation unique', () => {
  const source = {
    [ROOT_POLICY]: 'NUMBER n = 0',
    'a.mwg': 'ROUTINE A ON ANY { INCLUDE "Enfant" }',
    'enfant.mwg': 'ROUTINE Enfant ON ANY { n=n+1 DEBUG(n) }',
    'b.mwg': 'ROUTINE B ON ANY { IF n == 1 THEN MWG.Allow("après A") ELSE MWG.Block("avant A") }',
  }
  const policy = analyzePolicy(source)
  assert.deepEqual(policy.issues, [])
  const result = simulate(policy, defaults)
  assert.equal(result.decision, 'allowed')
  assert.equal(result.file, 'b.mwg')
  assert.equal(result.logs.filter((l) => l.type === 'debug').length, 1)
  assert.equal(result.history.filter((s) => s.file === ROOT_POLICY && s.changed === 'n').length, 1)
  const [a, b] = policy.includes.roots
  const moved = moveRule(source, policy.includes, b, a, 'before')
  const early = simulate(analyzePolicy(moved), defaults)
  assert.equal(early.decision, 'blocked')
  assert.equal(
    early.logs.some((l) => l.type === 'debug'),
    false,
  )
})

test('Simulation complète avec racines et enfant dans un même fichier et propagation des erreurs', () => {
  const mixed = {
    'a.mwg': 'ROUTINE A ON ANY { INCLUDE "B" }',
    'b.mwg': 'ROUTINE B ON ANY { DEBUG("B") } ROUTINE C ON ANY { DEBUG("C") }',
  }
  const result = simulate(analyzePolicy(mixed), defaults)
  assert.deepEqual(
    result.logs.filter((l) => l.type === 'debug').map((l) => l.message),
    ['DEBUG · B', 'DEBUG · C'],
  )
  const invalid = analyzePolicy({ ...mixed, 'bad.mwg': 'IF' })
  assert.equal(invalid.valid, false)
  assert.ok(invalid.issues.some((i) => i.file === 'bad.mwg'))
})
