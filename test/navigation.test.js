import test from 'node:test'
import assert from 'node:assert/strict'
import { searchProject, symbolAt } from '../src/navigation.js'
import { ROOT_POLICY } from '../src/language.js'
import { makeList } from '../src/lists.js'

function find(files, file, text, options = {}) {
  const pos = files[file].replace(/\r\n?/g, '\n').indexOf(text)
  assert.ok(pos >= 0)
  return symbolAt({ files, file, ...options }, pos + 1)
}

test('CALL et INCLUDE retrouvent une routine par nom, fichier ou alias, hors commentaires', () => {
  const files = {
    parent: 'CALL "Child"\r\nINCLUDE "Alias"\r\nINCLUDE "child.mwg"\r\n// CALL "Child"\r\nDEBUG("Child")',
    'child.mwg': 'ROUTINE Child ON ANY [displayName="Alias"] { DEBUG("OK") }',
  }
  const item = find(files, 'parent', 'Alias')
  assert.deepEqual(item.rows.map(r => [r.file, r.line, r.column, r.definition]), [
    ['child.mwg', 1, 9, true], ['parent', 1, 6, false], ['parent', 2, 9, false], ['parent', 3, 9, false],
  ])
  assert.deepEqual(find(files, 'parent', 'CALL'), find(files, 'child.mwg', 'Child'))
  assert.equal(find(files, 'parent', '// CALL'), null)
  assert.equal(find(files, 'parent', 'DEBUG').kind, 'catalog')
  files.duplicate = 'ROUTINE Child ON ANY {}'
  assert.equal(find(files, 'parent', 'CALL'), null)
})

test('Un fichier enfant sans ROUTINE est une définition à la première ligne', () => {
  const files = { parent: 'INCLUDE "Child"', 'Child.mwg': 'DEBUG("ok")' }
  const row = find(files, 'parent', 'Child').rows[0]
  assert.equal(row.file, 'Child.mwg')
  assert.equal(row.line, 1)
  assert.equal(row.definition, true)
})

test('Déclarations conditionnelles, lectures, affectations et variables de boucle', () => {
  const files = {
    [ROOT_POLICY]: 'IF TRUE THEN { STRING result = "oui" } ELSE { STRING result = "non" }',
    a: 'STRING user\nVECTOR<STRING> users = "IT"\nFOR user IN users DO { result = user }',
    b: 'DEBUG(result)',
  }
  assert.equal(find(files, 'b', 'result').rows.filter(r => r.definition).length, 2)
  assert.equal(find(files, 'a', 'result').rows.length, 4)
  assert.deepEqual(find(files, 'a', 'user').rows.map(r => r.line), [1, 3, 3])
})

test('Portées des blocs et des Rulesets, y compris les INCLUDE', () => {
  const files = {
    [ROOT_POLICY]: 'NUMBER count = 0',
    a: 'ROUTINE A ON ANY { INCLUDE "init" }',
    init: 'ROUTINE Init ON ANY { STRING host = "a" }',
    b: 'ROUTINE B ON ANY { DEBUG(host) }',
    c: 'ROUTINE C ON ANY { STRING host = "c" }',
    d: 'ROUTINE D ON ANY { DEBUG(host) }',
    e: 'IF TRUE THEN { STRING host DEBUG(host) } ELSE { STRING host DEBUG(host) }',
  }
  const groups = [{ name: 'one', members: ['a','b'] }, { name: 'two', members: ['c','d'] }]
  const first = find(files, 'b', 'host', { groups })
  assert.ok(first)
  assert.deepEqual(first.rows.map(r => r.file), ['init', 'b'])
  assert.deepEqual(find(files, 'd', 'host', { groups }).rows.map(r => r.file), ['c', 'd'])
  assert.equal(find(files, 'e', 'host', { groups }).rows.length, 2)
  assert.equal(find(files, 'b', 'host', { groups: [] }), null)
})

test('Clés littérales et concaténées des deux espaces temporaires, sans confondre les valeurs', () => {
  const files = {
    a: 'MWG.SetUserDefinedVar("de" + "mo.key", TRUE)\nMWG.ConnectionVariablesAdd("demo.key", "demo.key")',
    b: 'DEBUG(MWG.UserDefinedVar("demo.key"))\nDEBUG(MWG.ConnectionVariablesGet("demo.key"))',
  }
  const user = find(files, 'b', 'demo.key')
  assert.equal(user.kind, 'user')
  assert.deepEqual(user.rows.map(r => [r.line, r.definition]), [[1, true], [1, false]])
  const connection = symbolAt({ files, file: 'b' }, files.b.lastIndexOf('demo.key'))
  assert.equal(connection.kind, 'connection')
  assert.deepEqual(connection.rows.map(r => r.line), [2, 2])
})

test('Listes par nom et ID, objets de configuration et appels du catalogue', () => {
  const lists = [makeList({ name: 'Mes Sites', kind: 'STRING', content: 'abc' }, [])]
  const files = {
    [ROOT_POLICY]: 'VECTOR<STRING> sites = list_MesSites',
    b: 'DEBUG(MWG.StringListByName("Mes Sites"))\nDEBUG(MWG.UrlCategories(MWG.InternalSetting))',
  }
  const item = find(files, 'b', 'Mes Sites', { lists })
  assert.equal(item.kind, 'list')
  assert.deepEqual(item.rows.map(r => r.match).sort(), ['"Mes Sites"', 'list_MesSites'])
  assert.equal(find(files, 'b', 'InternalSetting', { lists }).kind, 'config')
  assert.equal(find(files, 'b', 'UrlCategories', { lists }).name, 'MWG.UrlCategories')
})

test('Recherche littérale dans tout le projet, casse, accents, mots entiers, pagination et CRLF', () => {
  const files = { [ROOT_POLICY]: '// Nom', f: 'nom NOM nom_ énom\r\n[abc].$* nom nom' }
  assert.equal(searchProject(files, 'nom').rows.length, 7)
  assert.equal(searchProject(files, 'nom', { wholeWord: true }).rows.length, 5)
  assert.equal(searchProject(files, 'nom', { matchCase: true, wholeWord: true }).rows.length, 3)
  assert.equal(searchProject(files, 'nom', { limit: 3 }).more, true)
  assert.equal(searchProject(files, '[abc].$*').rows[0].line, 2)
  assert.equal(searchProject(files, 'nom').rows.at(-1).column, 14)
  assert.deepEqual(searchProject(files, ''), { rows: [], more: false })
})
