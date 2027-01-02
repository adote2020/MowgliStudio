import { tr } from './i18n.js'
import { checkLength } from './textSimulation.js'

// Un double entier (ex. 2.0) doit rester distinct d’un entier pour les tests de type.
class DoubleValue extends Number {}
export const numberValue = v => v instanceof DoubleValue ? v.valueOf() : v
const isNumber = v => Number.isFinite(numberValue(v))
const isDouble = v => v instanceof DoubleValue || (isNumber(v) && !Number.isInteger(v))
const isObject = v => v !== null && typeof v === 'object' && !Array.isArray(v) && !isNumber(v)
const has = (v, key) => isObject(v) && Object.hasOwn(v, key)
const get = (v, key) => has(v, key) ? v[key] : undefined
const size = v => Array.isArray(v) ? v.length : isObject(v) ? Object.keys(v).length : 0
const asString = v => v == null ? '' : typeof v === 'string' ? v : JSON.stringify(v)
const strings = v => Array.isArray(v) ? v.map(asString) : []
const asBool = v => isNumber(v) ? numberValue(v) !== 0 : v === true || (typeof v === 'string' && /^(1|true)$/i.test(v.trim()))
const asNumber = v => {
  const n = Number(numberValue(v))
  return Number.isFinite(n) ? n : 0
}

export function parseJsonValue(text) {
  checkLength(text.length)
  try {
    return JSON.parse(text, (_, value, context) =>
      Number.isInteger(value) && /[.eE]/.test(context?.source ?? '') ? new DoubleValue(value) : value)
  } catch {
    return undefined
  }
}

function pathKeys(path) {
  // Notation pointée, indices de tableau et pointeurs JSON (RFC 6901).
  if (path.startsWith('/')) return path.slice(1).split('/').map(k => k.replaceAll('~1','/').replaceAll('~0','~'))
  return path.replace(/^\$\.?/, '').replace(/\[(\d+)\]/g, '.$1').split('.').filter(Boolean)
}

function child(value, key) {
  if (Array.isArray(value)) return /^(0|[1-9]\d*)$/.test(key) ? value[key] : undefined
  return get(value, key)
}

function subNode(value, path) {
  if (has(value, path)) return value[path]
  return pathKeys(path).reduce(child, value)
}

function matching(value, path, expected) {
  const keys = pathKeys(path)
  let i = 0
  while (!Array.isArray(value) && i < keys.length) value = child(value, keys[i++])
  if (!Array.isArray(value)) return undefined
  const rest = keys.slice(i)
  return value.find(item => isObject(item) && numberValue(rest.reduce(child, item)) === expected)
}

function equal(a, b) {
  if (numberValue(a) === numberValue(b)) return true
  if (Array.isArray(a)) return Array.isArray(b) && a.length === b.length && a.every((v, i) => equal(v,b[i]))
  if (!isObject(a) || !isObject(b) || size(a) !== size(b)) return false
  return Object.keys(a).every(k => has(b,k) && equal(a[k],b[k]))
}

function array(value) {
  if (!Array.isArray(value)) throw Error(tr('Tableau JSON attendu.'))
  return value
}
function edit(value, index, count, ...items) {
  const out = [...array(value)]
  if (!Number.isInteger(index) || index < 0 || index + count > out.length)
    throw Error(tr('Indice de tableau JSON invalide.'))
  out.splice(index, count, ...items)
  return out
}
function integer(value, format) {
  const n = Math.trunc(value)
  if (!Number.isSafeInteger(n) || (format.startsWith('u') && n < 0) ||
      (format === 'int32' && (n < -2147483648 || n > 2147483647)) ||
      (format === 'uint32' && n > 4294967295)) throw Error(tr('Nombre hors plage.'))
  return n
}

// Les valeurs de MAP<STRING,MWG.InternalVariant> se sérialisent sans leur enveloppe de type.
export function jsonValue(value) {
  if (value instanceof Map) return Object.fromEntries([...value].map(([key, item]) => [key, jsonValue(item)]))
  if (value?.toJSON instanceof Function) return jsonValue(value.toJSON())
  return value
}

// Convention locale pour les valeurs composites dont Skyhigh ne précise pas la clé.
function sortJSONArray(text) {
  const values = array(parseJsonValue(text))
  const keyed = values.map(value => {
    const rank = value === null ? 0 : typeof value === 'boolean' ? 1 : isNumber(value) ? 2 :
      typeof value === 'string' ? 3 : Array.isArray(value) ? 4 : 5
    const key = rank >= 4 ? JSON.stringify(value) : numberValue(value)
    return { value, rank, key }
  })
  keyed.sort((a,b) => a.rank - b.rank || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0))
  const result = JSON.stringify(keyed.map(item => item.value))
  checkLength(result.length)
  return result
}

export function jsonAPI(trace) {
  function set(obj, key, value, format) {
    if (!isObject(obj)) throw Error(tr('Objet JSON attendu.'))
    if (format !== undefined) {
      if (format === 'double') value = new DoubleValue(value)
      else if (['int32', 'uint32', 'int64', 'uint64'].includes(format)) value = integer(value, format)
      else {
        trace(tr('Format numérique JSON inconnu · ') + format, undefined, 'warn')
        return {}
      }
    }
    return { ...obj, [key]: jsonValue(value) }
  }
  const append = (a,v) => [...array(a), v]
  return {
    GetType: v => v === null ? 'null' : Array.isArray(v) ? 'array' : isNumber(v) ? 'number' : typeof v,
    ArrayAppend: append,
    'MWG.SortJSONArray': sortJSONArray,
    'JSON.FromString': parseJsonValue,
    'JSON.FromStringIgnoreErrors': s => parseJsonValue(s) ?? null,
    'JSON.IsValid': s => parseJsonValue(s) !== undefined,
    'JSON.CreateEmptyArray': () => [],
    'JSON.CreateEmptyObject': () => ({}),
    'JSON.CreateNull': () => null,
    'JSON.FromBool': v => v,
    'JSON.FromNumber': v => v,
    'JSON.FromNumberVector': v => [...v],
    'JSON.FromStringVector': v => [...v],
    'JSON.AsString': asString,
    'JSON.AsBool': asBool,
    'JSON.AsDouble': asNumber,
    'JSON.AsNumber': asNumber,
    'JSON.AsInt64': v => integer(asNumber(v), 'int64'),
    'JSON.IsArray': Array.isArray,
    'JSON.IsBool': v => typeof v === 'boolean',
    'JSON.IsDouble': isDouble,
    'JSON.IsInt64': Number.isSafeInteger,
    'JSON.IsNull': v => v === null,
    'JSON.IsNumber': isNumber,
    'JSON.IsString': v => typeof v === 'string',
    'JSON.IsObject': isObject,
    'JSON.Empty': v => v == null || v === '' || ((isObject(v) || Array.isArray(v)) && size(v) === 0),
    'JSON.Equals': equal,
    'JSON.Keys': v => isObject(v) ? Object.keys(v) : [],
    'JSON.Size': size,
    'JSON.ArrayAppend': append,
    'JSON.ArrayInsertAt': (a,i,v) => edit(a,i,0,v),
    'JSON.ArrayRemove': (a,i) => edit(a,i,1),
    'JSON.ArrayReplaceAt': (a,i,v) => edit(a,i,1,v),
    'JSON.UnionArrays': (a,b) => [...array(a), ...array(b)],
    'JSON.At': (a,i) => Array.isArray(a) && Number.isInteger(i) ? a[i] : undefined,
    'JSON.ElementMatching': matching,
    'JSON.SubNode': subNode,
    'JSON.Set': set,
    'JSON.Get': get,
    'JSON.GetAsString': (obj,key) => asString(get(obj,key)),
    'JSON.GetAsStringVector': (obj,key) => strings(get(obj,key)),
    'JSON.GetAsNumber': (obj,key) => asNumber(get(obj,key)),
    'JSON.GetAsBool': (obj,key) => asBool(get(obj,key)),
    'JSON.HasMember': has,
    'JSON.Remove': (obj,key) => {
      if (!isObject(obj)) throw Error(tr('Objet JSON attendu.'))
      const copy = { ...obj }
      delete copy[key]
      return copy
    },
    'JSON.ToStringVector': strings,
    'JSON.ToFormattedString': (obj,indent) => JSON.stringify(obj,null,indent) ?? '',
  }
}
