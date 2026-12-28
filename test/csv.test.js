import test from 'node:test'
import assert from 'node:assert/strict'
import { listTypes, makeList } from '../src/lists.js'
import { exportCsv, inspectCsv, prepareImport } from '../src/listCsv.js'

const empty = (kind) => ({ name: 'Test CSV', kind, content: '', pairs: [['', '']] })
const pairs = [
  ['équipe', 'RH'],
  ['0001', ' Paris, Lyon; Lille '],
  ['a"b', '"ok"'],
  ['vide', ''],
  ['clé', 'deux\nlignes'],
]
test('export et réimport des onze types de listes sans changer les valeurs', () => {
  for (const [kind, spec] of listTypes) {
    const original = makeList({ ...empty(kind), content: spec.placeholder, pairs }, [])
    const text = exportCsv(original)
    assert.ok(text.startsWith(kind === 'MAP' ? '\uFEFFClé;Valeur\r\n' : '\uFEFFValeur\r\n'))
    const preview = prepareImport(inspectCsv(text), empty(kind))
    assert.deepEqual(makeList({ ...empty(kind), ...preview.changes }, []), original)
    assert.equal(preview.count, original.values.length)
  }
})
test('CSV standard, BOM, séparateur, guillemets et valeurs vides', () => {
  const text =
    '\uFEFF"key","value"\r\n"équipe","RH"\r\n0001," Paris, Lyon; Lille "\r\n"a""b","""ok"""\r\nvide,\nclé,"deux\r\nlignes"\n'
  const csv = inspectCsv(text)
  assert.equal(csv.separator, ',')
  assert.equal(csv.header, 'MAP')
  assert.deepEqual(prepareImport(csv, empty('MAP')).changes.pairs, pairs)
  assert.deepEqual(prepareImport(inspectCsv('a\tb\r\n\r\nc\td'), empty('MAP')).changes.pairs, [
    ['a', 'b'],
    ['c', 'd'],
  ])
})
test('ajout et remplacement restent indépendants du brouillon original', () => {
  const draft = { ...empty('MAP'), pairs: [['code', 'avant']] }
  const csv = inspectCsv('Clé;Valeur\ncode;après')
  assert.throws(() => prepareImport(csv, draft, { append: true }), /Ligne 2.*double/)
  assert.deepEqual(prepareImport(csv, draft, { append: false }).changes.pairs, [['code', 'après']])
  assert.deepEqual(draft.pairs, [['code', 'avant']])
  assert.deepEqual(prepareImport(inspectCsv('D;val'), draft, { append: true }).changes.pairs, [
    ['code', 'avant'],
    ['D', 'val'],
  ])
  assert.equal(
    prepareImport(inspectCsv('b\nc'), { ...empty('STRING'), content: 'a\n' }, { append: true }).changes
      .content,
    'a\nb\nc',
  )
})
test('paramètres manuels de la première ligne et du séparateur', () => {
  assert.equal(
    prepareImport(inspectCsv('value\nabc'), empty('STRING'), { header: false }).changes.content,
    'value\nabc',
  )
  assert.equal(
    prepareImport(inspectCsv('Domaine\nabc'), empty('STRING'), { header: true }).changes.content,
    'abc',
  )
  assert.equal(prepareImport(inspectCsv('a,b', ';'), empty('STRING')).changes.content, 'a,b')
  assert.equal(
    prepareImport(inspectCsv('"a,b"\n"un;deux"\n"x""y"'), empty('STRING')).changes.content,
    'a,b\nun;deux\nx"y',
  )
})
test('rejet explicite des lignes illisibles, des données invalides et des clés en double', () => {
  const read = (text, kind = 'MAP') => prepareImport(inspectCsv(text), empty(kind))
  assert.throws(() => read('\uFEFF\r\n'), /vide/)
  assert.throws(() => read('Clé;Valeur'), /Aucune donnée/)
  assert.throws(() => read('a;"texte'), /non fermé/)
  assert.throws(() => read('a;"texte"x'), /inattendu/)
  assert.throws(() => read('a;b"c'), /inattendu/)
  assert.throws(() => read('a;1\nb;2;3'), /Ligne 2.*Deux colonnes/)
  assert.throws(() => read('a;1\n;2'), /Ligne 2.*manquante/)
  assert.throws(() => read('a;"x\ny"\n\na;3'), /Ligne 4.*double/)
  assert.throws(() => read('valeur\n1\nabc', 'NUMBER'), /Ligne 3.*Nombre/)
  assert.throws(() => read('valeur\n1.2.3.456', 'IP'), /Ligne 2.*IPv4/)
  assert.throws(() => read('valeur\n"a\nb"', 'STRING'), /seule ligne/)
  assert.throws(() => read('clé;valeur\na;b', 'STRING'), /seule colonne/)
})
