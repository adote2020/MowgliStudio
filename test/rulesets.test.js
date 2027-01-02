import test from 'node:test'
import assert from 'node:assert/strict'
import { analyzePolicy, analyzeProject, analyzeStandalone, ROOT_POLICY, rulesetVariables } from '../src/language.js'
import { simulate } from '../src/runtime.js'
import { singleCycle as defaults } from '../src/samples.js'
import {
  headerChanges,
  toggleEvent,
  updateMembership,
  ruleEvents,
  ruleTree,
  prepareMember,
} from '../src/ruleSettings.js'
import { importProject, exportProject } from '../src/project.js'

const group = { name: 'Navigation', enabled: true, events: ruleEvents, members: ['p.mwg', 'b.mwg'] }
const files = {
  [ROOT_POLICY]: 'NUMBER n = 0',
  'b.mwg': 'ROUTINE B ON ANY { DEBUG(n) }',
  'other.mwg': 'IF',
  'p.mwg': 'ROUTINE P ON (Web.Request) { INCLUDE "C" DEBUG("P") n = n+1 }',
  'child.mwg': 'ROUTINE C ON ANY { INCLUDE "D" DEBUG("C") n = n+1 }',
  'd.mwg': 'ROUTINE D ON ANY { DEBUG("D") n = n+1 }',
}
function run(options = {}, edits = {}, ctx = defaults) {
  const p = analyzePolicy({ ...files, ...edits }, [], new Map(), undefined, { ...group, ...options })
  assert.deepEqual(p.issues, [])
  return simulate(p, ctx)
}
const logs = (result) => result.logs.filter((log) => log.type === 'debug').map((log) => log.message.slice(8))

test('Création dans Standalone Rule depuis une règle de groupe, sans rattachement implicite', () => {
  const cache = new Map()
  analyzeProject(files, 'p.mwg', [], cache, undefined, group)
  const plan = prepareMember(cache, undefined, 'Contrôle local')
  assert.equal(plan.file, 'Controle_local.mwg')
  assert.equal(plan.group, undefined)
  assert.ok(plan.code.includes('ON (' + ruleEvents.join(', ') + ') [enabled="true"'))
  const project = { ...files, [plan.file]: plan.code }
  const { roots } = analyzeProject(project, plan.file).includes
  const tree = ruleTree(roots, [group])
  assert.deepEqual(tree.standalone.map(r => r.file), ['other.mwg', plan.file])
  assert.equal(tree.byFile.get(plan.file), undefined)
  assert.deepEqual(group.members, ['p.mwg', 'b.mwg'])
  const disabled = prepareMember(cache, undefined, 'Test', ['Web.Response'], false)
  assert.ok(disabled.code.includes('ON (Web.Response) [enabled="false"]'))
})

test('Une règle autonome ne peut ni remplacer un fichier ni devenir un enfant par inadvertance', () => {
  const cache = new Map()
  analyzeProject({ ...files, 'extra.mwg': 'INCLUDE "En_attente"' }, 'extra.mwg', [], cache)
  for (const name of ['p.mwg', 'En attente']) assert.ok(prepareMember(cache, undefined, name).error)
})

test('Un Ruleset vide accepte une première règle, visible uniquement dans le groupe', () => {
  const empty = { ...group, members: [] }
  const cache = new Map()
  const base = analyzeProject(files, 'p.mwg', [], cache)
  assert.deepEqual(ruleTree(base.includes.roots, [empty]).standalone, base.includes.roots)
  const plan = prepareMember(cache, empty, 'Première règle')
  const project = { ...files, [plan.file]: plan.code }
  const { roots } = analyzeProject(project, plan.file).includes
  const tree = ruleTree(roots, [plan.group])
  assert.deepEqual(plan.group.members, [plan.file])
  assert.equal(tree.byFile.get(plan.file), plan.group)
  assert.ok(!tree.standalone.some((r) => r.file === plan.file))
  assert.deepEqual(ruleTree(roots, updateMembership([plan.group], plan.file)).standalone, roots)
})

test('Les enfants suivent le parent et la racine revient après le dernier retrait', () => {
  const { roots } = analyzeProject(files, 'p.mwg').includes
  const second = { ...group, name: 'Autre', members: ['p.mwg'], enabled: false }
  const tree = ruleTree(roots, [group, second])
  assert.deepEqual(tree.standalone.map((r) => r.file), ['other.mwg'])
  assert.equal(tree.byFile.get('d.mwg'), group)
  const remaining = ruleTree(roots, [second])
  assert.equal(remaining.byFile.get('child.mwg'), second)
  assert.deepEqual(remaining.standalone.map((r) => r.file), ['b.mwg', 'other.mwg'])
  assert.deepEqual(ruleTree(roots, []).standalone, roots)
})

test('La simulation autonome ignore les autres racines, conserve les INCLUDE et résout les CALL', () => {
  const project = { ...files, 'extra.mwg': 'CALL "B" DEBUG("suite")' }
  const { roots } = analyzeProject(project, 'p.mwg').includes
  const { standalone } = ruleTree(roots, [{ ...group, members: ['b.mwg', 'other.mwg'] }])
  const policy = analyzeStandalone(project, standalone)
  assert.deepEqual(policy.issues, [])
  assert.deepEqual(policy.rootPrograms.map((p) => p.file), ['p.mwg', 'extra.mwg'])
  assert.deepEqual(logs(simulate(policy, defaults)), ['P', 'C', 'D', '3', 'suite'])
})

test('Web Control · currentURL de la règle précédente et liste de Root Policy', () => {
  const project = {
    [ROOT_POLICY]: 'VECTOR<STRING> blacklist = "EXAMPLE.ORG" NUMBER visites = 0',
    'b.mwg': `ROUTINE Filtering_By_domain ON ANY {
      visites = visites + 1
      IF ContainsCaseInsensitive(blacklist, MWG.Host(currentURL)) THEN MWG.Block("Site interdit")
      ELSE MWG.Allow("Site autorisé")
    }`,
    'p.mwg': 'ROUTINE Init ON ANY { MWG.URL currentURL = MWG.Url() }',
  }
  const cache = new Map()
  const edit = (g) => analyzeProject(project, 'b.mwg', [], cache, undefined, g)
  const p = edit(group)
  assert.deepEqual(p.issues, [])
  const [url] = rulesetVariables(p, p.source.indexOf('currentURL'))
  assert.equal(url.name, 'currentURL')
  assert.equal(url.type, 'MWG.URL')
  assert.equal(url.file, 'p.mwg')
  const policy = analyzePolicy(project, [], cache, undefined, group)
  assert.deepEqual(policy.issues, [])
  for (const [host, decision] of [['example.org', 'blocked'], ['test.fr', 'allowed']]) {
    const r = simulate(policy, { ...defaults, url: 'https://' + host })
    assert.equal(r.decision, decision, r.reason)
    assert.equal(r.vars.find((v) => v.name === 'visites').value, '1')
    assert.equal(r.vars.find((v) => v.name === 'currentURL').ruleset, true)
  }
  assert.equal(edit().valid, false)
  assert.equal(edit({ ...group, members: ['b.mwg', 'p.mwg'] }).valid, false)
  assert.equal(edit({ ...group, members: ['b.mwg'] }).valid, false)
  assert.equal(edit(group).valid, true)
  project['p.mwg'] = 'ROUTINE Init ON ANY { NUMBER currentURL = 0 }'
  assert.match(edit(group).issues[0].message, /incompatible/)
})

test('Le Ruleset partage les écritures et les déclarations des enfants dans l’ordre des INCLUDE', () => {
  const r = run({}, {
    'p.mwg': 'ROUTINE P ON ANY { NUMBER total = 1 INCLUDE "C" }',
    'child.mwg': 'ROUTINE C ON ANY { total = total + 1 STRING message = "ok" INCLUDE "D" }',
    'd.mwg': 'ROUTINE D ON ANY { total = total + 1 DEBUG(message) }',
    'b.mwg': 'ROUTINE B ON ANY { DEBUG(total) DEBUG(message) }',
  })
  assert.deepEqual(logs(r), ['ok', '3', 'ok'])
})

test('Plusieurs routines, fragment et CALL dans le même Ruleset', () => {
  const r = run({}, {
    'p.mwg': 'NUMBER n1 = 2 ROUTINE P ON ANY { NUMBER n2 = n1 } ROUTINE Q ON ANY { n2 = n2 + 1 }',
    'b.mwg': 'CALL "Audit" DEBUG(n2)',
    'audit.mwg': 'ROUTINE Audit ON () { n2 = n2 + 1 }',
  })
  assert.deepEqual(logs(r), ['4'])
})

test('Pas de valeur inventée si la déclaration est ignorée et pas de fuite des blocs locaux', () => {
  for (const header of ['ON (Web.Response)', 'ON ANY [enabled="false"]']) {
    const r = run({}, {
      'p.mwg': 'ROUTINE P ' + header + ' { NUMBER valeur = 3 }',
      'b.mwg': 'ROUTINE B ON ANY { DEBUG(valeur) }',
    })
    assert.equal(r.decision, 'unknown')
    assert.match(r.reason, /valeur.*non initialisée/)
    assert.equal(r.file, 'b.mwg')
  }
  for (const body of ['IF TRUE THEN { NUMBER temporaire = 3 }', 'LOOP 1 { NUMBER temporaire = 3 }']) {
    const p = analyzePolicy({
      'p.mwg': 'ROUTINE P ON ANY { ' + body + ' }',
      'b.mwg': 'DEBUG(temporaire)',
    }, [], new Map(), undefined, group)
    assert.equal(p.valid, false)
    assert.match(p.issues[0].message, /temporaire/)
  }
})

test('RoutineName change à chaque règle du Ruleset', () => {
  const result = run({}, {
    'p.mwg': 'ROUTINE Premiere ON ANY { DEBUG(RoutineName()) }',
    'b.mwg': 'ROUTINE Seconde ON ANY { DEBUG(RoutineName()) }',
  })
  assert.deepEqual(logs(result), ['Premiere', 'Seconde'])
})

test('Groupes AD partagés par CALL, INCLUDE et les règles suivantes du Ruleset pour une simulation', () => {
  const ctx = Object.freeze({ ...defaults, groups: 'Employés' })
  const edits = {
    'p.mwg': 'ROUTINE P ON ANY { DEBUG(MWG.UserGroups()) CALL "Attribuer" INCLUDE "C" }',
    'appel.mwg': 'ROUTINE Attribuer ON ANY { MWG.SetUserGroups(Add(MWG.UserGroups(), "IT")) }',
    'child.mwg': 'ROUTINE C ON ANY { DEBUG(MWG.UserGroups()) MWG.SetUserGroups(Add(MWG.UserGroups(), "RH")) }',
    'b.mwg': 'ROUTINE B ON ANY { DEBUG(MWG.UserGroups()) }',
  }
  const expected = ['["Employés"]', '["Employés","IT"]', '["Employés","IT","RH"]']
  assert.deepEqual(logs(run({}, edits, ctx)), expected)
  assert.deepEqual(logs(run({}, edits, ctx)), expected)
})

test('Création dans un Ruleset · fichier racine en dernière position et déclencheurs du groupe', () => {
  const cache = new Map()
  analyzeProject(files, 'p.mwg', [], cache)
  const original = { ...group, events: ['Web.Request', 'Web.Response'] }
  const plan = prepareMember(cache, original, 'Contrôle vidéo.mwg')
  assert.equal(plan.file, 'Controle_video.mwg')
  assert.equal(
    plan.code,
    'ROUTINE Controle_video ON (Web.Request, Web.Response) [enabled="true", displayName="Contrôle vidéo"] {\n    \n}',
  )
  assert.deepEqual(original.members, ['p.mwg', 'b.mwg'])
  assert.deepEqual(plan.group.members, [...original.members, plan.file])
  const source = plan.code.replace('    ', '    DEBUG("fin")')
  assert.deepEqual(logs(run(plan.group, { [plan.file]: source })), ['P', 'C', 'D', '3', 'fin'])
  const off = prepareMember(cache, original, 'Test', ['Web.Response'], false)
  assert.match(off.code, /ON \(Web.Response\) \[enabled="false"\]/)
  assert.deepEqual(off.group.events, original.events)
})

test('Création dans un Ruleset · noms invalides, déjà pris ou visés par un INCLUDE', () => {
  const cache = new Map()
  analyzeProject(
    { ...files, 'a.mwg': 'INCLUDE "Test" INCLUDE "Autre.mwg" INCLUDE "Test vidéo"' },
    'a.mwg',
    [],
    cache,
  )
  for (const name of ['../test', 'ROUTINE', 'P', 'child', 'D', 'Test', 'Autre', 'Test vidéo']) {
    assert.ok(prepareMember(cache, group, name).error, name)
  }
  assert.equal(prepareMember(cache, group, '').empty, true)
})

function edit(source, options, routine) {
  const cache = new Map()
  const file = Object.keys(files).find((f) => files[f] === source) || 'Ma règle.mwg'
  analyzeProject({ ...files, [file]: source }, file, [], cache)
  const { raw } = headerChanges(cache, { file, routine }, options)
  assert.deepEqual(analyzeProject({ ...files, [file]: raw }, file).issues, [])
  return raw
}
test('Activation, déclencheurs et attributs existants restent synchronisés sans réécrire le corps', () => {
  const source =
    '// ROUTINE Test ON ANY\r\nROUTINE P ON ANY [displayName="A, [B]",\r\n  prerun="false"] { DEBUG("enabled") }'
  const off = edit(source, { enabled: false })
  assert.equal(off, source.replace('[displayName', '[enabled="false", displayName'))
  const on = edit(off, { enabled: true })
  assert.equal(on, off.replace('enabled="false"', 'enabled="true"'))
  const events = toggleEvent(['ANY'], 'Web.Response', false)
  const changed = edit(off, { events })
  assert.equal(changed, off.replace('P ON ANY', 'P ON (Web.Request, EmbeddedObject)'))
  const commented = edit('ROUTINE A ON (Web.Request, // test\n Web.Response) {}', { events: ['Web.Request'] })
  assert.match(commented, /\/\/ test\n /)
  assert.equal(edit('ROUTINE A ON ANY {}', { events: [] }), 'ROUTINE A ON () [enabled="true"] {}')
  assert.deepEqual(toggleEvent(['Error'], 'Web.Response', true), ['Web.Response', 'Error'])
})
test('Fichier libre, modification ciblée et activation groupée de plusieurs routines', () => {
  assert.equal(
    edit('DEBUG("ok")', { enabled: false }),
    'ROUTINE Ma_regle ON ANY [enabled="false"] {\nDEBUG("ok")\n}',
  )
  const source = 'ROUTINE A ON ANY {} ROUTINE B ON () {}'
  assert.equal(
    edit(source, { events: ruleEvents }, 'B'),
    'ROUTINE A ON ANY {} ROUTINE B ON (Web.Request, Web.Response, EmbeddedObject) [enabled="true"] {}',
  )
  assert.equal(edit(source, { enabled: false }).match(/enabled="false"/g).length, 2)
  assert.throws(() => edit('ROUTINE A ON (', { enabled: false }), /Corrigez/)
})
test('Le Ruleset suit son ordre, termine les descendants et initialise une seule fois les globales', () => {
  const result = run()
  assert.deepEqual(logs(result), ['P', 'C', 'D', '3'])
  assert.equal(result.history.filter((step) => step.file === ROOT_POLICY && step.changed === 'n').length, 1)
  assert.deepEqual(logs(run({ members: ['b.mwg', 'p.mwg'] })), ['0', 'P', 'C', 'D'])
  assert.deepEqual(logs(run({ members: ['child.mwg', 'p.mwg', 'b.mwg'] })), ['P', 'C', 'D', '3'])
  assert.deepEqual(logs(simulate(analyzeProject(files, 'p.mwg'), defaults)), ['P', 'C', 'D'])
  assert.equal(analyzePolicy(files).valid, false)
})
test('Les filtres du Ruleset et des membres se cumulent et une règle désactivée ne lance pas ses enfants', () => {
  assert.deepEqual(logs(run({ enabled: false })), [])
  assert.deepEqual(logs(run({ events: ['Web.Response'] })), [])
  assert.deepEqual(logs(run({}, {}, { ...defaults, trigger: 'Web.Response' })), ['0'])
  assert.deepEqual(logs(run({}, { 'p.mwg': edit(files['p.mwg'], { enabled: false }) })), ['0'])
  assert.deepEqual(logs(run({}, { 'child.mwg': edit(files['child.mwg'], { enabled: false }) })), ['P', '1'])
  assert.deepEqual(
    logs(
      run(
        {},
        { 'p.mwg': 'CALL "C" DEBUG("suite")', 'child.mwg': edit(files['child.mwg'], { enabled: false }) },
      ),
    ),
    ['suite', '0'],
  )
})
test('Arrêt immédiat depuis un INCLUDE, et retour au membre suivant après END(1)', () => {
  for (const [command, decision] of [
    ['MWG.Exit()', 'neutral'],
    ['MWG.Block("stop")', 'blocked'],
    ['MWG.Allow("ok")', 'allowed'],
  ]) {
    const r = run({}, { 'child.mwg': 'ROUTINE C ON ANY { INCLUDE "D" ' + command + ' }' })
    assert.equal(r.decision, decision)
    assert.deepEqual(logs(r), ['P'])
    assert.equal(r.file, 'child.mwg')
  }
  assert.deepEqual(logs(run({}, { 'child.mwg': 'ROUTINE C ON ANY { INCLUDE "D" END(1) }' })), ['P', '1'])
})
test('Sauvegarde des Rulesets, renommage, suppression et contrôles à l’import', () => {
  const file = 'p.mwg'
  const project = {
    files,
    file,
    tabs: [file],
    lists: [],
    configs: [],
    ctx: defaults,
    settings: { size: 14, theme: 'Sombre', wrap: false },
    rulesets: [group],
  }
  assert.deepEqual(importProject(exportProject(project)), project)
  const empty = { ...project, rulesets: [{ ...group, members: [] }] }
  assert.deepEqual(importProject(exportProject(empty)), empty)
  const renamed = updateMembership([group], 'p.mwg', 'test.mwg')
  assert.deepEqual(renamed[0].members, ['test.mwg', 'b.mwg'])
  assert.deepEqual(updateMembership(renamed, 'b.mwg')[0].members, ['test.mwg'])
  for (const rulesets of [
    [group, group],
    ['bad'],
    [{ ...group, enabled: 'true' }],
    [{ ...group, events: ['Error'] }],
    [{ ...group, members: ['missing.mwg'] }],
    [{ ...group, members: [file, file] }],
  ]) {
    assert.throws(() => importProject(exportProject({ ...project, rulesets })), /Ruleset/)
  }
})
