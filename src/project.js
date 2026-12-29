import { ROOT_POLICY, analyzeProject } from './language.js'
import { triggers } from './catalog.js'
import { defaults, httpMethods } from './samples.js'
import { makeList, legacyListID, listIDs, upgradeLists } from './lists.js'
import { makeConfig } from './configuration.js'
import { simulatedCategories, withCategories } from './urlCategories.js'
import { restoreRulesets } from './ruleSettings.js'

const format = 'mowgli-studio-project'
const version = 1
export const projectExtension = '.mowgli.json'
export const fontSizes = [12, 13, 14, 15, 16, 18, 20]

export function exportProject({ files, file, tabs, lists, configs, ctx, settings, rulesets }) {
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
  check(Array.isArray(items), label + ' manquant ou invalide.')
  const ids = new Set()
  return items.map((item, i) => {
    try {
      check(record(item) && string(item.id), 'Identifiant manquant.')
      check(!ids.has(item.id), 'Identifiant en double « ' + item.id + ' ».')
      ids.add(item.id)
      return restore(item)
    } catch (error) {
      throw Error(label + ' n° ' + (i + 1) + ' · ' + error.message)
    }
  })
}

function restoreList({ id, name, kind, values, legacyId, mediaKeys }) {
  check(string(name) && string(kind) && Array.isArray(values), 'Nom, type ou contenu invalide.')
  if (mediaKeys !== undefined) {
    check(
      kind === 'MediaType' && Array.isArray(mediaKeys) && mediaKeys.length === values.length &&
        mediaKeys.every((key) => key === null || (Number.isSafeInteger(key) && key >= 0)),
      'Sélection MediaType invalide.',
    )
  }
  const map = kind === 'MAP'
  for (const [i, v] of values.entries()) {
    const valid = map
      ? Array.isArray(v) && v.length === 2 && v.every(string) && v[0].trim()
      : kind === 'NUMBER'
        ? Number.isFinite(v)
        : string(v) && v.trim() && !v.includes('\n')
    check(valid, 'Entrée ' + (i + 1) + ' invalide pour ' + kind + '.')
  }
  const legacy = legacyListID(name)
  const list = makeList(
    map ? { name, kind, pairs: values } : { name, kind, content: values.join('\n'), mediaKeys },
    id === legacy ? [{ id, name }] : [],
    id,
    { restore: true },
  )
  if (legacyId !== undefined) {
    check(legacy && legacyId === legacy && id !== legacy, 'Ancien identifiant incorrect.')
    list.legacyId = legacy
  }
  check(list.id === id, 'L’identifiant ne correspond pas au nom de la liste.')
  check(JSON.stringify(list.values) === JSON.stringify(values), 'Le contenu de la liste est incohérent.')
  return list
}

function restoreConfig(item) {
  check(string(item.description), 'Description invalide.')
  const config = makeConfig(item, [])
  check(config.id === item.id, 'Identifiant de configuration invalide.')
  if (item.resource !== undefined) {
    check(string(item.resource), 'Nom de ressource invalide.')
    config.resource = item.resource
  }
  return config
}

function restoreContext(sim) {
  check(record(sim), 'Paramètres de simulation manquants.')
  const ctx = {}
  for (const k of Object.keys(defaults)) {
    if (k === 'urlCategory' && sim.urlCategories !== undefined) continue
    check(string(sim[k]), 'Paramètre de simulation absent ou invalide · ' + k)
    ctx[k] = sim[k]
  }
  // Conserver les données de test sous forme de texte, y compris les brouillons.
  if (sim.fixtures !== undefined) {
    check(string(sim.fixtures), 'Valeurs de test invalides.')
    ctx.fixtures = sim.fixtures
  }
  check(triggers.includes(ctx.trigger) && triggers.slice(0, 2).includes(ctx.initial), 'Déclencheur inconnu.')
  check(httpMethods.includes(ctx.method), 'Méthode HTTP inconnue.')
  if (sim.urlCategories !== undefined) {
    check(
      Array.isArray(sim.urlCategories) &&
        sim.urlCategories.every((s) => string(s) && s.trim() && !/[\r\n]/.test(s)),
      'Catégories URL simulées invalides.',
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
    throw Error('Le fichier ne contient pas de JSON valide.')
  }
  check(record(data) && data.format === format, 'Ce fichier n’est pas un projet Mowgli Studio.')
  check(
    data.version === version,
    'Version de projet non prise en charge. Vérifiez la version de Mowgli Studio.',
  )
  check(string(data.rootPolicy), 'Root Policy absente ou invalide.')
  check(Array.isArray(data.files) && data.files.length, 'Aucun fichier de règles dans ce projet.')
  const entries = new Map([[ROOT_POLICY, data.rootPolicy]])
  for (const f of data.files) {
    check(
      record(f) && string(f.name) && f.name.trim() && !/[\\/\0]/.test(f.name) && string(f.source),
      'Fichier de règles invalide.',
    )
    check(!entries.has(f.name), 'Fichier en double « ' + f.name + ' ».')
    entries.set(f.name, f.source)
  }
  const files = Object.fromEntries(entries)
  const lists = upgradeLists(resources(data.lists, 'Liste SSE', restoreList))
  const ids = lists.flatMap(listIDs)
  check(
    new Set(ids).size === ids.length && new Set(lists.map((l) => l.name)).size === lists.length,
    'Noms ou identifiants de listes en double.',
  )
  const configs = resources(data.configurations, 'Objet de configuration', restoreConfig)
  const ctx = restoreContext(data.simulation)
  check(record(data.editor), 'État de l’éditeur manquant.')
  const { activeFile: file, tabs, settings } = data.editor
  check(
    Array.isArray(tabs) &&
      tabs.includes(file) &&
      tabs.every((t) => entries.has(t)) &&
      new Set(tabs).size === tabs.length,
    'Onglets ou fichier actif incohérents.',
  )
  check(
    record(settings) &&
      ['Clair', 'Sombre'].includes(settings.theme) &&
      typeof settings.wrap === 'boolean' &&
      fontSizes.some((n) => settings.size === n || settings.size === String(n)),
    'Préférences de l’éditeur invalides.',
  )
  const { theme, size, wrap } = settings
  const groups = data.rulesets === undefined ? {} : { rulesets: restoreRulesets(data.rulesets, files) }
  return { files, file, tabs, lists, configs, ctx, ...groups, settings: { theme, size, wrap } }
}

// Vérifier que l’analyseur peut charger les sources sans exécuter la politique.
// Les diagnostics MOWGLI ne doivent pas empêcher de restaurer un brouillon.
export function installProject(project, save) {
  analyzeProject(project.files, project.file, project.lists, new Map(), project.configs)
  try {
    save(JSON.stringify(project))
  } catch {
    throw Error('Enregistrement impossible. Vérifiez l’espace de stockage disponible dans le navigateur.')
  }
}
