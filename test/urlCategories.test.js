import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { categoryGroups, urlCategories, filterCategories, toggleCategories } from '../src/urlCategories.js'
import { makeList } from '../src/lists.js'
import { exportCsv, inspectCsv, prepareImport } from '../src/listCsv.js'
import { exportProject, importProject } from '../src/project.js'

const draft = { kind: 'Category', name: 'URL', content: '' }

test('Catalogue Skyhigh · 105 libellés distincts et 13 groupes dans l’ordre SSE', () => {
  assert.equal(urlCategories.size, 105)
  assert.deepEqual(
    categoryGroups.map(([, items]) => items.length),
    [3, 4, 3, 8, 3, 19, 12, 7, 6, 5, 7, 20, 8],
  )
  assert.deepEqual(filterCategories('  gAmEs / gambling '), [categoryGroups[4]])
  assert.deepEqual(filterCategories('SEARCH ENGINES'), [
    ['Information / Communication', ['Search Engines', 'Visual Search Engines']],
  ])
  assert.deepEqual(filterCategories('inconnu'), [])
  assert.equal(filterCategories('').length, 13)
})

test('Sélection filtrée, ajout partiel et retrait sans modifier les autres groupes', () => {
  const items = filterCategories('Drugs')[0][1]
  const values = ['News', 'Alcohol', 'Sports']
  const chosen = toggleCategories(values, items, true)
  assert.deepEqual(chosen, [...values, 'Drugs', 'Tobacco'])
  assert.deepEqual(toggleCategories(chosen, items, false), ['News', 'Sports'])
  assert.deepEqual(toggleCategories(chosen, urlCategories, false), ['News'])
})

test('Listes et CSV · aller-retour du catalogue complet, libellés et doublons contrôlés', () => {
  const list = makeList({ ...draft, content: [...urlCategories].join('\n') }, [])
  const imported = prepareImport(inspectCsv(exportCsv(list)), draft)
  assert.equal(imported.count, 105)
  assert.deepEqual(makeList({ ...draft, ...imported.changes }, []), list)
  for (const content of ['Lifestyle', 'News', 'phishing', 'Games\nGames']) {
    assert.throws(() => makeList({ ...draft, content }, []), /catalogue|double/)
    assert.throws(() => prepareImport(inspectCsv('Valeur\n' + content), draft), /Ligne [23] · Catégorie/)
  }
  const csv = inspectCsv('Valeur\n Sports ')
  const existing = { ...draft, content: 'Sports' }
  assert.throws(() => prepareImport(csv, existing, { append: true }), /Ligne 2 · Catégorie en double/)
  assert.equal(prepareImport(csv, existing).changes.content, 'Sports')
})

test('Anciennes catégories · transfert, conservation, suppression et refus de nouvelles valeurs libres', () => {
  const demo = readFileSync(new URL('../exemples/filtrage-demo.mowgli.json', import.meta.url), 'utf8')
  const project = importProject(demo)
  const old = project.lists.find((l) => l.kind === 'Category')
  old.values = ['News', 'News', 'Social Media', 'Business']
  const { lists } = importProject(exportProject(project))
  const update = (values) => makeList({ ...draft, content: values.join('\n') }, lists, old.id)
  assert.deepEqual(update([...old.values, 'Sports']).values, [...old.values, 'Sports'])
  assert.deepEqual(update(['News', 'Business']).values, ['News', 'Business'])
  assert.throws(() => update([...old.values, 'Shopping']), /catalogue/)
  assert.throws(() => update([...old.values, 'News']), /double/)
})
