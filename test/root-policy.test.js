import test from 'node:test'
import assert from 'node:assert/strict'
import { analyzePolicy, analyzeProject, ROOT_POLICY } from '../src/language.js'
import { ruleEvents } from '../src/ruleSettings.js'
import { makeList } from '../src/lists.js'
import { simulate } from '../src/runtime.js'
import { singleCycle as defaults } from '../src/samples.js'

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

test('Root Policy initialise directement les deux mémoires avant les règles et dans les branches retenues', () => {
  const policy = [
    'BOOLEAN debugON = FALSE',
    'MWG.SetUserDefinedVar("demo.doAllow", debugON)',
    'MWG.SetUserDefinedVar("demo.allowBy", "")',
    'MWG.ConnectionVariablesAdd("mode", "initial")',
    'IF MWG.UserDefinedVar("demo.parsing").ToString == "" THEN {',
    '  MWG.SetUserDefinedVar("demo.coachingTime", 1440)',
    '  IF MWG.CommandName == "POST" THEN MWG.ConnectionVariablesAdd("mode", "post")',
    '  ELSE MWG.ConnectionVariablesAdd("mode", "get")',
    '} ELSE MWG.SetUserDefinedVar("ignored", TRUE)',
  ].join('\n')
  const root = analyzeProject({ [ROOT_POLICY]: policy }, ROOT_POLICY)
  assert.deepEqual(root.issues, [])
  assert.deepEqual(root.globals.map(g => g.name), ['debugON'])
  const initial = simulate(root, defaults)
  assert.equal(initial.decision, 'neutral')
  assert.equal(values(initial)['demo.doAllow'], 'FALSE')
  assert.equal(values(initial)['demo.allowBy'], '')
  assert.equal(values(initial)['demo.coachingTime'], '1440')
  assert.equal(values(initial).mode, 'get')
  assert.equal(values(initial).ignored, undefined)
  const p = project(policy, 'IF NOT MWG.UserDefinedVar("demo.doAllow").ToBoolean THEN ' +
    'MWG.Allow(MWG.ConnectionVariablesGet("mode"))')
  assert.deepEqual(p.issues, [])
  assert.equal(simulate(p, { ...defaults, method: 'POST' }).reason, 'post')
  assert.equal(simulate(p, defaults).reason, 'get')
})

test('Une Root Policy limitée aux écritures temporaires est exécutée une seule fois par Ruleset', () => {
  const files = {
    [ROOT_POLICY]: 'MWG.SetUserDefinedVar("k", TRUE)\nMWG.ConnectionVariablesAdd("k", "initial")',
    [main]: 'IF MWG.UserDefinedVar("k").ToBoolean THEN MWG.ConnectionVariablesAdd("k", "suite")',
    'suite.mwg': 'MWG.Allow(MWG.ConnectionVariablesGet("k"))',
  }
  const group = { name: 'Test', events: ruleEvents, enabled: true, members: [main, 'suite.mwg'] }
  const p = analyzePolicy(files, [], new Map(), undefined, group)
  assert.deepEqual(p.issues, [])
  const result = simulate(p, defaults)
  assert.equal(result.reason, 'suite')
  assert.equal(result.history.filter(s => s.file === ROOT_POLICY && s.changedConnection === 'k').length, 1)
})

test('Root Policy expose les types du IF mais initialise uniquement la branche exécutée', () => {
  const policy = [
    'MWG.URL currentURL = MWG.Url()',
    'IF (currentURL.ToString == "https://www.google.com/") THEN {',
    '  STRING protocol = "https"',
    '  STRING double_separator = "//"',
    '  VECTOR<STRING> blacklist = list_DomaineBlacklist',
    '}',
    'IF Valid(protocol) THEN STRING prefix = protocol + ":" + double_separator',
  ].join('\n')
  const p = project(policy, 'IF Valid(prefix) THEN MWG.Allow(prefix) ELSE MWG.Block("absent")')
  assert.deepEqual(p.issues, [])
  assert.deepEqual(p.globals.filter((g) => g.conditional).map((g) => g.name),
    ['protocol', 'double_separator', 'blacklist', 'prefix'])
  const yes = simulate(p, { ...defaults, url: 'https://www.google.com' })
  assert.equal(yes.reason, 'https://')
  assert.equal(values(yes).blacklist, '["interdit.fr"]')
  assert.ok(yes.vars.every((v) => v.global))
  const no = simulate(p, defaults)
  assert.equal(no.reason, 'absent')
  assert.deepEqual(values(no), { currentURL: defaults.url })
  assert.ok(no.history.every((s) => s.vars.every((v) => v.name === 'currentURL')))
  assert.match(no.history.find((s) => s.condition === 'Valid(prefix)').tests[0].text, /globale absente/)
})

test('Les expressions des déclarations ignorées ne sont jamais évaluées, même en simulation isolée', () => {
  const files = { [ROOT_POLICY]: 'IF FALSE THEN {\n NUMBER crash = 1 / 0\n' +
    ' VECTOR<STRING> absent = MWG.StringListByName("inconnue")\n} ELSE { BOOLEAN ok = FALSE }' }
  const p = analyzeProject(files, ROOT_POLICY)
  assert.deepEqual(p.issues, [])
  const result = simulate(p, defaults)
  assert.equal(result.decision, 'neutral', result.reason)
  assert.deepEqual(values(result), { ok: 'FALSE' })
})

test('IF imbriqués et ELSE IF peuvent déclarer le même nom avec le même type', () => {
  const p = project('IF MWG.CommandName == "GET" THEN { IF TRUE THEN STRING choix="get" } ' +
    'ELSE IF MWG.CommandName == "POST" THEN STRING choix="post" ELSE STRING choix="autre"\n' +
    'STRING copie = choix', 'MWG.Allow(copie)')
  assert.deepEqual(p.issues, [])
  assert.deepEqual(p.globals.map((g) => g.name), ['choix', 'copie'])
  for (const [method, expected] of [['GET', 'get'], ['POST', 'post'], ['PUT', 'autre']])
    assert.equal(simulate(p, { ...defaults, method }).reason, expected)
})

test('Une globale conditionnelle reste modifiable dans CALL, INCLUDE et le Ruleset', () => {
  const files = {
    [ROOT_POLICY]: 'IF TRUE THEN NUMBER n = 0',
    [main]: 'ROUTINE Test ON ANY { CALL "Ajout" INCLUDE "Enfant" }',
    'appel.mwg': 'ROUTINE Ajout ON () { n = n + 1 }',
    'enfant.mwg': 'ROUTINE Enfant ON ANY { n = n + 2 }',
    'suite.mwg': 'ROUTINE Suite ON ANY { MWG.Allow(ToString(n)) }',
  }
  const group = { name: 'Test', events: ruleEvents, enabled: true, members: [main, 'suite.mwg'] }
  const p = analyzePolicy(files, lists, new Map(), undefined, group)
  assert.deepEqual(p.issues, [])
  const result = simulate(p, defaults)
  assert.equal(result.reason, '3')
  assert.equal(result.history.filter((s) => s.file === ROOT_POLICY && s.changed === 'n').length, 1)
  assert.equal(values(simulate(project(files[ROOT_POLICY], files[main], files), defaults)).n, '3')
})

test('Une globale ignorée ne peut être ni lue ni créée par simple affectation', () => {
  for (const code of ['DEBUG(x)', 'x = 42']) {
    const p = project('IF FALSE THEN NUMBER x = 1', 'ROUTINE Test ON ANY {\n' + code + '\n}')
    assert.deepEqual(p.issues, [])
    const r = simulate(p, defaults)
    assert.equal(r.decision, 'unknown')
    assert.match(r.reason, /x.*Root Policy/)
    assert.equal(r.line, 2)
    assert.deepEqual(values(r), {})
  }
  const guarded = project('IF FALSE THEN NUMBER x', 'IF Valid(x) AND x > 0 THEN MWG.Block("non")')
  assert.equal(simulate(guarded, defaults).decision, 'neutral')
})

test('Les conditions ne contournent pas les restrictions de Root Policy ni les portées locales', () => {
  for (const bad of [
    'IF 1 THEN NUMBER x',
    'IF TRUE THEN NUMBER x ELSE STRING x',
    'IF TRUE THEN { NUMBER x NUMBER x }',
    'IF TRUE THEN NUMBER x NUMBER x',
    'IF TRUE THEN NUMBER x ELSE NUMBER y = x',
    'IF TRUE THEN NUMBER x ELSE { IF FALSE THEN MWG.Allow("non") }',
    'IF FALSE THEN { CALL "Autre" }',
    'IF TRUE THEN { NUMBER x = 1 x = 2 }',
    'IF TRUE THEN LOOP 2 { NUMBER x }',
    'MWG.ConnectionVariablesAdd("k", FALSE)',
    'MWG.SetUserDefinedVar("k")',
    'IF TRUE THEN MWG.ConnectionVariablesRemove("k")',
    'MWG.SetUserGroups(MWG.UserGroups())',
  ]) assert.equal(project(bad, 'DEBUG(1)').valid, false, bad)
  assert.equal(project('IF TRUE THEN NUMBER x', 'STRING x').valid, false)
  assert.equal(project('', 'IF TRUE THEN NUMBER local DEBUG(local)').valid, false)
})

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
