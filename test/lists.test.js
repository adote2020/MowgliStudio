import test from 'node:test'
import assert from 'node:assert/strict'
import { analyze } from '../src/language.js'
import { simulate } from '../src/runtime.js'
import { defaults } from '../src/samples.js'
import { listTypes, makeList, usages, lookups } from '../src/lists.js'

const pairs = [
  ['a', 'alpha'],
  ['b', 'beta'],
]
const lists = [...listTypes].map(([kind, t]) =>
  makeList({ name: 'Test ' + kind, kind, content: t.placeholder, pairs }, []),
)
function run(src, resources = lists, ctx = {}) {
  const p = analyze(src, resources)
  assert.deepEqual(p.issues, [], src)
  return simulate(p, { ...defaults, ...ctx })
}
const vals = (r) => Object.fromEntries(r.vars.map((x) => [x.name, x.value]))
test('11 types par identifiant, par nom et par nom dynamique, test d’existence et insertion', () => {
  assert.equal(lists.length, 11)
  for (const l of lists) {
    const { getter, exists, type } = listTypes.get(l.kind)
    const source = [
      'STRING name = "' + l.name + '"',
      type + ' a = ' + l.id,
      type + ' b = ' + getter + '("' + l.name + '")',
      type + ' c = ' + getter + '(name)',
      'BOOLEAN found = ' + exists + '(name)',
      'BOOLEAN absent = ' + exists + '("absent")',
      usages(l)[3][1],
    ].join('\n')
    const r = run(source, JSON.parse(JSON.stringify(lists)))
    assert.equal(r.decision, 'neutral', r.reason)
    const v = vals(r)
    assert.equal(v.a, v.b)
    assert.equal(v.a, v.c)
    assert.equal(v.a, v.maListe)
    assert.equal(v.found, 'TRUE')
    assert.equal(v.absent, 'FALSE')
  }
})
test('ID SSE, caractères spéciaux, conservation de la casse et des underscores, collisions', () => {
  const name = 'Allow User : Facebook_Application Domains'
  const a = makeList({ name, kind: 'STRING' }, [])
  assert.equal(a.id, 'list_AllowUserFacebook_ApplicationDomains')
  const same = 'Allow-User\tFacebook_Application.Domains!'
  assert.throws(() => makeList({ name: same, kind: 'NUMBER' }, [a]), /déjà utilisé/)
  assert.throws(() => makeList({ name: same, kind: 'STRING' }, [a, ...lists], lists[0].id), /déjà utilisé/)
  const b = makeList({ name, kind: 'STRING', content: 'foo' }, [a], a.id)
  assert.equal(vals(run('STRING a=Get(' + a.id + ',0)', [b])).a, 'foo')
  assert.equal(makeList({ name: 'IF', kind: 'STRING' }, []).id, 'list_IF')
  assert.equal(makeList({ name: ' 4_.-__é!B', kind: 'STRING' }, []).id, 'list_4___B')
  assert.throws(() => makeList({ name: ' :+!', kind: 'STRING' }, []), /au moins/)
})
test('clés uniques et accès au dictionnaire', () => {
  assert.throws(
    () => makeList({ name: 'Dico', kind: 'MAP', pairs: [...pairs, ['a', 'third']] }, []),
    /double/,
  )
  assert.throws(() => makeList({ name: 'Dico', kind: 'MAP', pairs: [['', 'oops']] }, []), /manquante/)
  const r = run('STRING value = Get(list_TestMAP,"a") BOOLEAN has = MWG.GetMapByName("Test MAP").HasKey("b")')
  assert.deepEqual(vals(r), { value: 'alpha', has: 'TRUE' })
})
test('mauvaise fonction, type de variable incohérent, liste absente et Exists', () => {
  const a = analyze('VECTOR<STRING> v=MWG.StringListByName("Test NUMBER")', lists)
  assert.equal(a.valid, false)
  assert.match(a.issues[0].message, /MWG.NumberListByName/)
  assert.equal(analyze('VECTOR<Net.IP> v=list_TestSTRING', lists).valid, false)
  assert.equal(analyze('list_TestSTRING = "abc"', lists).valid, false)
  assert.equal(vals(run('BOOLEAN b=MWG.NumberListByNameExists("Test STRING")')).b, 'FALSE')
  const r = run('STRING name="Test IP" VECTOR<STRING> v=MWG.StringListByName(name)')
  assert.equal(r.decision, 'unknown')
  assert.match(r.reason, /MWG.IPListByName/)
  assert.equal(run('VECTOR<NUMBER> v=MWG.NumberListByName("absent")').decision, 'unknown')
  assert.equal(
    vals(
      run('BOOLEAN a=MWG.StringListByNameExists("Vide")', [makeList({ kind: 'STRING', name: 'Vide' }, [])]),
    ).a,
    'TRUE',
  )
})
test('accès ByID documentés', () => {
  const byID = [...lookups].filter(([, s]) => s.field === 'id')
  assert.equal(byID.length, 4)
  for (const [fn, s] of byID) {
    const list = lists.find((l) => l.kind === s.kind)
    const value = vals(run(listTypes.get(s.kind).type + ' a = ' + fn + '("' + list.id + '")'))
    assert.equal(value.a, JSON.stringify(list.values))
  }
})
test('validation des adresses, plages, nombres et expressions', () => {
  for (const [kind, content] of [
    ['IP', '123.4.5.999'],
    ['IP', '123'],
    ['IPRANGE', '10.0.0.0/33'],
    ['IPRANGE', '10.1.1.5-10.1.1.1'],
    ['NUMBER', 'xyz'],
    ['NUMBER', 'Infinity'],
    ['REGEX', '[abc'],
  ])
    assert.throws(() => makeList({ name: 'Bad', kind, content }, []), /Ligne 1/)
})
test('conditions proxy avec listes et données simulées', () => {
  const r = run(
    'BOOLEAN ip=Contains(list_TestIP,MWG.ClientIP)\nBOOLEAN range=Net.IsInRangeList(MWG.ClientIP,list_TestIPRANGE)\nBOOLEAN number=Contains(list_TestNUMBER,443)\nBOOLEAN regex=RegExJSi.Matches(list_TestREGEX,MWG.Url.Host)\nBOOLEAN smart=MWG.SmartMatch(MWG.Url,list_TestSMARTMATCH)\nNUMBER count=Size(list_TestCA)\nIF ip AND range AND number AND regex AND smart THEN MWG.Block("Test")',
    lists,
    { url: 'https://abc.example.org/' },
  )
  assert.equal(r.decision, 'blocked', JSON.stringify(r))
  assert.equal(vals(r).count, '1')
  const v6 = makeList({ kind: 'IPRANGE', name: 'Adresses', content: '2001:db8::/32' }, [])
  assert.equal(
    vals(run('BOOLEAN b=Net.IsInRangeList(MWG.ClientIP,list_Adresses)', [v6], { ip: '2001:db8::1' })).b,
    'TRUE',
  )
})
test('les listes du projet priment sur les données JSON de test', () => {
  const r = run('VECTOR<STRING> v=MWG.StringListByName("Test STRING")', lists, {
    fixtures: '{"MWG.StringListByName":{"Test STRING":["autre"]}}',
  })
  assert.equal(vals(r).v, JSON.stringify(lists[0].values))
})
