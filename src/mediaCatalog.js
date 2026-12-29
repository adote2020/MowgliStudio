import catalog from './MediaTypes.json' with { type: 'json' }

// Une case par entrée Skyhigh. Un même MIME peut appartenir à plusieurs groupes
// ou apparaître deux fois dans Archives. Le vecteur MOWGLI ne contient que les MIME.
const labels = []
const occurrences = new Map()
const suffixes = new Map()
export const mediaGroups = Object.entries(catalog).map(([group, values]) => {
  const local = new Map()
  const items = values.map((value) => {
    const key = labels.push(value) - 1
    if (!occurrences.has(value)) occurrences.set(value, [])
    occurrences.get(value).push(key)
    if (!local.has(value)) local.set(value, [])
    local.get(value).push(key)
    return key
  })
  for (const keys of local.values()) {
    if (keys.length > 1) keys.forEach((key, i) => suffixes.set(key, ' · ' + (i + 1) + '/' + keys.length))
  }
  return [group, items]
})

export const mediaLabel = (key) => typeof key === 'number' ? labels[key] : key
export const mediaCaption = (key) => mediaLabel(key) + (suffixes.get(key) ?? '')
export const mediaCount = (value) => occurrences.get(value)?.length ?? 0

// Les CSV et les anciens projets ne précisent pas le groupe. Affecter alors les
// occurrences dans l'ordre du catalogue et conserver les anciens libellés libres.
export function mediaSelection(values, keys = []) {
  const used = new Set()
  return values.map((value, i) => {
    let key = keys[i]
    if (!Number.isInteger(key) || labels[key] !== value || used.has(key))
      key = occurrences.get(value)?.find((id) => !used.has(id))
    if (key === undefined) return value
    used.add(key)
    return key
  })
}
