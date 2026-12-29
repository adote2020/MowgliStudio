import test, { afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { currentLanguage, languages, readLanguage, setLanguage, tr } from '../src/i18n.js'
import { analyze, analyzeProject, ROOT_POLICY } from '../src/language.js'
import { configDescription, defaultConfigs } from '../src/configuration.js'
import { defaults, generate, template } from '../src/samples.js'
import { exportProject, importProject } from '../src/project.js'
import { simulate } from '../src/runtime.js'
import { makeList } from '../src/lists.js'
import { exportCsv } from '../src/listCsv.js'

const storage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
afterEach(() => {
  delete globalThis.localStorage
  setLanguage('fr')
  if (storage) Object.defineProperty(globalThis, 'localStorage', storage)
})

test('La préférence est locale, limitée à deux langues et facultative', () => {
  const values = new Map()
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: (key) => values.get(key), setItem: (key, value) => values.set(key, value) },
  })
  assert.equal(readLanguage(), 'fr')
  assert.deepEqual(languages, { fr: 'Français', en: 'English' })
  assert.equal(setLanguage('en'), true)
  assert.equal(readLanguage(), 'en')
  assert.equal(tr('Paramètres'), 'Settings')
  assert.equal(tr('MWG.Url'), 'MWG.Url')
  assert.equal(tr('constructor'), 'constructor')
  setLanguage('xx')
  assert.equal(readLanguage(), 'fr')
  assert.equal(values.size, 1)
  Object.defineProperty(globalThis, 'localStorage', { get() { throw Error('disabled') } })
  assert.equal(readLanguage(), 'fr')
  assert.equal(setLanguage('en'), false)
  assert.equal(tr('Listes SSE'), 'SSE lists')
})

test('Les diagnostics changent de langue même quand le code et son cache sont conservés', () => {
  const file = 'Test.mwg'
  const files = { [ROOT_POLICY]: '', [file]: 'DEBUG(inconnue)' }
  const cache = new Map(), lists = []
  const issue = () => analyzeProject(files, file, lists, cache).issues[0]
  const before = issue()
  assert.match(before.message, /Identifiant inconnu/)
  setLanguage('en')
  assert.match(issue().message, /Unknown identifier.*inconnue/)
  assert.equal(issue().from, before.from)
  setLanguage('fr')
  assert.equal(issue().message, before.message)
})

test('La langue des traces change sans traduire les valeurs du code ni les motifs de décision', () => {
  const code = 'IF FALSE THEN MWG.Allow("Bloqué") ELSE { DEBUG("Paramètres") MWG.Block("Autorisé") }'
  for (const locale of ['en', 'fr']) {
    setLanguage(locale)
    const result = simulate(analyze(code), defaults)
    assert.equal(result.decision, 'blocked', result.reason)
    assert.equal(result.reason, 'Autorisé')
    assert.ok(result.logs.some((l) => l.message === 'DEBUG · Paramètres'))
    assert.ok(result.history.some((s) => s.title === (locale === 'en' ? 'Condition false' : 'Condition fausse')))
  }
})

test('L’import et l’export ne changent ni la langue, ni le projet, ni les CSV', () => {
  const file = 'Fichier.mwg'
  const list = makeList({ name: 'Fichier', kind: 'STRING', content: 'Paramètres\nAffichage' }, [])
  const csv = exportCsv(list)
  const code = generate(template)
  const project = {
    file, files: { [ROOT_POLICY]: '', [file]: code }, tabs: [file],
    settings: { theme: 'Clair', size: 14, wrap: false }, lists: [list], configs: [], ctx: defaults,
  }
  const original = exportProject(project)
  setLanguage('en')
  const restored = importProject(original)
  assert.equal(currentLanguage(), 'en')
  assert.equal(generate(template), code)
  assert.equal(exportProject(project), original)
  assert.equal(restored.files[file], code)
  assert.equal(restored.settings.theme, 'Clair')
  assert.equal(exportCsv(restored.lists[0]), csv)
  assert.throws(() => makeList({ name: '', kind: 'STRING' }, []), /Enter a list name/)
  assert.equal(configDescription(defaultConfigs[0]), 'Generic internal setting')
  assert.equal(configDescription({ ...defaultConfigs[0], description: 'Langue' }), 'Langue')
})
