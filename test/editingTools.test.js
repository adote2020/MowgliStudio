import test from 'node:test'
import assert from 'node:assert/strict'
import { ChangeSet, EditorState, Text } from '@codemirror/state'
import { analyze, analyzeProject, lex, ROOT_POLICY } from '../src/language.js'
import { examples, defaults } from '../src/samples.js'
import { simulate } from '../src/runtime.js'
import { formatChanges } from '../src/format.js'
import { documentationChanges } from '../src/routineDocs.js'
import { fileTodos } from '../src/todos.js'
import { movePoints } from '../src/breakpoints.js'
import { makeList } from '../src/lists.js'

function apply(source, changes) {
  return ChangeSet.of(changes, source.length).apply(Text.of(source.split('\n'))).toString()
}
const format = (source, size) => apply(source, formatChanges(analyze(source), size))
const documentCode = (source, opts) => apply(source, documentationChanges(analyze(source), opts))

test('Formatage des blocs, appels, expressions, commentaires, génériques et attributs', () => {
  const src = [
    'ROUTINE Test ON(Web.Request,Web.Response)[enabled = "true",displayName="  Un  test "] {',
    'VECTOR < STRING > sites="http://test/#{}", "a  b" # note {',
    'MAP<STRING,VECTOR<NUMBER>> data',
    'NUMBER k=-1',
    'IF k<2 AND k > -3 THEN{DEBUG( sites )}ELSE{DEBUG("a\\"b")}',
    '// TODO   conserver les espaces',
    'INCLUDE "A" INCLUDE "B"}',
  ].join('\n')
  const result = format(src, 2)
  assert.equal(result, [
    'ROUTINE Test ON (Web.Request, Web.Response) [enabled="true", displayName="  Un  test "] {',
    '  VECTOR<STRING> sites = "http://test/#{}", "a  b"  # note {',
    '  MAP<STRING, VECTOR<NUMBER>> data',
    '  NUMBER k = -1',
    '  IF k < 2 AND k > -3 THEN {',
    '    DEBUG(sites)',
    '  } ELSE {',
    '    DEBUG("a\\"b")',
    '  }',
    '  // TODO   conserver les espaces',
    '  INCLUDE "A"',
    '  INCLUDE "B"',
    '}',
  ].join('\n'))
  assert.equal(format(result, 2), result)
  assert.deepEqual(lex(src, [], true).map(t => t.v), lex(result, [], true).map(t => t.v))
})

test('Un document incomplet reste intact et les commentaires ne ferment pas les blocs', () => {
  for (const bad of ['IF TRUE THEN {', 'DEBUG("mal fermé)', 'DEBUG(x]', 'STRING s = "abc\\"'])
    assert.throws(() => format(bad), /Formatage/)
  assert.equal(format('IF TRUE THEN { // }\nDEBUG("#")\n}'), 'IF TRUE THEN {  // }\n    DEBUG("#")\n}')
})

test('Formatage et documentation préservent les décisions des exemples et sont idempotents', () => {
  for (const src of Object.values(examples)) {
    const updated = documentCode(format(src))
    assert.equal(documentCode(format(updated)), updated)
    for (const url of [defaults.url, 'https://example.org/']) {
      const run = text => simulate(analyze(text), { ...defaults, url, user: 'demo' }).decision
      assert.equal(run(updated), run(src))
    }
  }
})

test('Documentation des dépendances réelles dans chaque routine, préservation des notes et mise à jour', () => {
  const lists = [makeList({ name: 'Mes Sites', kind: 'STRING', content: 'abc' }, [])]
  const files = {
    [ROOT_POLICY]: 'STRING host = MWG.Url.Host',
    a: 'ROUTINE Init ON ANY { NUMBER count = 0 }',
    b: '// Préambule\nROUTINE Test ON (Web.Request) [enabled="false"] {\n' +
      ' IF Contains(list_MesSites,host) THEN { count = count + 1 CALL "Check" }\n' +
      ' DEBUG(MWG.StringListByName("Mes Sites"))\n DEBUG(MWG.UrlCategories(MWG.InternalSetting))\n' +
      ' // CALL "NePasCopier"\n INCLUDE "Enfant"\n MWG.Block("secret")\n}\nROUTINE Next ON ANY { MWG.Allow("OK") }',
  }
  const group = { name: 'Groupe', members: ['a','b'] }
  const update = () => {
    const program = analyzeProject(files, 'b', lists, new Map(), undefined, group)
    return apply(files.b, documentationChanges(program, { all: true }))
  }
  files.b = update()
  const header = files.b.slice(0, files.b.indexOf('ROUTINE Test'))
  for (const expected of ['// Préambule', '@triggers Web.Request', '@enabled false', '@rootPolicy host',
    '@ruleset count', '@lists list_MesSites, "Mes Sites"', '@config MWG.InternalSetting', '@CALL "Check"',
    '@INCLUDE "Enfant"', '@actions MWG.Block']) assert.ok(header.includes(expected), header)
  assert.doesNotMatch(header, /NePasCopier|secret|MWG.Allow/)
  assert.equal(update(), files.b)
  files.b = files.b.replace('Description ·', 'Description · Contrôle\n// À conserver').replace('CALL "Check" }', 'CALL "V2" }')
  const updated = update()
  assert.match(updated, /Description · Contrôle\n\/\/ À conserver/)
  assert.match(updated, /@CALL "V2"/)
  assert.equal(updated.match(/@routine /g).length, 2)
})

test('Documentation ciblée au curseur, document sans routine, en-tête mal fermé', () => {
  const src = 'ROUTINE A ON ANY {}\nROUTINE B ON ANY {}'
  assert.equal(documentCode(src, { position: src.length }).match(/@routine \w/g).join(), '@routine B')
  const updated = documentCode(src, { all: true })
  assert.equal(documentCode(updated, { position: updated.indexOf('Description') }), updated)
  assert.throws(() => documentCode('DEBUG("ok")'), /ROUTINE/)
  assert.throws(() => documentCode('// @endroutine\nROUTINE B ON ANY {}'), /incomplet/)
})

test('Les métadonnées générées restent des commentaires et ne créent pas de fausses tâches', () => {
  const src = 'ROUTINE Note ON ANY [displayName="TODO", enabled="true\\nDEBUG(5)"] { CALL "Fixme" }'
  const code = documentCode(src)
  assert.deepEqual(lex(code).map(t => t.v), lex(src).map(t => t.v))
  assert.deepEqual(fileTodos('A.mwg', code), [])
})

test('La Root Policy garde les branches sans accolades et les listes dans leur ordre initial', () => {
  const src = 'IF TRUE THEN\nSTRING a="oui"\nELSE\nSTRING a="non"\nVECTOR<STRING> ids="B","A"'
  const p = analyzeProject({ [ROOT_POLICY]: src, exemple: 'DEBUG(a)' }, ROOT_POLICY)
  assert.equal(apply(src, formatChanges(p, 2)),
    'IF TRUE THEN\n  STRING a = "oui"\nELSE\n  STRING a = "non"\nVECTOR<STRING> ids = "B", "A"')
})

test('Déplacement des points d’arrêt avec les en-têtes et le formatage', () => {
  let src = 'ROUTINE Test ON ANY {\nDEBUG(1)\n}'
  let points = new Map([['file', new Set([2])]])
  for (const edits of [formatChanges, documentationChanges]) {
    const update = EditorState.create({ doc: src }).update({ changes: edits(analyze(src)) })
    const result = update.state.doc.toString()
    points = movePoints(points, { file: src }, { file: result }, update)
    assert.equal(result.split('\n')[[...points.get('file')][0] - 1].trim(), 'DEBUG(1)')
    src = result
  }
})

test('TODO Tree reconnaît uniquement les marqueurs isolés des commentaires avec positions CodeMirror', () => {
  const src = 'STRING TODO = "https://x/#FIXME" // todo: test\r\n' +
    'DEBUG("a\\" // TODO") # FIXME vérifier BUG urgent\r\n// TODOLIST éNOTE NOTEs\r\n# hack: à voir'
  const rows = fileTodos('A.mwg', src)
  assert.deepEqual(rows.map(r => [r.tag, r.text, r.line]), [
    ['TODO', 'test', 1], ['FIXME', 'vérifier', 2], ['BUG', 'urgent', 2], ['HACK', 'à voir', 4],
  ])
  for (const row of rows)
    assert.equal(src.replaceAll('\r', '').slice(row.from, row.to).toUpperCase(), row.tag)
  assert.equal(fileTodos(ROOT_POLICY, '# NOTE')[0].column, 3)
})
