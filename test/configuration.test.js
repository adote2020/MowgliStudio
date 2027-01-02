import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { analyze, analyzeProject, ROOT_POLICY } from '../src/language.js'
import { defaults } from '../src/samples.js'
import { simulate } from '../src/runtime.js'
import { makeList } from '../src/lists.js'
import { configUses, makeConfig, settingTypes, defaultConfigs, internal } from '../src/configuration.js'
import { types } from '../src/catalog.js'

const rule = readFileSync(new URL('../exemples/categories-configuration.mwg', import.meta.url), 'utf8')
const lists = [
  makeList({ name: 'Category Whitelist', kind: 'Category', content: 'General News\nSports' }, []),
]
const ctx = { ...defaults, urlCategory: 'General News' }
function run(src, fixtures = {}, configs = defaultConfigs) {
  const p = analyze(src, lists, [], configs)
  assert.deepEqual(p.issues, [], src)
  return simulate(p, { ...ctx, fixtures: JSON.stringify(fixtures) })
}
test('Modèles de configuration · types, déclarations, noms et exemples Skyhigh', () => {
  assert.equal(new Set(defaultConfigs.map((c) => c.id)).size, defaultConfigs.length)
  assert.equal(defaultConfigs.length, 48)
  assert.equal(settingTypes.length, 37)
  for (const type of types)
    if (type.endsWith('Setting'))
      assert.ok(
        defaultConfigs.some((c) => c.type === type),
        type,
      )
  for (const c of defaultConfigs) {
    assert.ok(types.has(c.type))
    assert.deepEqual(makeConfig(c, defaultConfigs, c.id), c)
    const p = analyze(c.type + ' a = ' + c.id + ' ' + c.type + ' b = ' + c.id + '()')
    assert.deepEqual(p.issues, [], c.id)
    if (c.resource) assert.deepEqual(analyze(c.type + ' x=["' + c.resource + '"]').issues, [])
    for (const use of configUses(c)) {
      const args = use.args
        .slice(1)
        .map((type, i) => type + ' arg' + (i + 2))
        .join('\n')
      const code = args + '\n' + (use.result === 'VOID' ? '' : use.result + ' result = ') + use.code
      assert.deepEqual(analyze(code).issues, [], code)
    }
  }
})
test('ApplicationType · valeur texte, alias indépendant et CloudServiceID avec ou sans parenthèses', () => {
  const type = 'MWG.ApplicationType'
  assert.ok(settingTypes.includes(type))
  const app = makeConfig({ id: 'DemoApp', type, description: '', value: 'App A' }, [])
  const cloud = makeConfig({ id: 'CloudServiceID', type, description: '', value: '00123' }, [app])
  assert.ok(configUses(cloud).some((s) => s.code === 'ToString(MWG.CloudServiceID)'))
  const code = `
    MWG.ApplicationType service = MWG.CloudServiceID()
    MWG.ApplicationType app = ["DemoApp"]
    IF EqualsCaseInsensitive(ToString(MWG.CloudServiceID), "00123") AND
       ToString(service) == "00123" AND ToString(app) == "App A" AND
       MWG.DemoApp.ToString == "App A" THEN MWG.Allow("ok")
  `
  assert.equal(run(code, {}, [app, cloud]).decision, 'allowed')
  const edited = makeConfig({ ...cloud, value: '123' }, [app, cloud], cloud.id)
  assert.equal(run(code, {}, [app, edited]).decision, 'neutral')
  assert.equal(analyze('STRING x = MWG.DemoApp', [], [], [app]).valid, false)
})
test('ApplicationType · valeurs invalides, noms réservés et doublons', () => {
  const draft = { id: 'MWG.CloudServiceID', type: 'MWG.ApplicationType', description: '', value: '0' }
  for (const value of [undefined, null, 123, false, '', '  '])
    assert.throws(() => makeConfig({ ...draft, value }, []), /STRING/)
  assert.throws(() => makeConfig({ ...draft, type: internal }, []))
  assert.throws(() => makeConfig({ ...draft, id: 'MWG.Username' }, []))
  assert.throws(() => makeConfig(draft, [draft]))
})
test('UrlCategories et Overlaps · exemple complet, catégorie présente, absente, multiple et non renseignée', () => {
  for (const id of [internal, 'MWG.DefaultCategorization', 'MWG.UrlCategorizationSetting()']) {
    const p = analyze(rule.replace(internal, id), lists)
    assert.deepEqual(p.issues, [])
    assert.equal(simulate(p, ctx).decision, 'allowed')
    assert.equal(simulate(p, { ...ctx, urlCategory: 'Games' }).decision, 'neutral')
    assert.equal(simulate(p, defaults).decision, 'unknown')
  }
  assert.equal(run(rule, { 'MWG.UrlCategories': { [internal]: ['Games', 'Sports'] } }).decision, 'allowed')
  assert.equal(
    run(
      'MWG.UrlCategorizationSetting s = ["DefaultCategorization"] VECTOR<MWG.UrlCategory> cats=MWG.UrlCategories(s,MWG.Url.ToString) IF Overlaps(cats,list_CategoryWhitelist) THEN MWG.Allow("ok")',
    ).decision,
    'allowed',
  )
})
test('Un objet personnalisé est transmis de Root Policy à CALL. Les modifications invalident le cache.', () => {
  const files = {
    [ROOT_POLICY]: 'MWG.InternalSetting cfg = MWG.Mon_GT_I',
    main: 'CALL "C"',
    c: 'ROUTINE C ON () { VECTOR<MWG.UrlCategory> cats=MWG.UrlCategories(cfg) IF Overlaps(cats, list_CategoryWhitelist) THEN MWG.Allow("ok") }',
  }
  const cache = new Map()
  const check = (configs) => analyzeProject(files, 'main', lists, cache, configs)
  const item = makeConfig({ id: 'Mon GT I', type: internal, description: 'Moteur de test' }, defaultConfigs)
  assert.equal(check(defaultConfigs).valid, false)
  const p = check([...defaultConfigs, item])
  assert.deepEqual(p.issues, [])
  assert.equal(simulate(p, ctx).decision, 'allowed')
  assert.equal(check([...defaultConfigs, { ...item, type: 'MWG.AntimalwareSetting' }]).valid, false)
  assert.equal(check(defaultConfigs).valid, false)
})
test('Les objets inconnus, les collisions et les types incompatibles restent signalés', () => {
  for (const id of ['Url', 'MWG.Host', 'MWG.InternalSetting', '2xyz', 'a.x', ''])
    assert.throws(() => makeConfig({ id, type: internal, description: '' }, defaultConfigs))
  for (const src of [
    'MWG.UrlCategories(MWG.Absent)',
    'MWG.UrlCategories(MWG.AntimalwareSetting)',
    'MWG.UrlCategories(MWG.InternalSetting(1))',
    'MWG.UrlCategories(MWG.DLPDictionarySetting)',
  ])
    assert.equal(analyze('VECTOR<MWG.UrlCategory> cats=' + src).valid, false)
  assert.equal(analyze(rule.replace(internal, 'MWG.InteralSetting'), lists).issues[0].replacement, internal)
})
test('Pas de résultat antivirus ou DLP implicite, réponses de test distinctes par objet', () => {
  const src =
    'IF MWG.BodyInfected(MWG.AntimalwareSetting) THEN MWG.Block("AV") IF MWG.DLPDictionaryMatches(MWG.SensitiveDataDictionary) THEN MWG.Block("DLP")'
  assert.equal(run(src).decision, 'unknown')
  const answers = {
    'MWG.BodyInfected': { 'MWG.AntimalwareSetting': false },
    'MWG.DLPDictionaryMatches': { 'MWG.SensitiveDataDictionary': true },
  }
  assert.equal(run(src, answers).reason, 'DLP')
  answers['MWG.BodyInfected']['MWG.AntimalwareSetting'] = true
  assert.equal(run(src, answers).reason, 'AV')
  assert.equal(run(src, { 'MWG.BodyInfected': { 'MWG.AntimalwareSetting': 'false' } }).decision, 'unknown')
})
test('Activation simulée, dernière configuration, conversion et blocage', () => {
  const r = run(
    'MWG.EnableContentInspection(MWG.EnableContentInspectionSetting) MWG.InternalSetting last=MWG.LAST_USED_config MWG.InternalSetting av=MWG.ToMWGSetting(MWG.AntimalwareSetting) MWG.Block(MWG.BlockSetting,"test","policy")',
  )
  assert.equal(r.decision, 'blocked')
  assert.equal(r.vars[0].value, 'MWG.EnableContentInspectionSetting')
  assert.equal(r.vars[1].value, 'MWG.AntimalwareSetting')
  assert.equal(r.reason, 'test')
})
