import { analyzeProject, ROOT_POLICY, staticKey } from './language.js'
import { listIDs, lookups } from './lists.js'
import { index } from './catalog.js'

const temporary = new Map([
  ['MWG.SetUserDefinedVar', ['user', true]],
  ['MWG.UserDefinedVar', ['user', false]],
  ['MWG.SetPropertyValue', ['property', true]],
  ['MWG.SetPropertyLongValue', ['property', true]],
  ['MWG.GetPropertyValueWithConfig', ['property', false]],
  ['MWG.GetPropertyValue', ['property', false]],
  ['MWG.GetBooleanProperty', ['property', false]],
  ['MWG.GetNumberProperty', ['property', false]],
  ['MWG.GetStringProperty', ['property', false]],
  ['MWG.ConnectionVariablesAdd', ['connection', true]],
  ['MWG.ConnectionVariablesGet', ['connection', false]],
  ['MWG.ConnectionVariablesHave', ['connection', false]],
  ['MWG.ConnectionVariablesRemove', ['connection', false]],
])

function location(file, source, from, to, line) {
  const start = from ? source.lastIndexOf('\n', from - 1) + 1 : 0
  const stop = source.indexOf('\n', from)
  const left = Math.max(start, from - 32)
  const right = Math.min(stop < 0 ? source.length : stop, from + 120)
  return {
    file, line, column: from - start + 1, from, to,
    before: (left > start ? '…' : '') + source.slice(left, from).trimStart(),
    match: source.slice(from, Math.min(to, right)),
    after: source.slice(Math.min(to, right), right),
  }
}

// Index à la demande. Les différents Rulesets partagent le cache de syntaxe,
// mais chacun conserve ses propres déclarations visibles et son ordre.
export function symbolAt({ files, file, lists = [], configs, groups = [], activeGroup, cache = new Map() }, pos) {
  const base = analyzeProject(files, file, lists, cache, configs)
  const symbols = new Map()
  const policy = base.policy ?? base
  const ids = new Map(lists.flatMap(l => listIDs(l).map(id => [id, l])))
  const names = new Map(lists.map(l => [l.name, l]))
  let selected
  function symbol(kind, name, ...scope) {
    const key = JSON.stringify([kind, name, ...scope])
    if (!symbols.has(key)) symbols.set(key, { kind, name, rows: [] })
    return symbols.get(key)
  }
  function variable(name, origin) {
    return origin.file === ROOT_POLICY ? symbol('global', name) : symbol('variable', name, origin.file, origin.from)
  }
  function routine(p, node) {
    return symbol('routine', node.name, p.file, node.t.from)
  }
  function scan(p, layout, group) {
    function add(item, token, definition = false, begin = token.from) {
      item.rows.push({ p, from: token.from, to: token.to, definition, group })
      if (p.file !== file || pos < begin || pos > token.to) return
      const rank = Number(group === activeGroup?.name) * 2 + Number(pos < token.to)
      if (!selected || rank > selected.rank) selected = { item, rank }
    }
    for (const s of p.symbols) {
      if (s.kind === 'routine') add(routine(p, s), s.nameToken, true, s.t.from)
      else add(variable(s.name, { file: p.file, from: s.nameToken.from }), s.nameToken, true)
    }
    for (const { t, origin, list } of p.references)
      add(list ? symbol('list', list.id) : variable(t.v, origin), t)
    for (const setting of p.settings) add(symbol('config', setting.config.id), setting)
    for (const n of p.invocations) {
      const name = staticKey(n.x)
      if (!name) continue
      const target = n.kind === 'CALL' ? layout.resolveRoutine(name, p, true) : layout.includes.targets.get(n)
      if (!target?.node) continue
      const item = routine(target.program, target.node)
      if (!target.node.nameToken && !item.rows.length) {
        const child = target.program
        item.rows.push({ p: child, from: 0, to: 0, definition: true, group })
      }
      add(item, { from: n.x.start ?? n.x.t.from, to: n.x.end }, false, n.t.from)
    }
    for (const call of p.calls) {
      if (index.has(call.name)) add(symbol('catalog', call.name), { from: call.from, to: call.nameEnd })
      const key = call.args[call.name === 'MWG.GetPropertyValueWithConfig' ? 1 : 0]
      const lookup = lookups.get(call.name)
      const temp = temporary.get(call.name)
      if (!key || !(lookup || temp)) continue
      const name = staticKey(key)
      if (!name) continue
      const range = { from: key.start ?? key.t.from, to: key.end ?? key.t.to }
      if (temp) add(symbol(temp[0], name), range, temp[1])
      else {
        const list = (lookup.field === 'id' ? ids : names).get(name)
        if (list) add(symbol('list', list.id), range)
      }
    }
  }
  if (policy.file === ROOT_POLICY) scan(policy, base)
  const scoped = new Set()
  for (const group of groups) {
    if (!group.members.length) continue
    const layout = analyzeProject(files, null, lists, cache, configs, group)
    for (const p of layout.programs) {
      if (!p.bindings) continue
      scoped.add(p.file)
      scan(p, layout, group.name)
    }
  }
  for (const p of base.programs) if (!scoped.has(p.file)) scan(p, base)
  if (!selected) return null
  const item = selected.item
  // Une règle partagée ne doit apparaître qu'une fois par occurrence.
  const unique = new Map()
  for (const row of item.rows) {
    const key = JSON.stringify([row.p.file, row.from])
    if (!unique.has(key) || row.group === activeGroup?.name) unique.set(key, row)
  }
  item.rows = [...unique.values()].map(({ p, from, to, definition, group }) => ({
    ...location(p.file, p.source, from, to, p.line(from)), definition, group,
  })).sort((a, b) => Number(b.definition) - Number(a.definition) ||
    a.file.localeCompare(b.file) || a.from - b.from)
  return item
}

export function searchProject(files, query, { matchCase, wholeWord, limit = 200 } = {}) {
  const rows = []
  if (!query) return { rows, more: false }
  const literal = query.replace(/[.*+?^\x24{}()|[\]\\]/g, '\\$&')
  const word = '[\\p{L}\\p{M}\\p{N}_]'
  const pattern = new RegExp(wholeWord ? '(?<!' + word + ')' + literal + '(?!' + word + ')' : literal,
    matchCase ? 'gu' : 'giu')
  for (const [file, raw] of Object.entries(files)) {
    const source = raw.replace(/\r\n?/g, '\n')
    let line = 1, at = 0
    for (const hit of source.matchAll(pattern)) {
      if (rows.length === limit) return { rows, more: true }
      for (; at < hit.index; at++) if (source[at] === '\n') line++
      rows.push(location(file, source, hit.index, hit.index + hit[0].length, line))
    }
  }
  return { rows, more: false }
}
