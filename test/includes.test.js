import test from 'node:test'
import assert from 'node:assert/strict'
import { analyze, analyzeProject, ROOT_POLICY } from '../src/language.js'
import { singleCycle as defaults } from '../src/samples.js'
import { simulate } from '../src/runtime.js'
import { exportProject, importProject } from '../src/project.js'

const parent = 'Redirections.mwg'
const files = {
  [ROOT_POLICY]: 'NUMBER compteur = 0',
  [parent]: 'ROUTINE Redirections ON ANY {\n  INCLUDE "AI"\n  INCLUDE "Translator"\n  DEBUG("parent")\n}',
  'Translator.mwg': 'ROUTINE Translator ON ANY { DEBUG(compteur) }',
  'AI.mwg': 'ROUTINE AI ON ANY { compteur=compteur+1 INCLUDE "Audit" DEBUG("AI") }',
  'audit.mwg': 'ROUTINE Audit ON (Web.Request) { DEBUG("audit") }',
}
function run(changes = {}, trigger = 'Web.Request') {
  const p = analyzeProject({ ...files, ...changes }, parent)
  assert.deepEqual(p.issues, [])
  return simulate(p, { ...defaults, trigger })
}
const debug = (r) => r.logs.filter((l) => l.type === 'debug').map((l) => l.message.slice('DEBUG · '.length))
function shape(rows) {
  return rows.map((r) => [r.file, shape(r.children)])
}

test('INCLUDE différé en profondeur, ordre du parent, globales et débogage inter-fichiers', () => {
  const result = run()
  assert.deepEqual(debug(result), ['parent', 'AI', 'audit', '1'])
  const log = result.logs.find((l) => l.message === 'INCLUDE "AI"')
  assert.equal(log.file, parent)
  assert.equal(log.line, 2)
  assert.ok(result.history.some((s) => s.file === 'audit.mwg' && s.routine === 'Redirections → AI → Audit'))
  assert.deepEqual(debug(run({}, 'Web.Response')), ['parent', 'AI', '1'])
})
test('END du parent, décisions terminales et erreur empêchent les enfants déjà programmés', () => {
  for (const stop of [
    'END (1)',
    'EXIT',
    'MWG.Exit()',
    'MWG.Block("stop")',
    'MWG.Allow("ok")',
    'NUMBER e=1/0',
  ]) {
    const r = run({
      [parent]:
        'ROUTINE Redirections ON ANY { INCLUDE "AI" IF TRUE THEN { ' + stop + ' } INCLUDE "Translator" }',
    })
    assert.deepEqual(debug(r), [], stop)
    assert.equal(r.file, parent)
  }
})
test('END enfant rend la main au parent, END (2) ou blocage empêche le frère', () => {
  const child = (stop) => run({ 'AI.mwg': 'ROUTINE AI ON ANY { INCLUDE "Audit" ' + stop + ' }' })
  assert.deepEqual(debug(child('END')), ['parent', '0'])
  assert.ok(child('END').logs.some((l) => l.message === 'END (1) · fin de AI' && l.file === 'AI.mwg'))
  assert.deepEqual(debug(child('END (2)')), ['parent'])
  const r = child('MWG.Block("stop")')
  assert.equal(r.decision, 'blocked')
  assert.equal(r.file, 'AI.mwg')
  assert.deepEqual(debug(r), ['parent'])
})
test('IF ne retient que la branche suivie et CALL reste immédiat', () => {
  const r = run({
    [parent]:
      'ROUTINE P ON ANY { IF FALSE THEN { INCLUDE "AI" } ELSE { INCLUDE "Translator" } CALL "Audit" DEBUG("fin") }',
  })
  assert.deepEqual(debug(r), ['audit', 'fin', '0'])
})
test('Fichier unique, aucun enfant exécuté automatiquement deux fois ni après END', () => {
  for (const stop of ['', 'END']) {
    const p = analyze(
      'ROUTINE AI ON ANY { DEBUG("AI") } ROUTINE P ON ANY { INCLUDE "AI" DEBUG("P") ' + stop + ' }',
    )
    assert.deepEqual(p.issues, [])
    assert.deepEqual(debug(simulate(p, defaults)), stop ? ['P'] : ['P', 'AI'])
  }
})
test('Règles sans enveloppe et nom affiché accentué', () => {
  const r = run({
    [parent]: 'INCLUDE "règle_enfant" INCLUDE "nom affiché" DEBUG("fin")',
    'règle_enfant.mwg': 'DEBUG("fragment")',
    'other.mwg': 'ROUTINE Other ON ANY [displayName="nom affiché"] { DEBUG("autre") }',
  })
  assert.deepEqual(debug(r), ['fin', 'fragment', 'autre'])
})
test('Cycles, homonymes, enfant manquant et nom invalide', () => {
  const cycle = analyzeProject(
    { ...files, 'audit.mwg': 'ROUTINE Audit ON ANY { INCLUDE "Redirections" }' },
    parent,
  )
  assert.equal(cycle.valid, false)
  assert.match(cycle.issues[0].message, /circulaire/)
  assert.equal(cycle.issues[0].file, 'audit.mwg')
  assert.ok(cycle.includes.roots.length)
  const ambiguous = analyzeProject({ ...files, 'copy.mwg': files['AI.mwg'] }, parent)
  assert.match(ambiguous.issues[0].message, /ambiguë/)
  const missing = analyze('INCLUDE "NonDefini"')
  assert.equal(missing.issues[0].severity, 'warning')
  assert.match(simulate(missing, defaults).reason, /introuvable/)
  for (const src of ['INCLUDE 5', 'INCLUDE ""', 'INCLUDE AI', 'INCLUDE "AI'])
    assert.equal(analyze(src).valid, false)
})
test('Hiérarchie identique depuis Root Policy, enfant, import et édition du parent', () => {
  const tree = [
    [
      parent,
      [
        ['AI.mwg', [['audit.mwg', []]]],
        ['Translator.mwg', []],
      ],
    ],
  ]
  const data = importProject(
    exportProject({
      files,
      file: parent,
      tabs: [parent],
      ctx: defaults,
      configs: [],
      lists: [],
      settings: { size: 14, theme: 'Clair', wrap: false },
    }),
  )
  const cache = new Map()
  const check = (file) => analyzeProject(data.files, file, data.lists, cache, data.configs)
  for (const name of Object.keys(files)) assert.deepEqual(shape(check(name).includes.roots), tree)
  data.files[parent] = 'ROUTINE Redirections ON ANY { // INCLUDE "AI"\n INCLUDE "Translator" }'
  assert.deepEqual(shape(check(parent).includes.roots), [
    [parent, [['Translator.mwg', []]]],
    ['AI.mwg', [['audit.mwg', []]]],
  ])
})
