import test from 'node:test'
import assert from 'node:assert/strict'
import { azureType, exampleDirectory, formatDirectory, parseDirectory } from '../src/azureDirectory.js'
import { defaultConfigs, makeConfig, configUses } from '../src/configuration.js'
import { analyze, analyzeProject, ROOT_POLICY } from '../src/language.js'
import { createSimulation, simulate } from '../src/runtime.js'
import { defaults } from '../src/samples.js'
import { exportProject, importProject } from '../src/project.js'

const azure = defaultConfigs.find((item) => item.id === azureType)
const source = 'VECTOR<STRING> vect = MWG.GetUserAzureGroups(MWG.AzureDirLookupSetting, "thierry")'
function run(code, configs = defaultConfigs, ctx = defaults) {
  const p = analyze(code, [], [], configs)
  assert.deepEqual(p.issues, [])
  const result = simulate(p, ctx)
  assert.notEqual(result.decision, 'unknown', result.reason)
  return result
}
const groups = (result, name = 'vect') => JSON.parse(result.vars.find((v) => v.name === name).value)

test('Azure AD · appel du catalogue, vecteur typé, DEBUG et utilisation dans une condition', () => {
  assert.equal(configUses(azure)[0].code, source.split(' = ')[1])
  const result = run(source + '\nDEBUG(vect)\nIF Contains(vect,"IT") THEN MWG.Allow("OK")')
  assert.equal(result.decision, 'allowed')
  assert.equal(result.vars[0].type, 'VECTOR<STRING>')
  assert.deepEqual(groups(result), ['Employés', 'IT', 'Accès VPN'])
  assert.ok(result.logs.some((l) => l.type === 'debug' && l.message.includes('Accès VPN')))
  assert.equal(analyze(source.replace('"thierry"', '12')).valid, false)
  assert.equal(analyze(source.replace(azureType, 'MWG.BlockSetting')).valid, false)
})

test('Un utilisateur absent génère un avertissement, un compte sans groupe reste valide', () => {
  for (const user of ['inconnu', 'constructor', '__proto__', 'invité']) {
    const result = run(source.replace('thierry', user))
    assert.deepEqual(groups(result), [])
    assert.equal(result.logs.some((l) => l.type === 'warn'), user !== 'invité')
  }
  assert.deepEqual(groups(run(source, [{ ...azure, azureGroups: {} }])), [])
})

test('Annuaires indépendants, utilisateur calculé, comparaison sans casse et groupes courants inchangés', () => {
  const ctx = { ...defaults, user: 'sarah' }
  const other = makeConfig({ ...azure, id: 'Filiale', azureGroups: { Thierry: ['Audit'] } }, defaultConfigs)
  const result = run(source + '\nSTRING nom=" THIERRY "\n' +
    'MWG.AzureDirLookupSetting autre=MWG.Filiale\n' +
    'VECTOR<STRING> distant=MWG.GetUserAzureGroups(autre,nom)\n' +
    'VECTOR<STRING> local=MWG.UserGroups()\n' +
    'VECTOR<STRING> client=MWG.GetUserAzureGroups(MWG.AzureDirLookupSetting,MWG.Username())',
    [...defaultConfigs, other], ctx)
  assert.deepEqual(groups(result), exampleDirectory.thierry)
  assert.deepEqual(groups(result, 'distant'), ['Audit'])
  assert.deepEqual(groups(result, 'local'), ['Employés', 'IT'])
  assert.deepEqual(groups(result, 'client'), exampleDirectory[ctx.user])
})

test('Validation du JSON et des doublons, conservation des groupes avec accents et antislashs', () => {
  const data = { 'domaine\\léa': ['Équipe A', 'AD\\VPN', 'Groupe "IT": Paris'], test: [] }
  assert.deepEqual(parseDirectory(formatDirectory(data)), data)
  assert.deepEqual(parseDirectory('{}'), {})
  for (const text of ['{', '[]', 'null', 'true', '{" ":[]}', '{"a":1}', '{"a":"IT"}',
    '{"a":[false]}', '{"a":[" "]}', '{"A":[],"a":[]}', '{"a":[],"a":["IT"]}', '{"a":[],"\\u0061":[]}'])
    assert.throws(() => parseDirectory(text), text)
})

test('Projet restauré, annuaire personnalisé dans Root Policy et CALL, inspection lors de la pause', () => {
  const file = 'main.mwg'
  const project = {
    file, tabs: [file], lists: [], ctx: defaults,
    settings: { size: 14, theme: 'Sombre', wrap: false },
    files: {
      [ROOT_POLICY]: 'MWG.AzureDirLookupSetting annuaire = MWG.AzureDirLookupSetting',
      [file]: 'CALL "Verif"',
      'verif.mwg': 'ROUTINE Verif ON () {\n' + source.replace(azureType, 'annuaire') + '\nDEBUG(vect)\n}',
    },
    configs: [makeConfig({ ...azure, azureGroups: { thierry: ['Projet test'] } }, [])],
  }
  const saved = exportProject(project)
  const restored = importProject(saved)
  assert.deepEqual(restored.configs, project.configs)
  const p = analyzeProject(restored.files, file, [], new Map(), restored.configs)
  assert.deepEqual(p.issues, [])
  const pause = createSimulation(p, defaults).resume(new Map([['verif.mwg', new Set([3])]]))
  assert.equal(pause.decision, 'paused')
  assert.deepEqual(groups(pause.history.at(-1)), ['Projet test'])
  const data = JSON.parse(saved)
  data.configurations[0].azureGroups = { thierry: [1] }
  assert.throws(() => importProject(JSON.stringify(data)))
  delete data.configurations[0].azureGroups
  assert.deepEqual(importProject(JSON.stringify(data)).configs[0].azureGroups, exampleDirectory)
  assert.deepEqual(groups(run(source, data.configurations)), exampleDirectory.thierry)
})
