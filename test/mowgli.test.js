import test from 'node:test'
import assert from 'node:assert/strict'
import { analyze } from '../src/language.js'
import { simulate } from '../src/runtime.js'
import { examples, singleCycle as defaults, generate, template, fields, operations } from '../src/samples.js'
import { signatures } from '../src/catalog.js'

function run(src, overrides = {}) {
  const p = analyze(src)
  assert.deepEqual(
    p.issues.filter((a) => a.severity === 'error'),
    [],
    src,
  )
  return simulate(p, { ...defaults, ...overrides })
}
const vals = (r) => Object.fromEntries(r.vars.map((x) => [x.name, x.value]))
test('Groupes AD · noms simples, domaines et noms distinctifs sur plusieurs lignes', () => {
  const src = 'VECTOR<STRING> groupes = MWG.UserGroups()'
  const dn = 'CN=Accès Web,OU=Groupes,DC=exemple,DC=fr'
  const groups = ' Employés, IT ,\r\n\n ENTREPRISE\\Direction générale \n' + dn
  assert.deepEqual(JSON.parse(vals(run(src, { groups })).groupes), [
    'Employés',
    'IT',
    'ENTREPRISE\\Direction générale',
    dn,
  ])
  assert.equal(vals(run(src, { groups: ' ,\n ' })).groupes, '[]')
})
test('SetUserGroups remplace le vecteur sans modifier la lecture précédente et accepte un vecteur vide', () => {
  const result = run(
    'VECTOR<STRING> avant = MWG.UserGroups()\n' +
      'VECTOR<STRING> nouveaux = "Support", "Accès Web"\n' +
      'MWG.SetUserGroups(nouveaux)\n' +
      'VECTOR<STRING> apres = MWG.UserGroups()\n' +
      'VECTOR<STRING> vide\nMWG.SetUserGroups(vide)\n' +
      'BOOLEAN aucun = IsEmpty(MWG.UserGroups())',
    { groups: 'IT' },
  )
  assert.equal(result.decision, 'neutral', result.reason)
  assert.equal(vals(result).avant, '["IT"]')
  assert.equal(vals(result).apres, '["Support","Accès Web"]')
  assert.equal(vals(result).aucun, 'TRUE')
  assert.ok(analyze('MWG.SetUserGroups("IT")').issues.some((issue) => issue.severity === 'error'))
})
test('1 010 signatures du catalogue, types et arité', () => {
  const catalog = signatures.filter((s) => !s.builtin)
  assert.equal(catalog.length, 1010)
  for (const s of catalog) {
    const decl = s.args.map((t, i) => t + ' a' + i).join('\n')
    const call = s.name + '(' + s.args.map((_, i) => 'a' + i).join(', ') + ')'
    const code = decl + '\n' + (s.result === 'VOID' ? '' : s.result + ' r = ') + call
    assert.deepEqual(analyze(code).issues, [], code)
  }
})
test('exemples du projet', () => {
  for (const src of Object.values(examples)) assert.deepEqual(analyze(src).issues, [])
  const s = examples['filtrage-web.mwg']
  assert.equal(defaults.user, '')
  assert.equal(run(s).decision, 'neutral')
  assert.equal(run(s, { user: 'demo@example.org' }).decision, 'allowed')
  assert.equal(run(s, { url: 'https://example.org/' }).decision, 'blocked')
  assert.equal(run(s, { user: '' }).decision, 'neutral')
  assert.equal(run(s, { trigger: 'Web.Response' }).decision, 'neutral')
  assert.equal(
    run(examples['telechargements.mwg'], { trigger: 'Web.Response', url: 'https://example.org/A.EXE' })
      .decision,
    'blocked',
  )
  assert.equal(vals(run(examples['en-tetes.mwg'])).proxy, 'Mowgli')
})
test('chaque combinaison du générateur compile', () => {
  for (const field in fields)
    for (const op in operations) {
      const src = generate({
        ...template,
        conditions: [{ field, op, header: 'User-Agent', value: 'a"b\\c' }, ...template.conditions],
      })
      assert.deepEqual(analyze(src).issues, [], src)
    }
  assert.equal(run(generate(template), { url: 'https://example.org/' }).decision, 'blocked')
})
test('diagnostics et positions', () => {
  for (const src of [
    'BOOLEAN x = 1',
    'NUMBER x = "12"',
    'IF TRUE { END }',
    'IF 1 THEN EXIT',
    'x = "a"',
    'StartsWith("a","b")',
    'STRING s = MWG.Allow("x")',
    'MWG.Block()',
    'MWG.Allow(2)',
    'MWG.NotReal',
    'BREAK',
    'ROUTINE x ON (Request) {}',
    'ROUTINE x ON ANY {',
    'STRING x = "open',
    'VECTOR<STRING> s = "hello",2',
    'NUMBER s NUMBER s',
    'MAP<BOOLEAN,NUMBER> m',
    'STRING host = MWG.url.host',
    'IF TRUE THEN { MWG.Block("x")',
    'BOOLEAN b = TRUE AND 1',
  ])
    assert.equal(analyze(src).valid, false, src)
  const a = analyze('STRING x\nNUMBER n = x').issues[0]
  assert.equal(a.line, 2)
  assert.equal(a.column, 12)
})
test('appels imbriqués et méthodes chaînées', () => {
  const p = run(
    'STRING s = MWG.Request.Headers.Get("user-agent").ToLower STRING t = MWG.Get(MWG.Headers(MWG.Request()), "User-Agent")',
  )
  assert.equal(vals(p).s, 'mozilla/5.0')
  assert.equal(vals(p).t, 'Mozilla/5.0')
})
test('littéraux et précédence', () => {
  const p = run(
    'NUMBER n=2+3*4 STRING s="\\x41#//\\n" // note\n# note\nIF NOT FALSE AND n==14 THEN MWG.Allow(s) ELSE EXIT',
  )
  assert.equal(p.reason, 'A#//\n')
})
test('vector, map, FOR et LOOP', () => {
  const p = run(
    'VECTOR<NUMBER> v = 2,3 VECTOR<NUMBER> w=Add(v,5) NUMBER i NUMBER n FOR i IN w DO { IF i==2 THEN CONTINUE n=n+i } MAP<STRING,NUMBER> m=("v",n) m=Set(m,"k",Size(v)) LOOP 3 { n=n+Get(m,"k") IF n>10 THEN BREAK }',
  )
  assert.equal(vals(p).n, '12')
  assert.equal(vals(p).v, '[2,3]')
})
test('routines, appel hors déclencheur et arrêt de la routine parente', () => {
  const s =
    'ROUTINE A ON () { END(2) } ROUTINE B ON ANY { CALL("A") MWG.Allow("non") } ROUTINE C ON ANY { MWG.Block("oui") }'
  assert.equal(run(s).reason, 'oui')
  assert.equal(run('ROUTINE A ON ANY { EXIT } MWG.Allow("non")').decision, 'neutral')
})
test('EmbeddedObject et contexte HTTP', () => {
  const s =
    'IF InitialTrigger=="Web.Response" AND MWG.Response.StatusCode==200 THEN MWG.Allow(MediaType.FromHeader.ToString)'
  assert.equal(run(s, { trigger: 'EmbeddedObject', initial: 'Web.Response' }).reason, 'text/html')
  assert.equal(run(s).decision, 'neutral')
  assert.equal(run('STRING a=MWG.Url.Path', { method: 'CONNECT' }).decision, 'unknown')
})
test('Un ancien brouillon JSON invalide ne bloque pas la simulation locale', () => {
  for (const fixtures of ['{', 'null', '[]']) {
    const r = run('MWG.Allow("ok")', { fixtures })
    assert.equal(r.decision, 'allowed')
    assert.ok(r.logs.some((log) => log.type === 'warn' && log.message.includes('JSON invalide')))
  }
})
test('données SSE manquantes, forcées, incorrectes', () => {
  const s =
    'IF Contains(MWG.StringListByName("Sites"), MWG.Url.Host) THEN MWG.Block("non") ELSE MWG.Allow("oui")'
  assert.equal(run(s).decision, 'unknown')
  assert.equal(
    run(s, { fixtures: '{"MWG.StringListByName":{"Sites":["www.skyhighsecurity.com"]}}' }).decision,
    'blocked',
  )
  assert.equal(run(s, { fixtures: '{"MWG.StringListByName":{"Sites":[2]}}' }).decision, 'unknown')
  assert.equal(run(s, { fixtures: '{' }).decision, 'unknown')
})
test('limites et invalidité', () => {
  assert.equal(run('LOOP 99999999 {}').decision, 'unknown')
  assert.equal(run('NUMBER n = 2 / 0').decision, 'unknown')
  assert.equal(
    run('JSON j=JSON.FromString("bad") IF NOT Valid(j) THEN MWG.Block("json")').decision,
    'blocked',
  )
  assert.equal(run('MWG.Allow("oui")', { url: 'invalide' }).decision, 'unknown')
})
test('DEBUG imprime avec la conversion locale de ToString et conserve l’ordre', () => {
  const r = run(`NUMBER n = 2
    VECTOR<NUMBER> v = 2, 5
    MAP<STRING,NUMBER> m = ("n",2)
    DEBUG(n)
    DEBUG(n > 5)
    DEBUG("nom " + MWG.Username)
    DEBUG(v)
    DEBUG(ToString(v))
    DEBUG(m)
    DEBUG(ToString(m))
    DEBUG("")
    EXIT DEBUG(42)`)
  const prints = r.logs.filter((l) => l.type === 'debug')
  assert.deepEqual(
    prints.map((l) => l.message),
    [
      'DEBUG · 2',
      'DEBUG · FALSE',
      'DEBUG · nom ' + defaults.user,
      'DEBUG · [2,5]',
      'DEBUG · [2,5]',
      'DEBUG · [["n",2]]',
      'DEBUG · [["n",2]]',
      'DEBUG · ""',
    ],
  )
  assert.equal(prints[0].line, 4)
  for (const src of ['DEBUG()', 'DEBUG(1,2)', 'DEBUG(x)', 'NUMBER n=DEBUG(2)', 'DEBUG(MWG.Allow("x"))'])
    assert.equal(analyze(src).valid, false, src)
})
test('les tests composés ne réévaluent aucune expression sautée', () => {
  const r = run(`NUMBER n=1
    IF n > 3 AND MWG.ApplicationCategory == "web" THEN EXIT ELSE n = 2
    IF n==2 OR 1/0==0 THEN DEBUG(n)`)
  const [a, b] = r.history.filter((s) => s.tests)
  assert.equal(a.branch, 'ELSE')
  assert.equal(a.ok, false)
  assert.equal(a.tests[0].text, '1 > 3')
  assert.equal(a.tests[1].skipped, true)
  assert.equal(a.tests[1].expression, 'MWG.ApplicationCategory == "web"')
  assert.equal(b.tests[1].skipped, true)
  assert.equal(b.ok, true)
  assert.equal(a.vars[0].value, '1')
  assert.equal(b.vars[0].value, '2')
})
test('états successifs dans une boucle et fin de routine', () => {
  const r = run(`ROUTINE Demo ON ANY {
    NUMBER n
    LOOP 3 {
      n=n+1
      IF n<2 THEN { STRING local="ok" DEBUG(local) }
      DEBUG(n)
    }
  }`)
  const conditions = r.history.filter((s) => s.tests)
  assert.deepEqual(
    conditions.map((s) => s.vars[0].value),
    ['1', '2', '3'],
  )
  assert.deepEqual(
    conditions.map((s) => s.ok),
    [true, false, false],
  )
  assert.equal(r.history.at(-1).title, 'Fin de Demo')
  assert.equal(r.history.at(-1).line, 8)
  assert.deepEqual(
    r.history.at(-1).vars.map((v) => v.name),
    ['n'],
  )
  for (const l of r.logs) assert.equal(l.line, r.history[l.step].line)
})
test('inventaire au point d’arrêt avant la sortie des blocs', () => {
  for (const stop of ['n=n/0', 'MWG.Block("stop")', 'EXIT']) {
    const r = run(`ROUTINE Test ON ANY {
      NUMBER n=42
      IF TRUE THEN {
        STRING state="avant"
        ${stop}
        state="après"
      }
    }`)
    const last = r.history.at(-1)
    assert.equal(last.line, 5)
    assert.equal(last.routine, 'Test')
    assert.deepEqual(
      last.vars.map((v) => v.value),
      ['42', 'avant'],
    )
    assert.equal(last.title, r.reason)
  }
})
test('les en-têtes restent figés dans chaque étape', () => {
  const r = run(`MWG.HeaderMap h=MWG.Request.Headers
    h.Add("X-Test","after")
    DEBUG(h)`)
  assert.doesNotMatch(r.history[0].vars[0].value, /after/)
  assert.match(r.history[1].vars[0].value, /after/)
})
test('l’historique borné garde le dernier état', () => {
  const r = run('NUMBER n LOOP 1400 { n=n+1 }')
  assert.ok(r.omitted > 0)
  assert.equal(r.history.at(-1).vars[0].value, '1400')
})
test('fin de routine après réduction de la trace', () => {
  const r = run('ROUTINE Longue ON ANY { NUMBER total LOOP 1100 { total=total+1 } }')
  assert.equal(r.history.at(-1).title, 'Fin de Longue')
  assert.equal(r.history.at(-1).vars[0].value, '1100')
})
