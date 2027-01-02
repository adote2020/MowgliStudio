import test from 'node:test'
import assert from 'node:assert/strict'
import { analyze, analyzeProject } from '../src/language.js'
import { simulate } from '../src/runtime.js'
import { singleCycle as defaults, examples } from '../src/samples.js'
import { makeList } from '../src/lists.js'

const main = 'test.mwg'
const download = 'telechargements.mwg'
const lists = [makeList({ name: 'Domaine Blacklist', kind: 'STRING', content: 'interdit.fr' }, [])]
const source = [
  'STRING text = "Cette URL est valide !"',
  'MWG.URL currentURL = MWG.Url()',
  'VECTOR<STRING> maListe = list_DomaineBlacklist',
  '',
  'CALL "Telechargements"',
  '',
  'IF ContainsCaseInsensitive(maListe, MWG.Host(currentURL)) THEN {',
  '   MWG.Block("Site interdit !")',
  '} ELSE {',
  '   MWG.Allow("Site autorisé !")',
  '}',
].join('\n')
function run(files, ctx = {}) {
  const p = analyzeProject(files, main, lists)
  assert.deepEqual(p.issues, [])
  return simulate(p, { ...defaults, ...ctx })
}
test('RoutineName suit les CALL, les retours et les INCLUDE en conservant le nom déclaré', () => {
  const result = run({
    [main]: 'ROUTINE Parent ON ANY [displayName="Règle principale"] { ' +
      'STRING nom = RoutineName() DEBUG(nom) CALL "Verif" DEBUG(RoutineName()) INCLUDE "Enfant" }',
    'autre.mwg': 'ROUTINE Verif ON () { MWG.SetUserDefinedVar("demo.allowBy", RoutineName()) DEBUG(RoutineName()) END }',
    'enfant.mwg': 'ROUTINE Enfant ON ANY { DEBUG(RoutineName()) DEBUG(MWG.UserDefinedVar("demo.allowBy")) }',
  })
  assert.equal(result.decision, 'neutral', result.reason)
  assert.deepEqual(result.logs.filter((log) => log.type === 'debug').map((log) => log.message), [
    'DEBUG · Parent', 'DEBUG · Verif', 'DEBUG · Parent', 'DEBUG · Enfant', 'DEBUG · Verif',
  ])
  assert.equal(result.vars.find((v) => v.name === 'nom').type, 'STRING')
})

test('RoutineName utilise le nom de règle sans en-tête et une chaîne vide sans fichier', () => {
  const result = run({ [main]: 'MWG.Allow(RoutineName())' })
  assert.equal(result.reason, 'test')
  assert.equal(simulate(analyze('STRING nom = RoutineName()'), defaults).vars[0].value, '')
  assert.equal(analyze('STRING nom = RoutineName("param")').valid, false)
  assert.equal(analyze('BOOLEAN nom = RoutineName()').valid, false)
})

test('CALL exécute Telechargements hors de son déclencheur et reprend au bon fichier', () => {
  const files = { ...examples, [main]: source }
  const r = run(files, { url: 'https://public.fr/document.pdf' })
  assert.equal(r.decision, 'allowed')
  assert.equal(r.reason, 'Site autorisé !')
  assert.equal(r.file, main)
  assert.equal(r.line, 10)
  assert.deepEqual(
    r.history.filter((s) => s.condition).map((s) => [s.file, s.line, s.ok]),
    [
      [download, 5, false],
      [main, 7, false],
    ],
  )
  assert.deepEqual(
    r.history.find((s) => s.title === 'Retour de Telechargements').vars.map((v) => v.name),
    ['text', 'currentURL', 'maListe'],
  )
  const forbidden = run(files, { url: 'https://interdit.fr/document.pdf' })
  assert.equal(forbidden.reason, 'Site interdit !')
  assert.equal(forbidden.file, main)
  const exe = run(files, { url: 'https://interdit.fr/app.EXE' })
  assert.equal(exe.decision, 'blocked')
  assert.equal(exe.reason, 'Extension interdite')
  assert.equal(exe.file, download)
  assert.equal(exe.line, 6)
  assert.equal(exe.history.at(-1).routine, 'Telechargements')
  assert.equal(
    exe.history.some((s) => s.title.startsWith('Retour')),
    false,
  )
})

test('Un nom dynamique exécute seulement la routine ciblée et partage les en-têtes', () => {
  const files = {
    [main]:
      'STRING nom = "Entetes" STRING proxy = "local" CALL(nom) DEBUG(proxy) MWG.Allow(MWG.Request.Headers.Get("X-Proxy"))',
    'autre.mwg':
      'MWG.Block("hors routine")\n' +
      examples['en-tetes.mwg'] +
      '\nROUTINE Autre ON ANY { MWG.Block("hors cible") }',
    'brouillon.mwg': 'IF',
  }
  const r = run(files)
  assert.equal(r.reason, 'Mowgli')
  assert.equal(r.logs.find((l) => l.type === 'debug').message, 'DEBUG · local')
})
test('END revient au parent, EXIT et les décisions terminales traversent les appels imbriqués', () => {
  for (const [stop, decision, reason] of [
    ['END', 'allowed', 'repris'],
    ['MWG.Exit("arrêt")', 'neutral', 'arrêt'],
    ['MWG.Exit()', 'neutral', 'Déclencheur interrompu par MWG.Exit'],
    ['EXIT', 'neutral', 'Déclencheur interrompu par EXIT'],
    ['MWG.Block("stop")', 'blocked', 'stop'],
    ['MWG.Allow("ok")', 'allowed', 'ok'],
    ['NUMBER n=1/0', 'unknown', 'Division par zéro.'],
  ]) {
    const r = run({
      [main]: 'ROUTINE A ON ANY { CALL "B" MWG.Allow("repris") }',
      'b.mwg': 'ROUTINE B ON () { CALL "C" }',
      'c.mwg': 'ROUTINE C ON () {\nDEBUG("avant")\n' + stop + '\nMWG.Block("jamais")\n}',
    })
    assert.equal(r.decision, decision, stop)
    assert.equal(r.reason, reason)
    assert.equal(r.logs.find((l) => l.type === 'debug').file, 'c.mwg')
    if (stop !== 'END') {
      assert.equal(r.file, 'c.mwg')
      assert.equal(r.history.at(-1).routine, 'A → B → C')
      assert.equal(r.line, 3)
    }
  }
})
test('Résolution actualisée après création, modification et suppression, sans choix arbitraire', () => {
  const files = { [main]: 'CALL "A"' }
  const cache = new Map()
  const check = () => analyzeProject(files, main, lists, cache)
  assert.equal(check().issues[0].severity, 'warning')
  assert.match(simulate(check(), defaults).reason, /introuvable/)
  files['b.mwg'] = 'ROUTINE A ON () { END }'
  assert.deepEqual(check().issues, [])
  assert.deepEqual(check().routineRefs, [{ name: 'A', file: 'b.mwg', line: 1 }])
  files['c.mwg'] = files['b.mwg']
  assert.equal(check().valid, false)
  assert.match(check().issues[0].message, /b\.mwg.*c\.mwg/)
  delete files['c.mwg']
  files['b.mwg'] = 'ROUTINE A ON () {\n MWG.Block(1) }'
  assert.equal(check().valid, false)
  assert.match(check().issues[0].message, /b\.mwg · ligne 2/)
  delete files['b.mwg']
  assert.equal(check().issues[0].severity, 'warning')
})
test('Deux routines du même fichier partagent le contexte déclaré, pas leurs variables locales', () => {
  const r = run({
    [main]: [
      'STRING global = "abc"',
      'ROUTINE Enfant ON () { STRING x = "enfant" global = "def" DEBUG(x) }',
      'ROUTINE Parent ON ANY { STRING x = "parent" CALL "Enfant" MWG.Allow(x + global) }',
    ].join('\n'),
  })
  assert.equal(r.reason, 'parentdef')
  assert.equal(r.logs.find((l) => l.type === 'debug').message, 'DEBUG · enfant')
})

test('Un appel manquant dans un fichier Windows indique la bonne position', () => {
  const p = analyzeProject({ [main]: '// test\r\n  CALL "Absente"' }, main)
  assert.equal(p.issues[0].from, 10)
  assert.equal(p.issues[0].line, 2)
  assert.equal(p.issues[0].column, 3)
})

test('Les appels récursifs sont bornés et le fichier local est prioritaire', () => {
  const r = run({ [main]: 'ROUTINE A ON ANY { CALL "B" }', 'b.mwg': 'ROUTINE B ON () { CALL "A" }' })
  assert.equal(r.decision, 'unknown')
  assert.match(r.reason, /appels imbriqués/)
  assert.equal(
    run({ [main]: 'ROUTINE A ON () { MWG.Allow("locale") } CALL "A"', 'b.mwg': 'ROUTINE A ON () { EXIT }' })
      .reason,
    'locale',
  )
  assert.equal(analyze('CALL 42').valid, false)
})
