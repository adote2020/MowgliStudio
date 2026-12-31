// Métadonnées propres au débogueur. Elles suivent l'instantané, sans modifier
// les valeurs renvoyées par le simulateur ou le format des projets.
export const writeLocations = new WeakMap()

export function variableKey(v) {
  if (v.property) return 'property:' + v.name
  return (v.connection ? 'connection:' : v.userDefined ? 'udv:' : 'var:') + v.name
}

export function variableText(v) {
  return v.type === 'STRING' ? JSON.stringify(v.value) : String(v.value)
}

export function isChanged(v, step) {
  if (v.property) return v.name === step.changedProperty
  if (v.connection) return v.name === step.changedConnection
  if (v.userDefined) return v.name === step.changedUserDefined
  return v.name === step.changed
}

export function watchName(key) {
  const name = key.slice(key.indexOf(':') + 1)
  if (key.startsWith('property:')) return 'MWG.GetPropertyValue(' + JSON.stringify(name) + ')'
  if (key.startsWith('udv:')) return 'MWG.UserDefinedVar(' + JSON.stringify(name) + ')'
  if (key.startsWith('connection:')) return 'MWG.ConnectionVariablesGet(' + JSON.stringify(name) + ')'
  return name
}

export function parseWatch(input) {
  const text = input.trim()
  if (/^[a-zA-Z_]\w*$/.test(text)) return 'var:' + text
  const match = /^MWG\.(UserDefinedVar|ConnectionVariablesGet|GetPropertyValue)\s*\(\s*("(?:\\.|[^"\\])*")\s*\)$/.exec(text)
  if (!match) return null
  try {
    const prefix = { UserDefinedVar: 'udv:', ConnectionVariablesGet: 'connection:', GetPropertyValue: 'property:' }
    return prefix[match[1]] + JSON.parse(match[2])
  } catch {
    return null
  }
}

export function restoreWatches(saved) {
  return Array.isArray(saved) ? [...new Set(saved.filter(key =>
    typeof key === 'string' && /^(var|udv|connection|property):/.test(key) && parseWatch(watchName(key)) === key))] : []
}

export function watchRows(keys, history, index) {
  const step = history?.[index]
  const at = i => new Map(history?.[i]?.vars.map(v => [variableKey(v), v]))
  const current = at(index)
  const previous = at(index - 1)
  // L'instantané de pause est pris juste après celui de la dernière écriture.
  const beforeWrite = step?.instruction ? at(index - 2) : previous
  return keys.map(key => {
    const variable = current.get(key)
    const before = variable && isChanged(variable, step) ? beforeWrite.get(key) : previous.get(key)
    const changed = !!step && (variable?.value !== before?.value || variable?.type !== before?.type)
    return { key, variable, before, changed }
  })
}

export function inlineValues(step, program) {
  const lines = new Map()
  if (!step || step.file !== program.file) return lines
  const used = new Set(program.references.filter(({ origin, t }) =>
    origin && program.line(t.from) === step.line).map(({ t }) => t.v))
  function add(line, v) {
    if (!lines.has(line)) lines.set(line, [])
    lines.get(line).push(v)
  }
  for (const v of step.vars) {
    const write = writeLocations.get(v)
    const line = write?.file === step.file ? write.line : null
    if (!v.userDefined && !v.connection && !v.property && used.has(v.name)) add(step.line, v)
    else if (line) add(line, v)
  }
  return lines
}
