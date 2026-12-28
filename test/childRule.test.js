import test from 'node:test'
import assert from 'node:assert/strict'
import { analyzeProject, ROOT_POLICY } from '../src/language.js'
import { parentRoutines, prepareChild } from '../src/childRule.js'
import { simulate } from '../src/runtime.js'
import { defaults } from '../src/samples.js'

const parent = 'redirections.mwg'
function project(code, others = {}) {
  const files = { [ROOT_POLICY]: '', [parent]: code, ...others }
  const cache = new Map()
  // L'onglet actif peut être différent du parent choisi.
  const entry = analyzeProject(files, ROOT_POLICY, [], cache)
  const plan = (name, routine = 'Redirections') => prepareChild(cache, parent, routine, name)
  function apply(change) {
    assert.ok(change.file, change.error)
    return analyzeProject(
      { ...files, [parent]: change.parentSource, [change.file]: change.code },
      parent,
      [],
      cache,
    )
  }
  return { cache, entry, plan, apply }
}

test('Création après les enfants existants et avant la bonne accolade, y compris en CRLF', () => {
  const source = [
    'ROUTINE Redirections ON (Web.Request) [enabled="true"] {',
    '\tIF TRUE THEN { DEBUG("}") }',
    '\tINCLUDE "AI"',
    '\t// }',
    '} // fin',
    'ROUTINE Autre ON () {}',
  ].join('\r\n')
  const { plan, apply } = project(source, { 'AI.mwg': 'ROUTINE AI ON ANY {}' })
  const result = plan('Translator')
  assert.equal(result.parentSource, source.replace('} // fin', '\tINCLUDE "Translator"\r\n} // fin'))
  assert.equal(result.file, 'Translator.mwg')
  const p = apply(result)
  assert.deepEqual(p.issues, [])
  const row = p.includes.roots.find((r) => r.name === 'Redirections')
  assert.deepEqual(
    row.children.map((r) => r.name),
    ['AI', 'Translator'],
  )
  const logs = simulate(p, defaults).logs.map((l) => l.message)
  assert.ok(logs.includes('Routine Translator'))
})

test('Un fichier à plusieurs routines permet de choisir puis de cibler la bonne ligne', () => {
  const source = 'ROUTINE A ON ANY { DEBUG("A") }\nROUTINE B ON ANY {}'
  const { cache, entry, plan, apply } = project(source)
  assert.deepEqual(
    parentRoutines(cache.get(parent), entry.includes.roots[0]).map((r) => r.name),
    ['A', 'B'],
  )
  const change = plan('Enfant.mwg', 'B')
  assert.equal(change.parentSource, source.slice(0, -1) + '\n    INCLUDE "Enfant"\n}')
  const p = apply(change)
  const row = p.includes.roots.find((r) => r.name === 'B')
  assert.deepEqual(
    parentRoutines(cache.get(parent), row).map((r) => r.name),
    ['B'],
  )
  assert.deepEqual(p.issues, [])
})

test('Nom lisible et routine vide utilisable comme parent à son tour', () => {
  const { plan, apply, cache } = project('ROUTINE Redirections ON ANY { END (1) }')
  const result = plan('Règles IA')
  assert.equal(result.file, 'Regles_IA.mwg')
  assert.match(result.code, /ROUTINE Regles_IA ON ANY \[enabled="true", displayName="Règles IA"\]/)
  const p = apply(result)
  assert.deepEqual(p.issues, [])
  assert.equal(
    simulate(p, defaults).logs.some((l) => l.message === 'Routine Regles_IA'),
    false,
  )
  const next = prepareChild(cache, result.file, 'Regles_IA', 'Filtre')
  assert.match(next.parentSource, /INCLUDE "Filtre"\n}/)
})

test('Une référence non résolue est réutilisée sans doublon', () => {
  const source = 'ROUTINE Redirections ON ANY { INCLUDE "AI" }'
  const { plan, apply } = project(source)
  const result = plan('AI')
  assert.equal(result.change, null)
  assert.equal(result.parentSource, source)
  assert.deepEqual(apply(result).issues, [])
})

test('Un fragment sans routine accepte INCLUDE à la fin, une déclaration incomplète reste intacte', () => {
  for (const fragment of ['', '// parent', 'DEBUG("test")\n']) {
    const { cache, apply } = project(fragment)
    const result = prepareChild(cache, parent, undefined, 'AI')
    assert.equal(result.parentSource, (fragment ? fragment.trimEnd() + '\n' : '') + 'INCLUDE "AI"\n')
    assert.deepEqual(apply(result).issues, [])
  }
  const { cache } = project('ROUTINE Redirections ON ANY {')
  assert.ok(prepareChild(cache, parent, undefined, 'AI').error)
  assert.ok(prepareChild(cache, ROOT_POLICY, undefined, 'AI').error)
})

test('Rejet des collisions et noms invalides sans modifier les sources', () => {
  const source = 'ROUTINE Redirections ON ANY {}'
  const { plan, cache } = project(source, { 'ai.mwg': 'ROUTINE Autre ON ANY [displayName="Alias"] {}' })
  for (const name of [' ', 'INCLUDE', '../X', 'AI', 'Autre', 'Alias', 'Redirections', '0invalid', 'a"b']) {
    assert.ok(plan(name).error, name)
  }
  assert.equal(cache.get(parent).raw, source)
})
