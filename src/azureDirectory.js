import { tr } from './i18n.js'

export const azureType = 'MWG.AzureDirLookupSetting'
export const exampleDirectory = {
  thierry: ['Employés', 'IT', 'Accès VPN'],
  'jean@entreprise.fr': ['Employés', 'IT'],
  sarah: ['Employés', 'Finance'],
  alex: ['Prestataires'],
  invité: [],
}

export const userKey = (name) => name.trim().toLowerCase()

// Chaque configuration possède son propre annuaire. Les anciens projets n'ont pas ce champ.
export function withDirectory(config) {
  return config.type === azureType && config.azureGroups === undefined
    ? { ...config, azureGroups: structuredClone(exampleDirectory) }
    : config
}

export function indexDirectory(directory) {
  if (!directory || typeof directory !== 'object' || Array.isArray(directory))
    throw Error(tr('L’annuaire Azure AD doit être un objet JSON.'))
  const users = new Map()
  for (const [name, groups] of Object.entries(directory)) {
    const key = userKey(name)
    if (!key) throw Error(tr('Le nom d’utilisateur ne peut pas être vide.'))
    if (users.has(key)) throw Error(tr('Nom d’utilisateur en double') + ' · ' + name)
    if (!Array.isArray(groups) || groups.some((g) => typeof g !== 'string' || !g.trim()))
      throw Error(name + ' · ' + tr('Indiquez un tableau de noms de groupes non vides ou [].'))
    users.set(key, groups)
  }
  return users
}

export function parseDirectory(text) {
  let directory
  try {
    directory = JSON.parse(text)
  } catch {
    throw Error(tr('JSON invalide. Vérifiez les guillemets, les virgules et les crochets.'))
  }
  const users = indexDirectory(directory)
  // JSON.parse écrase les clés identiques. Compter les clés du format plat
  // avant d’accepter la saisie, en ignorant les deux-points dans les chaînes.
  let count = 0
  for (const token of text.matchAll(/"(?:\\.|[^"\\])*"\s*(:?)/g)) {
    if (token[1]) count++
  }
  if (count !== users.size) throw Error(tr('Nom d’utilisateur en double'))
  return directory
}

export function formatDirectory(directory) {
  const rows = Object.entries(directory).map(([name, groups]) =>
    '  ' + JSON.stringify(name) + ': [' + groups.map((group) => JSON.stringify(group)).join(', ') + ']',
  )
  return rows.length ? '{\n' + rows.join(',\n') + '\n}' : '{}'
}
