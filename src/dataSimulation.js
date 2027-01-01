import { tr } from './i18n.js'
import { address, parseValue, rangeBounds, rangeEndpoint, inRange, coveredBy } from './lists.js'
import { normalizedMediaName } from './mediaSimulation.js'
import { jsonValue, numberValue } from './jsonSimulation.js'
import { vectorOperations } from './vectorSimulation.js'

export class InternalVariant {
  constructor(type, value) {
    this.type = type
    this.value = value
  }
  toJSON() {
    return jsonValue(this.value)
  }
}

const ip = value => address(value).toString()
const ipRange = value => parseValue('IPRANGE',value)
const number = value => {
  if (typeof value === 'boolean') return Number(value)
  if (typeof value === 'number' && Number.isFinite(value)) return value
  try { return parseValue('NUMBER', String(value).trim()) }
  catch { return NaN }
}
const bool = v => typeof v === 'string' ? /^(true|1)$/i.test(v.trim()) : v === true || v === 1

function typeOf(value) {
  if (typeof value === 'boolean') return 'BOOLEAN'
  if (typeof value === 'number') return 'NUMBER'
  if (typeof value === 'string') return 'STRING'
  return 'JSON'
}

// Ne jamais exposer le type interne dans la sérialisation des données MOWGLI.
export function convertVariant(type, variant, display, blank) {
  if (variant === undefined) return blank(type)
  const raw = variant instanceof InternalVariant ? variant.value : variant
  if (variant instanceof InternalVariant && variant.type === type) return raw
  const value = numberValue(raw)
  if (type === 'STRING') return display(value)
  if (type === 'JSON') return jsonValue(value)
  if (type === 'BOOLEAN') return bool(value)
  if (type === 'NUMBER' && (value === null || typeof value !== 'object')) return number(value)
  if (typeof value === 'string') {
    if (type === 'Net.IP') return ip(value)
    if (type === 'Net.IPRange') return ipRange(value)
    if (type === 'MediaType') return normalizedMediaName(value)
    if (type === 'MWG.UrlCategory' || type === 'MWG.HostAndCertificate') return value
  }
  if (type.startsWith('VECTOR<') && Array.isArray(value)) {
    const target = type.slice(7, -1)
    return value.map(item => {
      const converted = convertVariant(target, item, display, blank)
      if (Number.isNaN(converted)) throw Error(tr('Nombre invalide.'))
      return converted
    })
  }
  if (type.startsWith('MAP<') && (value instanceof Map ||
      (value && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype))) {
    const result = new Map()
    for (const [key,item] of value instanceof Map ? value : Object.entries(value)) {
      const wrapped = item instanceof InternalVariant ? item : new InternalVariant(typeOf(item), item)
      result.set(key, type === 'MAP<STRING,STRING>' ? display(wrapped) : wrapped)
    }
    return result
  }
  throw Error('Type ' + type + tr(' attendu, ') + (variant?.type || 'MWG.InternalVariant') + tr(' reçu.'))
}

export const networkAPI = {
  'Net.ToIP': ip,
  'Net.ToIPAddress': ip,
  'Net.ToIPList': values => values.map(ip),
  'Net.ToIPRange': value => Array.isArray(value) ? value.map(ipRange) : ipRange(value),
  'Net.ToIPAddressRange': ipRange,
  'Net.IsIPv4': value => address(value).kind() === 'ipv4',
  'Net.IsIPv6': value => address(value).kind() === 'ipv6',
  'Net.Begin': value => rangeEndpoint(value, 'start'),
  'Net.End': value => rangeEndpoint(value, 'end'),
  'Net.Overlaps': (a,b) => {
    const x = rangeBounds(a), y = rangeBounds(b)
    return x.kind === y.kind && x.start <= y.end && y.start <= x.end
  },
  'Net.IsInRange': inRange,
  'Net.IsInRangeList': (a, v) => v.some(r => inRange(a, r)),
  'Net.Get': (values, start, count) => values.slice(start, start + count),
  'Net.Insert': vectorOperations.Insert,
  'Net.ToString': String,
  'Net.IsEqual': (a, b) => a === b,
  ContainsAll: (ranges, addresses) => addresses.every(coveredBy(ranges)),
  ContainsNone: (ranges, addresses) => !addresses.some(coveredBy(ranges)),
}

export function categoryMapping(text) {
  const labels = new Map(), ids = new Map()
  if (text?.trim()) {
    let entries
    try { entries = JSON.parse(text) } catch { /* diagnostic commun */ }
    if (!entries || typeof entries !== 'object' || Array.isArray(entries))
      throw Error(tr('Table GTI invalide. Utilisez un objet JSON avec un libellé par identifiant numérique.'))
    for (const [id,label] of Object.entries(entries)) {
      if (!/^(0|[1-9]\d*)$/.test(id) || !Number.isSafeInteger(Number(id)) ||
          typeof label !== 'string' || !label.trim() || ids.has(label.trim()))
        throw Error(tr('Chaque identifiant GTI doit être entier et chaque libellé unique.'))
      labels.set(Number(id),label.trim())
      ids.set(label.trim(),id)
    }
  }
  return { labels, ids }
}

export function conversionAPI(ctx) {
  let mapping
  const getMapping = () => mapping ??= categoryMapping(ctx.gtiMapping)
  function category(id) {
    if (!Number.isSafeInteger(id) || id < 0) throw Error(tr('Identifiant GTI invalide.'))
    return getMapping().labels.get(id) ?? String(id)
  }
  return {
    ToNumber: number,
    ToWebUrlCategory: category,
    ToWebUrlCategoryList: ids => ids.map(category),
    ToIDString: label => {
      const id = getMapping().ids.get(label)
      if (id !== undefined) return id
      if (/^\d+$/.test(label)) return label
      throw Error(tr('Renseignez la correspondance GTI de cette catégorie · ') + label)
    },
    ToShortString: labels => labels.join(', '),
    ToDLPClassification: id => id,
    ToYouTubeVideoCategory: id => id,
    CreateMapStringToString: () => new Map(),
  }
}
