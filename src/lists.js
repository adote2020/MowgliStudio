import { tr } from './i18n.js'
import { index, keywords, types } from './catalog.js'
import { urlCategories } from './urlCategories.js'
import { mediaCount, mediaSelection } from './mediaCatalog.js'
import { RE2JS } from 're2js'
import ip from 'ipaddr.js'

// Les types de retour proviennent du même catalogue que la validation d’appels.
const definitions = [
  ['STRING', 'StringList', 'example.org\nintranet.example.org'],
  ['IP', 'IPList', '192.168.1.25\n2001:db8::1'],
  ['IPRANGE', 'IPRangeList', '192.168.1.0/24\n10.0.0.1-10.0.0.25'],
  ['MAP', 'GetMap', ''],
  ['REGEX', 'RegexList', '^.*\\.example\\.org$'],
  ['SMARTMATCH', 'SmartMatchList', '*.example.org\nexample.net/partage/*'],
  ['Category', 'WebUrlCategoryList', 'Social Networking\nOnline Shopping'],
  ['MediaType', 'MediaTypeList', 'application/pdf\nimage/png'],
  ['CA', 'CAList', 'Autorité de démonstration'],
  ['NUMBER', 'NumberList', '80\n443'],
  ['HostAndCertificate', 'HostAndCertificateList', 'intranet.example.org'],
]
export const lookups = new Map()
export const listTypes = new Map()
for (const [kind, stem, placeholder] of definitions) {
  const getter = 'MWG.' + stem + 'ByName'
  const exists = getter + 'Exists'
  const byID = 'MWG.' + stem + 'ByID'
  const type = index.get(getter)[0].result
  listTypes.set(kind, { kind, type, getter, exists, placeholder })
  lookups.set(getter, { kind, field: 'name' })
  lookups.set(exists, { kind, field: 'name', exists: true })
  if (index.has(byID)) lookups.set(byID, { kind, field: 'id' })
}
export function listID(name) {
  const clean = name.replace(/[^A-Za-z0-9_]/g, '')
  return clean ? 'list_' + clean : ''
}
export function legacyListID(name) {
  const id = name.replaceAll(' ', '_')
  if (!/^[\p{L}\p{N}_][\p{L}\p{M}\p{N}_.-]*$/u.test(id) || /^\d+(?:\.\d+)?$/.test(id)) return null
  if (
    keywords.includes(id) ||
    types.has(id) ||
    index.has(id) ||
    index.has(id.split('.')[0]) ||
    [...index.keys()].some((n) => n.startsWith(id + '.'))
  )
    return null
  return id
}
export const listIDs = (l) => (l.legacyId ? [l.id, l.legacyId] : [l.id])
export function listCollision(lists, id, originalID) {
  return !!id && lists.some((l) => l.id !== originalID && (listIDs(l).includes(id) || listID(l.name) === id))
}
// Une ancienne référence ne doit jamais changer de cible, même en cas de collision.
export function upgradeLists(lists) {
  const used = new Set(lists.flatMap(listIDs))
  const counts = new Map()
  for (const { name } of lists) {
    const id = listID(name)
    counts.set(id, (counts.get(id) || 0) + 1)
  }
  return lists.map((l) => {
    const id = listID(l.name)
    if (!id || id === l.id || counts.get(id) > 1 || used.has(id) || l.id !== legacyListID(l.name)) return l
    return { ...l, id, legacyId: l.id }
  })
}
export function listError(list, lookup) {
  return (
    tr('La liste « ') +
    list.name +
    tr(' » est de type ') +
    list.kind +
    tr('. Type attendu : ') +
    lookup.kind +
    tr('. Utilisez ') +
    listTypes.get(list.kind).getter +
    '.'
  )
}
export function address(value) {
  if (
    typeof value !== 'string' ||
    value.includes('%') ||
    !(ip.IPv4.isValidFourPartDecimal(value) || ip.IPv6.isValid(value))
  )
    throw Error(tr('Adresse IPv4 ou IPv6 invalide.'))
  return ip.parse(value)
}
function asNumber(a) {
  return a.toByteArray().reduce((n, b) => 256n * n + BigInt(b), 0n)
}
export function rangeBounds(text) {
  const parts = text.split('-').map((x) => x.trim())
  if (parts.length === 2) {
    const first = address(parts[0]),
      last = address(parts[1])
    if (first.kind() !== last.kind() || asNumber(first) > asNumber(last))
      throw Error(tr('Bornes de plage incompatibles ou inversées.'))
    return { kind: first.kind(), start: asNumber(first), end: asNumber(last) }
  }
  const [base, len] = text.split('/')
  const start = address(base)
  const bits = start.kind() === 'ipv4' ? 32 : 128
  if (text.split('/').length > 2 || (len !== undefined && (!/^\d+$/.test(len) || Number(len) > bits)))
    throw Error(tr('Préfixe CIDR invalide.'))
  const mask = (1n << BigInt(bits - Number(len ?? bits))) - 1n
  const baseNumber = asNumber(start) & ~mask
  return { kind: start.kind(), start: baseNumber, end: baseNumber + mask }
}
export function rangeEndpoint(text, side) {
  const bounds = rangeBounds(text)
  const bytes = Array.from({ length: bounds.kind === 'ipv4' ? 4 : 16 }, (_, i) =>
    Number((bounds[side] >> BigInt(i * 8)) & 255n)).reverse()
  return ip.fromByteArray(bytes).toString()
}
export function inRange(value, text) {
  const ip = address(value), bounds = rangeBounds(text), n = asNumber(ip)
  return ip.kind() === bounds.kind && bounds.start <= n && n <= bounds.end
}
// Trier et fusionner une fois par appel, puis tester chaque adresse par recherche binaire.
export function coveredBy(ranges) {
  const intervals = { ipv4: [], ipv6: [] }
  for (const range of ranges.map(rangeBounds).sort((a,b) => a.start < b.start ? -1 : a.start > b.start ? 1 : 0)) {
    const list = intervals[range.kind], previous = list.at(-1)
    if (!previous || previous.end < range.start) list.push(range)
    else if (range.end > previous.end) previous.end = range.end
  }
  return value => {
    const ip = address(value), n = asNumber(ip), list = intervals[ip.kind()]
    let low = 0, high = list.length
    while (low < high) {
      const mid = (low + high) >>> 1
      if (list[mid].end < n) low = mid + 1
      else high = mid
    }
    return low < list.length && list[low].start <= n
  }
}
export function smartMatch(url, patterns) {
  return [patterns].flat().some((p) => {
    const target = p.includes('://')
      ? url.href
      : p.includes('/')
        ? url.host + url.pathname + url.search
        : url.hostname
    const expression = p
      .split('*')
      .map((part) => part.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&'))
      .join('.*')
    return RE2JS.compile(expression).matches(target)
  })
}
export function parseValue(kind, raw) {
  if (kind === 'Category' && !urlCategories.has(raw))
    throw Error(tr('Catégorie « ') + raw + tr(' » absente du catalogue Skyhigh. Vérifiez le libellé et sa casse.'))
  if (kind === 'MediaType' && !mediaCount(raw))
    throw Error(tr('Type de média « ') + raw + tr(' » absent du catalogue Skyhigh. Vérifiez le libellé et sa casse.'))
  if (kind === 'NUMBER') {
    if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(raw) || !Number.isFinite(Number(raw)))
      throw Error(tr('Nombre invalide.'))
    return Number(raw)
  }
  if (kind === 'IP') return address(raw).toString()
  if (kind === 'IPRANGE') rangeBounds(raw)
  if (kind === 'REGEX') RE2JS.compile(raw)
  return raw
}

// Même contrôle lors de l'enregistrement et dans l'aperçu d'un import CSV.
export function catalogValidator(kind, original = []) {
  if (kind !== 'Category' && kind !== 'MediaType') return null
  const retained = new Map()
  for (const value of original) retained.set(value, (retained.get(value) ?? 0) + 1)
  const used = new Map()
  return (value) => {
    const count = (used.get(value) ?? 0) + 1
    if (count > (retained.get(value) ?? 0)) {
      if (kind === 'Category' && count > 1) throw Error(tr('Catégorie en double « ') + value + ' ».')
      parseValue(kind, value)
      if (kind === 'MediaType' && count > mediaCount(value))
        throw Error(tr('Type de média « ') + value + tr(' » répété plus de fois que dans le catalogue.'))
    }
    used.set(value, count)
  }
}

export function makeList(
  { name, kind, content = '', pairs = [], mediaKeys },
  lists,
  originalID = null,
  { restore = false } = {},
) {
  const original = lists.find((l) => l.id === originalID)
  const current = original?.name === name ? original : null
  const id = current?.id ?? listID(name)
  if (!name.trim()) throw Error(tr('Donnez un nom à la liste.'))
  if (!id) throw Error(tr('Le nom doit contenir au moins une lettre de A à Z, un chiffre ou un underscore.'))
  if (!current && listCollision(lists, id, originalID))
    throw Error(tr('L’ID « ') + id + tr(' » est déjà utilisé. Choisissez un autre nom.'))
  if (!listTypes.has(kind)) throw Error(tr('Type de liste inconnu.'))
  const values = []
  if (kind === 'MAP') {
    const seen = new Set()
    for (const [i, [key, value]] of pairs.entries()) {
      if (!key && !value) continue
      if (!key.trim()) throw Error(tr('Clé manquante à la ligne ') + (i + 1) + '.')
      if (seen.has(key)) throw Error(tr('Clé en double à la ligne ') + (i + 1) + ' · « ' + key + ' ».')
      seen.add(key)
      values.push([key, value])
    }
  } else {
    // Les anciens projets peuvent contenir des libellés libres ou répétés.
    const validate = catalogValidator(kind, original?.kind === kind ? original.values : [])
    for (const [i, line] of content.split(/\r?\n/).entries()) {
      if (!line.trim()) continue
      try {
        const value = kind === 'STRING' ? line : line.trim()
        if (validate && !restore) validate(value)
        values.push(validate ? value : parseValue(kind, value))
      } catch (e) {
        throw Error(tr('Ligne ') + (i + 1) + ' · ' + e.message)
      }
    }
  }
  const list = { id, name, kind, values, ...(current?.legacyId ? { legacyId: current.legacyId } : {}) }
  if (kind === 'MediaType' && mediaKeys) {
    // Conserver les cases ambiguës sans modifier les valeurs accessibles depuis MOWGLI.
    const selection = mediaSelection(values, mediaKeys)
    const automatic = mediaSelection(values)
    if (selection.some((key, i) => key !== automatic[i]))
      list.mediaKeys = selection.map((key) => typeof key === 'number' ? key : null)
  }
  return list
}
export function listValue(list) {
  return list.kind === 'MAP' ? new Map(list.values) : [...list.values]
}
export function resolveList(lists, lookup, key) {
  const list = lists.find((l) => (lookup.field === 'id' ? listIDs(l).includes(key) : l.name === key))
  if (lookup.exists) return list?.kind === lookup.kind
  if (!list) return undefined
  if (list.kind !== lookup.kind) throw Error(listError(list, lookup))
  return listValue(list)
}
export function usages(list) {
  const { getter, exists, type } = listTypes.get(list.kind)
  const arg = '(' + JSON.stringify(list.name) + ')'
  return [
    ['Par ID', list.id],
    ['Par nom', getter + arg],
    ['Existence', exists + arg],
    ['Déclaration', type + ' ' + (list.id === 'maListe' ? 'mesValeurs' : 'maListe') + ' = ' + list.id],
  ]
}
