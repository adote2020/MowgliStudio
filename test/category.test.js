import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { analyze, analyzeProject, ROOT_POLICY } from '../src/language.js'
import { simulate } from '../src/runtime.js'
import { makeList } from '../src/lists.js'
import { defaults } from '../src/samples.js'

const rule = readFileSync(new URL('../exemples/Category_Filtering.mwg', import.meta.url), 'utf8')
const lists = [
  makeList({ name: 'Category Whitelist', kind: 'Category', content: 'General News\nSocial Networking' }, []),
]

test('Category_Filtering reconnaît la catégorie de l’URL et la liste Category', () => {
  const p = analyze(rule, lists)
  assert.deepEqual(p.issues, [])
  assert.equal(p.calls.find((c) => c.name === 'MWG.Category').type, 'MWG.UrlCategory')
  const allowed = simulate(p, { ...defaults, urlCategory: 'Social Networking' })
  assert.equal(allowed.decision, 'allowed')
  assert.equal(allowed.vars.find((v) => v.name === 'currentCategory').value, 'Social Networking')
  const other = simulate(p, { ...defaults, urlCategory: 'Online Shopping' })
  assert.equal(other.decision, 'neutral')
  assert.equal(other.history.find((s) => s.condition).ok, false)
  for (const urlCategory of [undefined, '', '   ']) {
    const empty = simulate(p, { ...defaults, urlCategory })
    assert.equal(empty.decision, 'unknown')
    assert.match(empty.reason, /Catégorie URL simulée/)
    assert.equal(empty.line, 6)
  }
})
test('Les catégories littérales de l’exemple Contains fonctionnent sans liste enregistrée', () => {
  const p = analyze(
    'VECTOR<MWG.UrlCategory> cats = ["News", "Social Media", "Education"] IF Contains(cats, MWG.Url().Category()) THEN MWG.Allow("ok") ELSE MWG.Block("refus")',
  )
  assert.deepEqual(p.issues, [])
  assert.equal(simulate(p, { ...defaults, urlCategory: 'News' }).decision, 'allowed')
  assert.equal(simulate(p, { ...defaults, urlCategory: 'Games' }).decision, 'blocked')
  assert.equal(analyze('VECTOR<MWG.UrlCategory> cats = ["liste_externe"]').roots[0].x.kind, 'external')
})
test('Category fonctionne sur une variable MWG.URL dans une autre routine', () => {
  const p = analyzeProject(
    {
      [ROOT_POLICY]: 'MWG.URL currentUrl = MWG.Url()',
      'test.mwg': 'CALL "Audit"',
      'audit.mwg':
        'ROUTINE Audit ON () { MWG.UrlCategory cat = currentUrl.Category() MWG.Allow(ToString(cat)) }',
    },
    'test.mwg',
  )
  assert.deepEqual(p.issues, [])
  assert.equal(simulate(p, { ...defaults, urlCategory: 'Education' }).reason, 'Education')
})
test('Une catégorie n’est pas une chaîne, une méthode globale ou une liste de catégories', () => {
  for (const code of [
    'STRING cat = MWG.Url().Category()',
    'MWG.UrlCategory cat = MWG.Url().Category("x")',
    'MWG.UrlCategory cat = MWG.Host(MWG.Url()).Category()',
    'MWG.UrlCategory cat = MWG.Category(MWG.Url())',
    'VECTOR<MWG.UrlCategory> cats = ["News", 3]',
    'VECTOR<STRING> cats = "News" BOOLEAN ok = Contains(cats,MWG.Url().Category())',
    'MWG.UrlCategory cat=MWG.Url().Categories()',
  ])
    assert.equal(analyze(code).valid, false, code)
})
