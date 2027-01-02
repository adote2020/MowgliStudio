import test from 'node:test'
import assert from 'node:assert/strict'
import { exportProject, importProject, installProject } from '../src/project.js'
import { defaults, examples } from '../src/samples.js'
import { defaultConfigs, makeConfig } from '../src/configuration.js'
import { listTypes, makeList } from '../src/lists.js'
import { analyzeProject, ROOT_POLICY } from '../src/language.js'
import { simulate } from '../src/runtime.js'
import { responseExamples, withExample } from '../src/internet.js'
import { exampleTransfers, transferType } from '../src/fileTransfers.js'
import { uceDefaults } from '../src/privateApps.js'
import { serviceDefaults } from '../src/uceServices.js'

test('Les réglages UCE de sortie et de coaching survivent à un aller-retour du projet', () => {
  const project = workspace()
  project.ctx.uce = { ...uceDefaults, selected:'app-103', services:{
    ...serviceDefaults, seats:45, country:'CA', sessions:[{id:'training',ttl:15}], responseDelay:20,
    connections:{ demo:{ id:12 } }, egress:[{id:'Test', ip:'2001:db8::8',available:true}],
  } }
  const saved = exportProject(project)
  assert.deepEqual(importProject(saved).ctx.uce, project.ctx.uce)
  const bad = JSON.parse(saved)
  bad.simulation.uce.services.egress[0].ip = 'not-an-ip'
  assert.throws(() => importProject(JSON.stringify(bad)), /IPv4/)
  assert.throws(() => exportProject({ ...project, ctx:bad.simulation }), /IPv4/)
})

test('Le projet conserve les applications privées, les profils et le choix manuel UCE', () => {
  const project = workspace()
  const app = { ...uceDefaults.apps[0], id:'custom', name:'Tempo', domain:'tempo.example.org' }
  const uce = { apps:[app], selected:app.id, profiles:['Managed'], tagId:42 }
  project.ctx.uce = uce
  const text = exportProject(project)
  assert.deepEqual(importProject(text).ctx.uce, uce)
  const bad = JSON.parse(text)
  bad.simulation.uce.apps.push(app)
  assert.throws(() => importProject(JSON.stringify(bad)), /identifiant/)
  assert.throws(() => exportProject({ ...project, ctx:bad.simulation }), /identifiant/)
  project.ctx.uce = { ...uceDefaults, apps:[] }
  assert.deepEqual(importProject(exportProject(project)).ctx.uce.apps, [])
})

test('Les associations de transferts sont exportées et validées à la restauration', () => {
  const project = workspace()
  project.configs.push(makeConfig({
    id: 'FileTransfers', type: transferType, description: '', transfers: exampleTransfers,
  }, project.configs))
  const saved = exportProject(project)
  assert.deepEqual(importProject(saved).configs.at(-1).transfers, exampleTransfers)
  const data = JSON.parse(saved)
  data.configurations.at(-1).transfers[0].domain = 'https://invalid.example'
  assert.throws(() => importProject(JSON.stringify(data)), /Domaine/)
})

test('La graine des tirages est conservée et reste facultative pour les anciens projets', () => {
  const project = workspace()
  project.ctx.randomSeed = 'tirage 42'
  const saved = exportProject(project)
  assert.equal(importProject(saved).ctx.randomSeed, 'tirage 42')
  const data = JSON.parse(saved)
  delete data.simulation.randomSeed
  assert.equal(importProject(JSON.stringify(data)).ctx.randomSeed, '')
})

test('Les réglages des moteurs sont exportés, restaurés et validés par cycle', () => {
  const project = workspace()
  project.ctx.engines = {
    common:{av:{infected:false},ssl:{days:-3},rbi:{licenses:3}},
    request:{dlp:{terms:['Demo'],literal:true}},
    response:{av:{infected:true,names:['Demo.TestFile']}},
  }
  const saved = exportProject(project)
  assert.deepEqual(importProject(saved).ctx.engines, project.ctx.engines)
  const invalid = JSON.parse(saved)
  invalid.simulation.engines.response.av.infected = 'false'
  assert.throws(() => importProject(JSON.stringify(invalid)), /moteur/)
})

test('La réponse Internet personnalisée survit à un export et un import complets', () => {
  const project = workspace()
  project.ctx = withExample(project.ctx, responseExamples[1])
  project.ctx.status = '201'
  project.ctx.responseBody = '{"ville":"Montréal"}'
  const restored = importProject(exportProject(project)).ctx
  for (const key of ['trigger','status','responseHeaders','responseBody','headers','requestBody'])
    assert.equal(restored[key], project.ctx[key])
})

test('Le choix du cycle automatique est conservé et les anciens projets restent compatibles', () => {
  const p = workspace()
  for (const enabled of [false, true]) {
    p.ctx.autoResponse = enabled
    assert.equal(importProject(exportProject(p)).ctx.autoResponse, enabled)
  }
  const raw = JSON.parse(exportProject(p))
  delete raw.simulation.autoResponse
  assert.notEqual(importProject(JSON.stringify(raw)).ctx.autoResponse, false)
  raw.simulation.autoResponse = 'false'
  assert.throws(() => importProject(JSON.stringify(raw)), /automatique/)
})

test('Les objets ApplicationType conservent leur valeur STRING dans le projet', () => {
  const project = workspace()
  const app = makeConfig({ id: 'MWG.CloudServiceID', type: 'MWG.ApplicationType', description: '', value: '00123' }, project.configs)
  project.configs.push(app)
  const saved = exportProject(project)
  assert.deepEqual(importProject(saved).configs.at(-1), app)
  const data = JSON.parse(saved)
  data.configurations.at(-1).value = 123
  assert.throws(() => importProject(JSON.stringify(data)), /STRING/)
})

test('La base DNS et les mesures suivent le projet et les imports invalides sont refusés', () => {
  const project = workspace()
  project.ctx.network = {
    dns: [{ host: 'app.example', addresses: ['192.0.2.2'], location: 'DE', ms: 7, source: 'forward' }],
    OutboundIPFromPool: ['2001:db8::1'], GetConnectionRunTime: 45,
  }
  const saved = exportProject(project)
  assert.deepEqual(importProject(saved).ctx.network, project.ctx.network)
  const data = JSON.parse(saved)
  data.simulation.network.dns[0].addresses = ['bad-ip']
  assert.throws(() => importProject(JSON.stringify(data)), /DNS/)
})

test('Les paramètres Cloud et les réputations par URL suivent le projet', () => {
  const project = workspace()
  project.ctx.cloud = { serviceId: '0001', appRisk: 'High', appScore: '22', body: 'Bad',
    overrides: [{ url: 'https://test.example/', label: 'Test', score: '-1', risk: 'Medium' }] }
  const saved = exportProject(project)
  const restored = importProject(saved).ctx.cloud
  for (const [k, v] of Object.entries(project.ctx.cloud)) assert.deepEqual(restored[k], v)
  const data = JSON.parse(saved)
  data.simulation.cloud.overrides[0].url = 'invalid'
  assert.throws(() => importProject(JSON.stringify(data)), /URL/)
  assert.equal(importProject(exportProject(workspace())).ctx.cloud, undefined)
})

test('Authentification, contexte et propriétés suivent le projet complet', () => {
  const project = workspace()
  project.ctx.execution = {
    state: 'Failed', failureId: 401, failureMessage: 'Denied', customer: 'demo',
    attributes: '{"email":"test@example.org"}', properties: '{"key":false}',
  }
  const saved = exportProject(project)
  assert.deepEqual(importProject(saved).ctx.execution, project.ctx.execution)
  const data = JSON.parse(saved)
  data.simulation.execution.properties = '[]'
  assert.throws(() => importProject(JSON.stringify(data)), /JSON/)
  project.ctx.execution.properties = '[]'
  assert.throws(() => exportProject(project), /JSON/)
  assert.equal(importProject(exportProject(workspace())).ctx.execution, undefined)
})

function workspace() {
  const file = 'Contrôle accès.mwg'
  const files = {
    [ROOT_POLICY]: 'NUMBER compteur = 0\r\nMWG.InternalSetting filtre = MWG.MonFiltre',
    [file]: 'CALL "Test" IF compteur == 1 THEN MWG.Allow(Get(list_TestMAP, "clé"))',
    'onglet-fermé.mwg':
      'ROUTINE Test ON () { IF Overlaps(list_TestCategory,MWG.UrlCategories(filtre)) THEN compteur = compteur + 1 }',
    'brouillon.mwg': 'IF FALSE THEN {',
  }
  const lists = [...listTypes].map(([kind, t]) =>
    makeList(
      {
        name: 'Test ' + kind,
        kind,
        content: kind === 'Category' ? 'General News' : t.placeholder,
        pairs: [
          ['clé', 'accès validé'],
          ['a,\n"b"', 'a\nb'],
          ['vide', ''],
        ],
      },
      [],
    ),
  )
  const configs = [
    ...defaultConfigs.slice(1),
    makeConfig({ id: 'MonFiltre', type: 'MWG.InternalSetting', description: 'GTI local' }, defaultConfigs),
  ]
  return {
    files,
    file,
    tabs: [ROOT_POLICY, file],
    lists,
    configs,
    settings: { size: '16', theme: 'Clair', wrap: true },
    ctx: {
      ...defaults,
      trigger: 'EmbeddedObject',
      initial: 'Web.Response',
      method: 'POST',
      url: 'https://example.test/a',
      urlCategory: 'Autre',
      groups: 'ENTREPRISE\\Direction générale\nIT, Support',
      headers: 'X-Exemple: valeur\nAccept: */*',
      responseHeaders: 'Content-Type: text/plain',
      fixtures: '{"MWG.UrlCategories":{"MWG.MonFiltre":["General News"]}}',
    },
  }
}

test('L’horloge de simulation est portable, validée et facultative dans les anciens projets', () => {
  const project = workspace()
  Object.assign(project.ctx, { simulationTime: '2024-02-29T01:45:00.001', timezoneOffset: '+05:45' })
  const saved = exportProject(project)
  assert.deepEqual(importProject(saved).ctx, project.ctx)
  const data = JSON.parse(saved)
  data.simulation.simulationTime = '2025-02-29T11:00'
  assert.throws(() => importProject(JSON.stringify(data)), /ISO/)
  delete data.simulation.simulationTime
  data.simulation.timezoneOffset = 'invalid'
  assert.throws(() => importProject(JSON.stringify(data)), /UTC/)
  delete data.simulation.timezoneOffset
  const { ctx } = importProject(JSON.stringify(data))
  assert.equal(ctx.simulationTime,'')
  assert.equal(ctx.timezoneOffset,'')
})

test('Table de correspondance GTI facultative et conservée dans le projet', () => {
  const project = workspace()
  project.ctx.gtiMapping = '{"12345":"Games"}'
  assert.equal(importProject(exportProject(project)).ctx.gtiMapping, project.ctx.gtiMapping)
  const invalid = JSON.parse(exportProject(project))
  invalid.simulation.gtiMapping = '{"a":"Games"}'
  assert.throws(() => importProject(JSON.stringify(invalid)), /GTI/)
})

test('Les corps et la version HTTP sont conservés sans invalider les anciens projets', () => {
  const project = workspace()
  Object.assign(project.ctx, { requestBody: 'lang=fr', responseBody: 'été', httpVersion: 'HTTP/2' })
  const saved = exportProject(project)
  assert.deepEqual(importProject(saved).ctx, project.ctx)
  const data = JSON.parse(saved)
  data.simulation.httpVersion = 'incorrect'
  assert.throws(() => importProject(JSON.stringify(data)), /HTTP/)
  const keys = ['httpVersion', 'requestBody', 'responseBody', 'proxyPort', 'endUserUrl', 'globalResourceUrl', 'protocolFailure']
  for (const key of keys) delete data.simulation[key]
  const { ctx } = importProject(JSON.stringify(data))
  for (const key of keys) assert.equal(ctx[key], defaults[key])
})

test('Authentication Method est conservée et les anciens projets utilisent SWPS', () => {
  const project = workspace()
  project.ctx.authenticationMethod = 'SAML'
  const saved = exportProject(project)
  assert.equal(importProject(saved).ctx.authenticationMethod, 'SAML')
  const data = JSON.parse(saved)
  delete data.simulation.authenticationMethod
  assert.equal(importProject(JSON.stringify(data)).ctx.authenticationMethod, 'SWPS')
  data.simulation.authenticationMethod = 'unknown'
  assert.throws(() => importProject(JSON.stringify(data)), /authentification/)
})

test('Préférences de formatage facultatives, contrôlées et transférées', () => {
  const project = workspace()
  Object.assign(project.settings, { indent: 2, formatOnSave: true })
  assert.deepEqual(importProject(exportProject(project)).settings, project.settings)
  project.settings.indent = -1
  assert.throws(() => importProject(exportProject(project)), /éditeur/)
})
test('Le choix Error Lens est facultatif et conservé au transfert', () => {
  const project = workspace()
  project.settings.errorLens = false
  assert.equal(importProject(exportProject(project)).settings.errorLens, false)
  project.settings.errorLens = 'false'
  assert.throws(() => importProject(exportProject(project)), /éditeur/)
})
test('Transfert intégral de tous les types et exécution après restauration', () => {
  const project = workspace()
  const restored = importProject('\uFEFF' + exportProject(project))
  assert.deepEqual(restored, project)
  assert.equal(restored.lists.length, 11)
  let written
  installProject(restored, (json) => {
    written = JSON.parse(json)
  })
  assert.deepEqual(written, project)
  const p = analyzeProject(written.files, written.file, written.lists, new Map(), written.configs)
  assert.deepEqual(p.issues, [])
  const r = simulate(p, written.ctx)
  assert.equal(r.decision, 'allowed')
  assert.equal(r.reason, 'accès validé')
})
test('Espace initial et projets sans listes ni configurations, avec Root Policy active', () => {
  const p = {
    ...workspace(),
    file: ROOT_POLICY,
    tabs: [ROOT_POLICY],
    files: { [ROOT_POLICY]: '', ...examples },
    configs: [],
    lists: [],
    ctx: { ...defaults, fixtures: '{brouillon' },
    settings: { theme: 'Sombre', size: 14, wrap: false },
  }
  assert.deepEqual(importProject(exportProject(p)), p)
  delete p.ctx.urlCategory
  assert.equal(importProject(exportProject(p)).ctx.urlCategory, '')
})
test('Transfert des catégories simulées, compatibilité du premier libellé et contrôle des entrées', () => {
  const project = workspace()
  project.ctx.urlCategories = ['Sports', 'Business', 'General News']
  const json = exportProject(project)
  const restored = importProject(json)
  assert.equal(restored.ctx.urlCategory, 'Sports')
  assert.deepEqual(restored.ctx.urlCategories, project.ctx.urlCategories)
  const raw = JSON.parse(json)
  delete raw.simulation.urlCategory
  assert.deepEqual(importProject(JSON.stringify(raw)).ctx, restored.ctx)
  raw.simulation.urlCategories = []
  assert.deepEqual(importProject(JSON.stringify(raw)).ctx.urlCategories, [])
  for (const invalid of ['News', null, ['Games', 2], [''], ['A\nB']]) {
    raw.simulation.urlCategories = invalid
    assert.throws(() => importProject(JSON.stringify(raw)), /Catégories URL/)
  }
})
test('Une source en cours de rédaction peut être restaurée sans être exécutée', () => {
  const p = workspace()
  p.files[p.file] = 'MWG.Block("stop") IF'
  p.files[ROOT_POLICY] = 'NUMBER n=1/0'
  const json = exportProject(p)
  let calls = 0
  installProject(importProject(json), (text) => {
    calls++
    assert.deepEqual(JSON.parse(text), p)
  })
  assert.equal(calls, 1)
})
test('Rejet des versions inconnues, doublons, références cassées et contenus invalides', () => {
  const raw = exportProject(workspace())
  assert.throws(() => importProject('pas un JSON'), /JSON/)
  assert.throws(() => importProject('{}'), /projet/)
  for (const change of [
    (d) => d.version++,
    (d) => delete d.rootPolicy,
    (d) => (d.files = []),
    (d) => d.files.push(d.files[0]),
    (d) => (d.files[0].name = ROOT_POLICY),
    (d) => (d.files[0].source = null),
    (d) => (d.files[0].name = '../f.mwg'),
    (d) => (d.editor.activeFile = 'introuvable'),
    (d) => d.editor.tabs.push('introuvable'),
    (d) => (d.editor.settings.size = 999),
    (d) => d.lists.push(d.lists[0]),
    (d) => (d.lists[0].id = 'autre'),
    (d) => d.lists.find((l) => l.kind === 'MAP').values.push(['clé', 'nouvelle valeur']),
    (d) => d.lists.find((l) => l.kind === 'IP').values.push('999.1.1.1'),
    (d) => d.configurations.push(d.configurations[0]),
    (d) => (d.configurations[0].type = 'inconnu'),
    (d) => (d.configurations[0].id = 'MWG.Url'),
    (d) => (d.simulation.trigger = 'absent'),
    (d) => (d.simulation.headers = null),
    (d) => (d.simulation.fixtures = []),
  ]) {
    const data = JSON.parse(raw)
    change(data)
    assert.throws(() => importProject(JSON.stringify(data)), Error, String(change))
  }
})
test('Une erreur de stockage ne provoque aucune suppression ni seconde écriture', () => {
  let attempts = 0
  assert.throws(
    () =>
      installProject(workspace(), () => {
        attempts++
        throw Error('quota')
      }),
    /stockage/,
  )
  assert.equal(attempts, 1)
})
