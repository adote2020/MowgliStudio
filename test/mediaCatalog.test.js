import test from 'node:test'
import assert from 'node:assert/strict'
import { mediaGroups, mediaLabel, mediaSelection, mediaCaption } from '../src/mediaCatalog.js'
import { filterCategories, toggleCategories } from '../src/urlCategories.js'
import { makeList } from '../src/lists.js'
import { exportCsv, inspectCsv, prepareImport } from '../src/listCsv.js'
import { exportProject, importProject } from '../src/project.js'
import { analyze, ROOT_POLICY } from '../src/language.js'
import { simulate } from '../src/runtime.js'
import { defaults } from '../src/samples.js'

const draft = { name: 'Fichiers', kind: 'MediaType', content: '' }
const all = mediaGroups.flatMap(([, keys]) => keys)
const search = (query) => filterCategories(query, mediaGroups, mediaLabel)
const build = (keys) => makeList({ ...draft, content: keys.map(mediaLabel).join('\n'), mediaKeys: keys }, [])
function transfer(list) {
  const file = 'Test.mwg'
  const project = {
    file, files: { [ROOT_POLICY]: '', [file]: 'DEBUG(1)' }, tabs: [file],
    settings: { theme: 'Clair', size: 14, wrap: false }, lists: [list], configs: [], ctx: defaults,
  }
  return importProject(exportProject(project)).lists[0]
}

test('Les 824 cases du fichier Skyhigh sont réparties en 10 groupes et 775 libellés MIME', () => {
  assert.equal(new Set(all).size, 824)
  assert.equal(new Set(all.map(mediaLabel)).size, 775)
  assert.deepEqual(mediaGroups.map(([, keys]) => keys.length), [63, 59, 13, 115, 42, 114, 294, 10, 68, 46])
  assert.deepEqual(search('  grAPHics/images  '), [mediaGroups[5]])
  assert.deepEqual(search('Application/pdf')[0][1].map(mediaLabel), ['application/pdf'])
  assert.equal(search('type-inconnu').length, 0)
  assert.equal(new Set(search('x-iso-udf-image')[0][1].map(mediaCaption)).size, 2)
})

test('Les cases WebM restent indépendantes, y compris après export du projet', () => {
  const matches = search('video/webm')
  assert.deepEqual(matches.map(([group]) => group), ['Audio', 'Streaming media', 'Video'])
  const video = matches[2][1]
  const both = toggleCategories(video, matches[0][1], true)
  assert.deepEqual(toggleCategories(both, matches[0][1], false), video)
  for (const keys of [video, both, all]) {
    const saved = transfer(build(keys))
    assert.deepEqual(saved.values, keys.map(mediaLabel))
    assert.deepEqual(mediaSelection(saved.values, saved.mediaKeys), keys)
  }
})

test('CSV et validation des MediaTypes, catalogue complet et dépassement des occurrences', () => {
  const full = build(all)
  const csv = prepareImport(inspectCsv(exportCsv(full)), draft)
  assert.equal(csv.count, 824)
  assert.deepEqual(makeList({ ...draft, ...csv.changes }, []), full)
  for (const content of ['image/inconnu', 'video/mp4\nvideo/mp4', 'video/webm\n'.repeat(4)]) {
    assert.throws(() => makeList({ ...draft, content }, []), /catalogue/)
    assert.throws(() => prepareImport(inspectCsv('Valeur\n' + content), draft), /catalogue/)
  }
  const existing = { ...draft, content: 'image/png' }
  assert.throws(() => prepareImport(inspectCsv('image/png'), existing, { append: true }), /catalogue/)
})

test('Anciens types hors catalogue conservés, mais aucune nouvelle saisie libre', () => {
  const list = transfer({ ...build([]), values: ['custom/old', 'image/png'] })
  const edit = (content) => makeList({ ...draft, content }, [list], list.id)
  assert.deepEqual(edit('custom/old\nvideo/mp4').values, ['custom/old', 'video/mp4'])
  assert.deepEqual(edit('image/png').values, ['image/png'])
  assert.throws(() => edit('custom/new'), /catalogue/)
})

test('Le vecteur contient les libellés MIME, accessibles par ID et par nom', () => {
  const list = build(search('application/pdf')[0][1])
  const program = analyze(
    'VECTOR<MediaType> types = MWG.MediaTypeListByName("Fichiers")\n' +
      'IF Contains(types, MediaType.FromHeader()) AND Size(list_Fichiers) == 1 THEN MWG.Block("PDF")',
    [list],
  )
  assert.deepEqual(program.issues, [])
  const r = simulate(program, { ...defaults, headers: 'Content-Type: application/pdf' })
  assert.equal(r.decision, 'blocked', r.reason)
})
