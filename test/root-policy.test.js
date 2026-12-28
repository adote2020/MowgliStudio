import test from 'node:test'
import assert from 'node:assert/strict'
import { analyzeProject, ROOT_POLICY } from '../src/language.js'
import { makeList } from '../src/lists.js'
import { simulate } from '../src/runtime.js'
import { defaults } from '../src/samples.js'

const main = 'test.mwg'

test('Le dernier état de routine conserve les variables locales et globales', () => {
  for (const n of [1, 1100]) {
    const p = project(
      'NUMBER compteur=0',
      'ROUTINE Test ON ANY { NUMBER local=7 LOOP ' + n + ' { compteur=compteur+1 } }',
    )
    const last = simulate(p, defaults).history.at(-1)
    assert.equal(last.title, 'Fin de Test')
    assert.deepEqual(values(last), { compteur: String(n), local: '7' })
  }
})
const lists = [
  makeList({ name: 'Domaine Blacklist', kind: 'STRING', content: 'interdit.fr' }, []),
  makeList({ name: 'Codes', kind: 'MAP', pairs: [['site', 'avant']] }, []),
]
const project = (policy, src, files = {}) =>
  analyzeProject({ [main]: src, ...files, [ROOT_POLICY]: policy }, main, lists)
const values = (step) => Object.fromEntries(step.vars.map((v) => [v.name, v.value]))

test('Initialisation unique, chaînes, nombres et listes partagés après deux CALL imbriqués', () => {
  const p = project(
    'NUMBER total = 0\nSTRING domaine = MWG.Url.Host\nVECTOR<STRING> sites = list_DomaineBlacklist\nMAP<STRING,STRING> codes = MWG.GetMapByName("Codes")',
    'STRING local = "appelant" CALL "A" CALL "A" IF total == 2 AND Size(sites) == 3 AND Contains(sites,domaine) AND Get(codes,"site")==domaine THEN MWG.Allow(local)',
    {
      'a.mwg': 'ROUTINE A ON () { STRING local = "enfant" CALL "B" DEBUG(total) }',
      'b.mwg':
        'ROUTINE B ON () { IF TRUE THEN { total = total + 1 sites = Add(sites, domaine) codes=Set(codes,"site",domaine) END } }',
    },
  )
  assert.deepEqual(p.issues, [])
  for (const url of ['https://un.fr/doc', 'https://deux.fr/']) {
    const r = simulate(p, { ...defaults, url })
    assert.equal(r.decision, 'allowed', r.reason)
    assert.equal(r.reason, 'appelant')
    assert.equal(r.history.filter((s) => s.file === ROOT_POLICY && s.changed === 'total').length, 1)
    assert.deepEqual(
      r.logs.filter((l) => l.type === 'debug').map((l) => l.message),
      ['DEBUG · 1', 'DEBUG · 2'],
    )
    const step = r.history.find((s) => s.file === 'b.mwg' && s.changed === 'total')
    assert.equal(
      step.vars.every((v) => v.global),
      true,
    )
    assert.equal(values(step).total, '1')
    assert.equal(values(r).total, '2')
    assert.equal(values(r).domaine, new URL(url).hostname)
    assert.deepEqual(lists[0].values, ['interdit.fr'])
    assert.deepEqual(lists[1].values, [['site', 'avant']])
  }
})
test('Partage entre routines du même fichier, valeurs par défaut et arrêt dans le fichier enfant', () => {
  const p = project(
    'BOOLEAN actif\nNUMBER compte\nVECTOR<STRING> sites\nSTRING motif="refus"',
    'ROUTINE A ON ANY { actif=TRUE compte=1 } ROUTINE B ON ANY { IF actif THEN CALL "C" }',
    { 'c.mwg': 'ROUTINE C ON () { compte=compte+1 MWG.Block(motif) }' },
  )
  assert.deepEqual(p.issues, [])
  const r = simulate(p, defaults)
  assert.equal(r.reason, 'refus')
  assert.equal(r.file, 'c.mwg')
  assert.equal(values(r.history.at(-1)).compte, '2')
  assert.equal(values(r).sites, '[]')
})
test('Validation des types, des doubles déclarations et des erreurs de Root Policy', () => {
  for (const bad of ['STRING total = "x"', 'total = TRUE', 'ROUTINE X ON ANY { NUMBER total }']) {
    assert.equal(project('NUMBER total = 0', bad).valid, false)
  }
  for (const bad of [
    'STRING x = 1',
    'IF TRUE THEN EXIT',
    'DEBUG(1)',
    'ROUTINE X ON ANY {}',
    'NUMBER x NUMBER x',
  ]) {
    const p = project('// globales\r\n' + bad, 'MWG.Allow("ok")')
    assert.equal(p.valid, false, bad)
    assert.equal(p.issues[0].file, ROOT_POLICY)
    assert.equal(p.issues[0].line, 2)
  }
  assert.equal(project('// vide', 'DEBUG(1)').valid, true)
})
test('Une erreur pendant l’initialisation indique la bonne ligne et empêche le démarrage de la règle', () => {
  const p = project('NUMBER ok=5\nNUMBER n=ok/0', 'MWG.Allow("non")')
  const r = simulate(p, defaults)
  assert.equal(r.file, ROOT_POLICY)
  assert.equal(r.line, 2)
  assert.equal(r.decision, 'unknown')
  assert.equal(values(r).ok, '5')
})
test('Édition, simulation isolée et suppression des déclarations invalident le cache des routines', () => {
  const cache = new Map()
  const files = { [main]: 'CALL "A"', 'a.mwg': 'ROUTINE A ON () { compteur=compteur+1 }', [ROOT_POLICY]: '' }
  const check = (file = main) => analyzeProject(files, file, lists, cache)
  assert.equal(check().valid, false)
  files[ROOT_POLICY] = 'NUMBER compteur=10'
  assert.equal(values(simulate(check(ROOT_POLICY), defaults)).compteur, '10')
  assert.equal(values(simulate(check(), defaults)).compteur, '11')
  files[ROOT_POLICY] = 'STRING compteur="test"'
  assert.equal(check().valid, false)
  files[ROOT_POLICY] = ''
  assert.equal(check().valid, false)
  assert.equal(check(ROOT_POLICY).valid, true)
})
