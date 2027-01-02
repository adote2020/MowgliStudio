import test from 'node:test'
import assert from 'node:assert/strict'
import { EditorState } from '@codemirror/state'
import { CompletionContext, insertCompletionText } from '@codemirror/autocomplete'
import { analyze, analyzeProject, ROOT_POLICY } from '../src/language.js'
import { completeUserDefined } from '../src/userDefinedCompletion.js'
import { ruleEvents } from '../src/ruleSettings.js'

const active = 'lecture.mwg'
const sources = {
  'init.mwg': 'ROUTINE Init ON ANY {\r\n  MWG.SetUserDefinedVar("demo.doAllow", TRUE)\r\n}',
  'autre.mwg': 'MWG.SetUserDefinedVar("demo.allowBy", RoutineName())',
  'enfant.mwg': 'ROUTINE Enfant ON ANY { MWG.SetUserDefinedVar ("demo.doAllow", FALSE) }',
}
function suggest(source, files = sources, cache = new Map(), group) {
  const pos = source.indexOf('|')
  const doc = source.replace('|', '')
  const program = analyzeProject({ ...files, [active]: doc }, active, [], cache, undefined, group)
  const state = EditorState.create({ doc, selection: { anchor: pos } })
  const result = completeUserDefined(new CompletionContext(state, pos, true), doc.slice(0, pos), program)
  return {
    options: result?.options ?? [],
    apply(label) {
      const match = result.options.find((item) => item.label === label)
      return state.update(insertCompletionText(state, match.apply, result.from, result.to)).state.doc.toString()
    },
  }
}
const labels = (r) => r.options.map((o) => o.label).sort()

test('Les propriétés numériques sont suggérées au second argument avec configuration', () => {
  const files = { [ROOT_POLICY]: 'MWG.SetPropertyLongValue("demo.limit", 5)' }
  const result = suggest('MWG.GetPropertyValueWithConfig(MWG.InternalSetting, "demo.l|")', files)
  assert.deepEqual(labels(result), ['demo.limit'])
  assert.equal(result.apply('demo.limit'), 'MWG.GetPropertyValueWithConfig(MWG.InternalSetting, "demo.limit")')
  assert.deepEqual(labels(suggest('MWG.GetNumberProperty(|)', files)), ['demo.limit'])
})

test('Les clés initialisées dans Root Policy sont proposées dans la politique et dans les règles', () => {
  const files = { [ROOT_POLICY]: 'MWG.SetUserDefinedVar("flag", FALSE)\nIF TRUE THEN MWG.ConnectionVariablesAdd("mode", "")' }
  const root = analyzeProject(files, ROOT_POLICY)
  assert.equal(root.userDefinedRefs().get('flag')?.[0].file, ROOT_POLICY)
  assert.equal(root.connectionRefs().get('mode')?.[0].line, 2)
  assert.deepEqual(labels(suggest('MWG.UserDefinedVar(|)', files)), ['flag'])
  assert.deepEqual(labels(suggest('MWG.ConnectionVariablesGet(|)', files)), ['mode'])
})

test('Les clés de connexion sont proposées séparément des UDV dans Get, Have et Remove', () => {
  const files = {
    ...sources,
    'azure.mwg': 'MWG.ConnectionVariablesAdd("usergroups_" + "azure", MWG.UserGroups.ToString)',
    'autres.mwg': '// MWG.ConnectionVariablesAdd("faux","x")\nMWG.ConnectionVariablesAdd(MWG.Username(),"x")',
  }
  for (const fn of ['Get', 'Have', 'Remove']) {
    const result = suggest('MWG.ConnectionVariables' + fn + '("gr|")', files)
    assert.deepEqual(labels(result), ['usergroups_azure'])
    assert.equal(result.apply('usergroups_azure'), 'MWG.ConnectionVariables' + fn + '("usergroups_azure")')
    assert.match(result.options[0].detail, /STRING · azure.mwg · L. 1/)
  }
  assert.deepEqual(labels(suggest('MWG.UserDefinedVar(|)', files)), ['demo.allowBy', 'demo.doAllow'])
  assert.deepEqual(labels(suggest('MWG.ConnectionVariablesAdd("x", "|")', files)), [])
})

test('Les lecteurs de propriétés proposent les clés de propriété du projet uniquement', () => {
  const files = {
    ...sources,
    [ROOT_POLICY]: 'MWG.SetPropertyValue("demo.location", "local")',
    'test.mwg': 'MWG.SetPropertyValue("demo." + "count", 3) MWG.ConnectionVariablesAdd("other", "x")',
  }
  for (const fn of ['GetPropertyValue', 'GetStringProperty', 'GetNumberProperty', 'GetBooleanProperty']) {
    const result = suggest('MWG.' + fn + '(|)', files)
    assert.deepEqual(labels(result), ['demo.count', 'demo.location'])
    assert.equal(result.apply('demo.location'), 'MWG.' + fn + '("demo.location")')
  }
})

test('Les règles du projet contribuent aux suggestions même hors du Ruleset actif', () => {
  const group = { name: 'Test', events: ruleEvents, enabled: true, members: ['init.mwg', active] }
  const result = suggest('MWG.SetUserDefinedVar("locale", 1)\nDEBUG(MWG.UserDefinedVar(|))\nINCLUDE "Enfant"',
    sources, new Map(), group)
  assert.deepEqual(labels(result), ['demo.allowBy', 'demo.doAllow', 'locale'])
  const option = result.options.find((o) => o.label === 'demo.doAllow')
  assert.match(option.detail, /BOOLEAN · init.mwg · L. 2/)
  assert.match(option.info, /enfant.mwg · L. 1/)
  assert.match(result.options.find((o) => o.label === 'locale').detail, /NUMBER · lecture.mwg/)
})

test('Un nom complet remplace la saisie et ne laisse ni guillemet doublé ni suffixe', () => {
  for (const arg of ['|', '"|"', 'demo.d|', '"demo.d|"', '"DEMO.D|ancien"', '|"autre"', '"demo.d|']) {
    const result = suggest('DEBUG(MWG.UserDefinedVar(' + arg + '))')
    assert.equal(result.apply('demo.doAllow'), 'DEBUG(MWG.UserDefinedVar("demo.doAllow"))', arg)
  }
  assert.deepEqual(labels(suggest('DEBUG(MWG.UserDefinedVar (\n  "doA|"))')), ['demo.doAllow'])
})

test('Les suggestions se mettent à jour après renommage et suppression de règles', () => {
  const cache = new Map()
  const lookup = (files) => labels(suggest('DEBUG(MWG.UserDefinedVar("|"))', files, cache))
  assert.deepEqual(lookup(sources), ['demo.allowBy', 'demo.doAllow'])
  assert.deepEqual(lookup({ 'init.mwg': 'MWG.SetUserDefinedVar("apres", 0)' }), ['apres'])
  assert.deepEqual(lookup({}), [])
})

test('Les commentaires, chaînes, clés dynamiques et simples lectures ne déclarent aucun nom', () => {
  const code = [
    '// MWG.SetUserDefinedVar("commentaire", 0)',
    '# MWG.SetUserDefinedVar("autre", 0)',
    'DEBUG("MWG.SetUserDefinedVar(\\"faux\\", 0)")',
    'MWG.SetUserDefinedVar("nom." + MWG.HostName(), 1)',
    'MWG.SetUserDefinedVar("nom." + "fixe", 1)',
    'MWG.SetUserDefinedVar("Nom.fixe", 2)',
    'DEBUG(MWG.UserDefinedVar("inconnue"))',
  ].join('\n')
  assert.deepEqual(labels(suggest('DEBUG(MWG.UserDefinedVar(|))', { 'autre.mwg': code })), ['Nom.fixe', 'nom.fixe'])
})

test('Aucune proposition UDV hors du premier argument du lecteur', () => {
  for (const text of ['// MWG.UserDefinedVar(|)', '# MWG.UserDefinedVar("|")',
    'DEBUG("MWG.UserDefinedVar(|")', 'MWG.SetUserDefinedVar("|", TRUE)',
    'MWG.UserDefinedVar("x", "|")', 'MWG.UserDefinedVar(MWG.HostName(|))', 'MWG.Username(|)'])
    assert.deepEqual(labels(suggest(text)), [], text)
})

test('Les espaces, accents, guillemets et antislashs sont conservés', () => {
  const name = 'Équipe "Web"\\Test'
  const result = suggest('DEBUG(MWG.UserDefinedVar("équi|"))', {
    'équipe.mwg': 'MWG.SetUserDefinedVar(' + JSON.stringify(name) + ', TRUE)',
  })
  assert.deepEqual(labels(result), [name])
  const p = analyze(result.apply(name))
  assert.deepEqual(p.issues, [])
  assert.equal(p.calls[0].args[0].value, name)
})

test('Les caractères échappés en hexadécimal restent valides après insertion', () => {
  const result = suggest('DEBUG(MWG.UserDefinedVar(|))', { 'a.mwg': 'MWG.SetUserDefinedVar("a\\x01b", TRUE)' })
  const p = analyze(result.apply('a\x01b'))
  assert.deepEqual(p.issues, [])
  assert.equal(p.calls[0].args[0].value, 'a\x01b')
})
