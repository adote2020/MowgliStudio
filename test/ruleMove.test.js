import test from 'node:test'
import assert from 'node:assert/strict'
import { analyzeProject, analyzePolicy, ROOT_POLICY } from '../src/language.js'
import { moveRule } from '../src/ruleMove.js'
import { simulate } from '../src/runtime.js'
import { defaults } from '../src/samples.js'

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
