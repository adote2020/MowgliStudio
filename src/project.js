import { tr } from './i18n.js'
import { ROOT_POLICY, analyzeProject } from './language.js'
import { triggers } from './catalog.js'
import { defaults, httpMethods, httpVersions, authenticationMethods } from './samples.js'
import { makeList, legacyListID, listIDs, upgradeLists } from './lists.js'
import { makeConfig } from './configuration.js'
import { simulatedCategories, withCategories } from './urlCategories.js'
import { mediaLabel, mediaSelection } from './mediaCatalog.js'
import { restoreRulesets } from './ruleSettings.js'
import { indentSizes } from './format.js'
import { categoryMapping } from './dataSimulation.js'
import { simulationClock } from './dateSimulation.js'
import { validateUCE } from './privateApps.js'
import { validateCloud } from './cloudSimulation.js'
import { executionSettings } from './executionSettings.js'
import { validateEngines } from './engineSettings.js'
import { validateNetwork } from './networkSimulation.js'

const format = 'mowgli-studio-project'
const version = 1
export const projectExtension = '.mowgli.json'
export const fontSizes = [12, 13, 14, 15, 16, 18, 20]

export function exportProject({ files, file, tabs, lists, configs, ctx, settings, rulesets }) {
  if (ctx?.uce !== undefined) validateUCE(ctx.uce)
  if (ctx?.execution !== undefined) executionSettings(ctx.execution)
  if (ctx?.engines !== undefined) validateEngines(ctx.engines)
  // Les onglets ne sont qu'une vue du projet. Les fichiers fermés peuvent aussi être appelés.
  return JSON.stringify(
    {
      format,
      version,
      rootPolicy: files[ROOT_POLICY],
      files: Object.entries(files)
        .filter(([name]) => name !== ROOT_POLICY)
        .map(([name, source]) => ({ name, source })),
      lists,
      rulesets,
      configurations: configs,
      simulation: {
        ...defaults,
        ...(ctx?.urlCategories ? withCategories(ctx, simulatedCategories(ctx)) : ctx),
      },
      editor: { activeFile: file, tabs, settings },
    },
    null,
    2,
  )
}

const record = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)
const string = (value) => typeof value === 'string'
function check(ok, message) {
  if (!ok) throw Error(message)
}

function resources(items, label, restore) {
  check(Array.isArray(items), label + tr(' manquant ou invalide.'))
  const ids = new Set()
  return items.map((item, i) => {
    try {
      check(record(item) && string(item.id), tr('Identifiant manquant.'))
      check(!ids.has(item.id), tr('Identifiant en double « ') + item.id + ' ».')
      ids.add(item.id)
      return restore(item)
    } catch (error) {
      throw Error(label + tr(' n° ') + (i + 1) + ' · ' + error.message)
    }
  })
}

function restoreList({ id, name, kind, values, legacyId, mediaKeys }) {
  check(string(name) && string(kind) && Array.isArray(values), tr('Nom, type ou contenu invalide.'))
  if (mediaKeys !== undefined) {
    check(
      kind === 'MediaType' && Array.isArray(mediaKeys) && mediaKeys.length === values.length &&
        mediaKeys.every((key) => key === null || (Number.isSafeInteger(key) && key >= 0)),
      tr('Sélection MediaType invalide.'),
    )
  }
  const map = kind === 'MAP'
  for (const [i, v] of values.entries()) {
    const valid = map
      ? Array.isArray(v) && v.length === 2 && v.every(string) && v[0].trim()
      : kind === 'NUMBER'
        ? Number.isFinite(v)
        : string(v) && v.trim() && !v.includes('\n')
    check(valid, tr('Entrée ') + (i + 1) + tr(' invalide pour ') + kind + '.')
  }
  const legacy = legacyListID(name)
  const list = makeList(
    map ? { name, kind, pairs: values } : { name, kind, content: values.join('\n'), mediaKeys },
    id === legacy ? [{ id, name }] : [],
    id,
    { restore: true },
  )
  if (legacyId !== undefined) {
    check(legacy && legacyId === legacy && id !== legacy, tr('Ancien identifiant incorrect.'))
    list.legacyId = legacy
  }
  check(list.id === id, tr('L’identifiant ne correspond pas au nom de la liste.'))
  check(JSON.stringify(list.values) === JSON.stringify(values), tr('Le contenu de la liste est incohérent.'))
  return list
}

function restoreConfig(item) {
  check(string(item.description), tr('Description invalide.'))
  const config = makeConfig(item, [])
  check(config.id === item.id, tr('Identifiant de configuration invalide.'))
  if (item.resource !== undefined) {
    check(string(item.resource), tr('Nom de ressource invalide.'))
    config.resource = item.resource
  }
  return config
}

function restoreContext(sim) {
  check(record(sim), tr('Paramètres de simulation manquants.'))
  const ctx = {}
  if (sim.engines !== undefined) ctx.engines = validateEngines(sim.engines)
  if (sim.autoResponse !== undefined) {
    check(typeof sim.autoResponse === 'boolean', tr('Option de réponse automatique invalide.'))
    ctx.autoResponse = sim.autoResponse
  }
  if (sim.execution !== undefined) {
    executionSettings(sim.execution)
    ctx.execution = sim.execution
  }
  if (sim.uce !== undefined) ctx.uce = validateUCE(sim.uce)
  if (sim.cloud !== undefined) ctx.cloud = validateCloud(sim.cloud)
  if (sim.network !== undefined) ctx.network = validateNetwork(sim.network)
  if (sim.gtiMapping !== undefined) {
    check(string(sim.gtiMapping), tr('Table GTI invalide.'))
    categoryMapping(sim.gtiMapping)
    ctx.gtiMapping = sim.gtiMapping
  }
  for (const k of Object.keys(defaults)) {
    if (k === 'urlCategory' && sim.urlCategories !== undefined) continue
    if (['simulationTime', 'timezoneOffset', 'randomSeed', 'clientHostname', 'scpClientInfo', 'authenticationMethod', 'httpVersion', 'requestBody', 'responseBody',
      'proxyPort', 'endUserUrl', 'globalResourceUrl', 'protocolFailure'].includes(k) && !Object.hasOwn(sim, k)) {
      ctx[k] = defaults[k]
      continue
    }
    check(string(sim[k]), tr('Paramètre de simulation absent ou invalide · ') + k)
    ctx[k] = sim[k]
  }
  // Conserver les données de test sous forme de texte, y compris les brouillons.
  if (sim.fixtures !== undefined) {
    check(string(sim.fixtures), tr('Valeurs de test invalides.'))
    ctx.fixtures = sim.fixtures
  }
  check(triggers.includes(ctx.trigger) && triggers.slice(0, 2).includes(ctx.initial), tr('Déclencheur inconnu.'))
  check(httpVersions.includes(ctx.httpVersion), tr('Version HTTP inconnue.'))
  simulationClock(ctx)
  check(httpMethods.includes(ctx.method), tr('Méthode HTTP inconnue.'))
  check(authenticationMethods.includes(ctx.authenticationMethod), tr('Méthode d’authentification inconnue.'))
  for (const [field, ids] of [['mediaTypes', 'mediaKeys'], ['notEnsuredMediaTypes', 'notEnsuredMediaKeys']]) {
    const values = sim[field], keys = sim[ids]
    if (values === undefined && keys === undefined) continue
    check(Array.isArray(values) && values.every(string) &&
      (keys === undefined || (Array.isArray(keys) && keys.length === values.length &&
        keys.every((key, i) => Number.isInteger(key) && mediaLabel(key) === values[i]) &&
        new Set(keys).size === keys.length)) &&
      mediaSelection(values, keys).every(Number.isInteger), tr('Sélection MediaType invalide.'))
    ctx[field] = values
    if (keys !== undefined) ctx[ids] = keys
  }
  const ensured = new Set(ctx.mediaTypes)
  check(!ctx.notEnsuredMediaTypes?.some(t => ensured.has(t)), tr('Sélection MediaType invalide.'))
  if (sim.compositeObject !== undefined) {
    check(typeof sim.compositeObject === 'boolean', tr('Sélection MediaType invalide.'))
    ctx.compositeObject = sim.compositeObject
  }
  if (sim.urlCategories !== undefined) {
    check(
      Array.isArray(sim.urlCategories) &&
        sim.urlCategories.every((s) => string(s) && s.trim() && !/[\r\n]/.test(s)),
      tr('Catégories URL simulées invalides.'),
    )
    return withCategories(ctx, simulatedCategories(sim))
  }
  return ctx
}

export function importProject(text) {
  let data
  try {
    data = JSON.parse(text.replace(/^\uFEFF/, ''))
  } catch {
    throw Error(tr('Le fichier ne contient pas de JSON valide.'))
  }
  check(record(data) && data.format === format, tr('Ce fichier n’est pas un projet Mowgli Studio.'))
  check(
    data.version === version,
    tr('Version de projet non prise en charge. Vérifiez la version de Mowgli Studio.'),
  )
  check(string(data.rootPolicy), tr('Root Policy absente ou invalide.'))
  check(Array.isArray(data.files) && data.files.length, tr('Aucun fichier de règles dans ce projet.'))
  const entries = new Map([[ROOT_POLICY, data.rootPolicy]])
  for (const f of data.files) {
    check(
      record(f) && string(f.name) && f.name.trim() && !/[\\/\0]/.test(f.name) && string(f.source),
      tr('Fichier de règles invalide.'),
    )
    check(!entries.has(f.name), tr('Fichier en double « ') + f.name + ' ».')
    entries.set(f.name, f.source)
  }
  const files = Object.fromEntries(entries)
  const lists = upgradeLists(resources(data.lists, tr('Liste SSE'), restoreList))
  const ids = lists.flatMap(listIDs)
  check(
    new Set(ids).size === ids.length && new Set(lists.map((l) => l.name)).size === lists.length,
    tr('Noms ou identifiants de listes en double.'),
  )
  const configs = resources(data.configurations, tr('Objet de configuration'), restoreConfig)
  const ctx = restoreContext(data.simulation)
  check(record(data.editor), tr('État de l’éditeur manquant.'))
  const { activeFile: file, tabs, settings } = data.editor
  check(
    Array.isArray(tabs) &&
      tabs.includes(file) &&
      tabs.every((t) => entries.has(t)) &&
      new Set(tabs).size === tabs.length,
    tr('Onglets ou fichier actif incohérents.'),
  )
  const flags = ['errorLens', 'formatOnSave', 'debugTools', 'watch', 'inlineValues', 'conditional']
  check(
    record(settings) &&
      ['Clair', 'Sombre'].includes(settings.theme) &&
      typeof settings.wrap === 'boolean' &&
      flags.every(key => settings[key] === undefined || typeof settings[key] === 'boolean') &&
      (settings.indent === undefined || indentSizes.includes(settings.indent)) &&
      fontSizes.some((n) => settings.size === n || settings.size === String(n)),
    tr('Préférences de l’éditeur invalides.'),
  )
  const { theme, size, wrap } = settings
  const groups = data.rulesets === undefined ? {} : { rulesets: restoreRulesets(data.rulesets, files) }
  const editor = { theme, size, wrap }
  for (const key of [...flags, 'indent'])
    if (settings[key] !== undefined) editor[key] = settings[key]
  return { files, file, tabs, lists, configs, ctx, ...groups, settings: editor }
}

// Vérifier que l’analyseur peut charger les sources sans exécuter la politique.
// Les diagnostics MOWGLI ne doivent pas empêcher de restaurer un brouillon.
export function installProject(project, save) {
  analyzeProject(project.files, project.file, project.lists, new Map(), project.configs)
  try {
    save(JSON.stringify(project))
  } catch {
    throw Error(tr('Enregistrement impossible. Vérifiez l’espace de stockage disponible dans le navigateur.'))
  }
}
