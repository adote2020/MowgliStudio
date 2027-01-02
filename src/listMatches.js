import { glob } from './regexSimulation.js'
import { inRange } from './lists.js'
import { RE2JS } from 're2js'

// Contrairement aux expressions régulières, les autres métacaractères restent littéraux.
export function wildcard(pattern, value) {
  if (!/[?*]/.test(pattern)) return pattern === value
  return RE2JS.compile(glob(pattern, false)).matches(value)
}

// Sous-ensemble local de SmartMatch. La validation parcourt aussi les branches non retenues.
function expression(source, test) {
  if (typeof source !== 'string' || source.length > 8192) return
  const tokens = source.match(/"[^"]*"|[()]|[^\s()"]+|"/g) ?? []
  let i = 0
  const at = op => tokens[i]?.toUpperCase() === op
  function atom(depth) {
    if (depth > 64 || !tokens[i] || at('AND') || at('OR') || at(')')) return
    const token = tokens[i++]
    if (token === '(') {
      const result = any(depth + 1)
      if (tokens[i++] === ')') return result
      return
    }
    if (token.toUpperCase() === 'NOT') {
      const result = atom(depth + 1)
      return result === undefined ? undefined : !result
    }
    const pattern = token.startsWith('"') ? token.slice(1, -1) : token
    if (pattern.trim() && !/[\x00-\x1f]/.test(pattern)) return test(pattern)
  }
  function all(depth) {
    let result = atom(depth)
    while (at('AND')) {
      i++
      const next = atom(depth)
      if (next === undefined || result === undefined) return
      result = result && next
    }
    return result
  }
  function any(depth) {
    let result = all(depth)
    while (at('OR')) {
      i++
      const next = all(depth)
      if (next === undefined || result === undefined) return
      result = result || next
    }
    return result
  }
  const result = any(0)
  return i === tokens.length ? result : undefined
}

export const validSmartMatch = source => expression(source, () => true) !== undefined

export function smartEntry(url, patterns) {
  return [patterns].flat().find(pattern => expression(pattern, p => {
    const target = p.includes('://') ? url.href : p.includes('/') ? url.host + url.pathname + url.search : url.hostname
    return wildcard(p, target)
  }))
}

export function listSearchAPI(record) {
  const lower = text => text.toLowerCase()
  function find(name, values, target, offset, fold) {
    if (typeof values === 'string') {
      const text = offset === undefined ? target : offset
      return (fold ? lower(values) : values).indexOf(fold ? lower(text) : text, offset === undefined ? 0 : target)
    }
    const key = fold ? lower(target) : target
    const i = fold ? values.findIndex(v => lower(v) === key) : values.indexOf(key)
    record(name, values[i])
    return i
  }
  function overlaps(name, a, b, fold) {
    const targets = new Set(fold ? b.map(lower) : b)
    const index = a.findIndex(v => targets.has(fold ? lower(v) : v))
    record(name, a[index])
    return index >= 0
  }
  return {
    Contains: (a, b) => find('Contains', a, b) >= 0,
    ContainsCaseInsensitive: (a, b) => find('ContainsCaseInsensitive', a, b, undefined, true) >= 0,
    Find: (a, b, c) => find('Find', a, b, c),
    FindCaseInsensitive: (a, b, c) => find('FindCaseInsensitive', a, b, c, true),
    Overlaps: (a, b) => overlaps('Overlaps', a, b),
    OverlapsCaseInsensitive: (a, b) => overlaps('OverlapsCaseInsensitive', a, b, true),
    HasKey: (map, key) => {
      const found = map.has(key)
      record('HasKey', found ? key : undefined)
      return found
    },
    'Net.IsInRangeList': (ip, ranges) => {
      const range = ranges.find(r => inRange(ip, r))
      record('Net.IsInRangeList', range)
      return range !== undefined
    },
  }
}

// Chaque état du débogueur conserve la correspondance de son étape, même après un CALL.
export function matchContext(probing, display) {
  let last, cached, stored
  const cache = new Map(), rules = new Map()
  function record(operation, element, mapped) {
    if (probing()) return
    last = { operation, matched: element !== undefined, element: element === undefined ? '' : display(element), mapped }
  }
  function remember(matched, list) {
    if (!probing()) {
      cached = { ...(matched && last?.matched ? last : { element: '', matched }), list }
      cache.set(list, cached)
    }
    return matched
  }
  function store(rule) {
    if (probing()) return
    stored = { rule, entries: [...cache.values()] }
    rules.set(rule, stored)
    cache.clear()
    cached = undefined
  }
  return {
    record, remember, store,
    read: () => last?.element ?? '',
    snapshot: () => last || cached || stored ? { last, cached, stored } : undefined,
    result: () => ({ last, cached: [...cache.values()], stored: [...rules.values()] }),
  }
}
