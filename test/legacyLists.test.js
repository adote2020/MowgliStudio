import test from 'node:test'
import assert from 'node:assert/strict'
import { analyze } from '../src/language.js'
import { singleCycle as defaults } from '../src/samples.js'
import { simulate } from '../src/runtime.js'
import { upgradeLists, makeList } from '../src/lists.js'
import { importProject, exportProject } from '../src/project.js'

const legacy = { name: 'Domaine Blacklist', id: 'Domaine_Blacklist', kind: 'STRING', values: ['abc'] }
test('Ancien projet, alias en lecture, accès ByID et nouvel export', () => {
  const file = 'test.mwg'
  const source =
    'DEBUG(Get(Domaine_Blacklist,0)) DEBUG(Get(list_DomaineBlacklist,0)) DEBUG(Get(MWG.StringListByID("Domaine_Blacklist"),0))'
  const saved = exportProject({
    files: { 'Root Policy': '', [file]: source },
    lists: [legacy],
    configs: [],
    file,
    tabs: [file],
    settings: { theme: 'Clair', size: 14, wrap: false },
  })
  const restored = importProject(saved)
  assert.equal(restored.lists[0].id, 'list_DomaineBlacklist')
  assert.deepEqual(importProject(exportProject(restored)), restored)
  const p = analyze(source, restored.lists)
  assert.deepEqual(p.issues, [])
  assert.deepEqual(
    simulate(p, defaults)
      .logs.filter((l) => l.type === 'debug')
      .map((l) => l.message),
    Array(3).fill('DEBUG · abc'),
  )
  const updated = makeList({ ...legacy, content: 'test' }, restored.lists, restored.lists[0].id)
  assert.equal(updated.legacyId, legacy.id)
})

test('Anciennes collisions conservées sans fusion et refus de nouvelles collisions', () => {
  const old = ['A-B', 'AB'].map((name) => ({ ...legacy, name, id: name, values: [name] }))
  assert.deepEqual(upgradeLists(old), old)
  assert.throws(() => makeList({ name: 'A:B', kind: 'STRING' }, old), /déjà utilisé/)
  const other = upgradeLists([
    { ...legacy, name: 'X', id: 'X' },
    { ...legacy, name: 'list_X', id: 'list_X' },
  ])
  assert.equal(other[0].id, 'X')
  assert.equal(other[1].legacyId, 'list_X')
})
