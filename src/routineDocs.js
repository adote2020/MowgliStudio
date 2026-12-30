import { ROOT_POLICY, staticKey } from './language.js'
import { lookups } from './lists.js'
import { tr } from './i18n.js'

function details(program, routine) {
  const values = new Map()
  function record(label, value) {
    if (!values.has(label)) values.set(label, new Set())
    values.get(label).add(value)
  }
  const inside = t => t.from > routine.t.from && t.from < routine.close
  const argument = x => {
    const key = staticKey(x)
    return key === undefined
      ? program.source.slice(x.start ?? x.t.from, x.end ?? x.t.to).replace(/\s*\n\s*/g, ' ')
      : JSON.stringify(key)
  }
  for (const { t, origin, list } of program.references) {
    if (!inside(t)) continue
    if (list) record('Listes SSE', list.id)
    else if (origin.file === ROOT_POLICY) record('Root Policy', t.v)
    else if (origin.file && (origin.file !== program.file || origin.line)) record('Ruleset', t.v)
  }
  for (const setting of program.settings) {
    if (inside(setting)) record('Configuration', setting.config.id)
  }
  for (const call of program.calls) {
    if (!inside(call)) continue
    if (lookups.has(call.name) && call.args[0]) record('Listes SSE', argument(call.args[0]))
    if (call.name.startsWith('MWG.') && call.type === 'VOID') record('Actions possibles', call.name)
  }
  for (const invocation of program.invocations) {
    if (inside(invocation.t)) record(invocation.kind, argument(invocation.x))
  }
  const actions = []
  const pending = [...routine.body]
  while (pending.length) {
    const node = pending.pop()
    if (node.kind === 'if') pending.push(...node.yes, ...node.no)
    if (node.kind === 'loop') pending.push(...node.body)
    if (node.kind === 'EXIT' || node.kind === 'END') actions.push(node)
  }
  for (const node of actions.reverse())
    record('Actions possibles', node.kind === 'END' ? 'END(' + node.target + ')' : node.kind)
  return values
}

// Ne remplacer que le bloc balisé immédiatement au-dessus de la déclaration.
// Le texte rédigé par l'utilisateur (description et notes) est conservé.
function headerChange(program, routine) {
  const { source } = program
  const start = routine.t.from
  const line = source.lastIndexOf('\n', start - 1) + 1
  const prefix = source.slice(line, start)
  const inline = !!prefix.trim()
  const indent = inline ? '' : prefix
  const end = inline ? start : line
  let from = end
  const notes = []
  if (!inline) {
    let pos = end
    const previous = () => {
      const stop = pos - 1
      pos = source.lastIndexOf('\n', stop - 1) + 1
      return source.slice(pos, stop).trimStart()
    }
    if (pos && previous().trimEnd() === '// @endroutine') {
      while (pos) {
        const text = previous()
        if (!text.startsWith('//') && !text.startsWith('#')) break
        if (text.startsWith('// @routine ')) {
          from = pos
          break
        }
        if (!/^\/\/ @(triggers|enabled|displayName|prerun|rootPolicy|ruleset|lists|config|CALL|INCLUDE|actions)\b/.test(text))
          notes.unshift(text)
      }
      if (from === end) throw Error(tr('En-tête de documentation incomplet. Vérifiez les balises de la routine.'))
    }
  }
  const values = details(program, routine)
  const content = [
    '// @routine ' + routine.name,
    ...(notes.length ? notes : ['// Description ·']),
    '// @triggers ' + (routine.events.join(', ') || '()'),
    '// @enabled ' + (routine.attributes.enabled ?? 'true'),
  ]
  if (routine.attributes.displayName) content.push('// @displayName ' + JSON.stringify(routine.attributes.displayName))
  if (routine.attributes.prerun) content.push('// @prerun ' + routine.attributes.prerun)
  for (const [tag, label] of [
    ['rootPolicy', 'Root Policy'], ['ruleset', 'Ruleset'], ['lists', 'Listes SSE'],
    ['config', 'Configuration'], ['CALL', 'CALL'], ['INCLUDE', 'INCLUDE'], ['actions', 'Actions possibles'],
  ]) {
    const items = values.get(label)
    if (items) content.push('// @' + tag + ' ' + [...items].join(', '))
  }
  content.push('// @endroutine')
  // Même un attribut invalide contenant une séquence d'échappement reste dans le commentaire.
  const insert = (inline ? '\n' : '') + content.map(s => indent + s.replace(/[\r\n]/g, ' ')).join('\n') + '\n'
  if (source.slice(from, end) !== insert) return { from, to: end, insert }
}

export function documentationChanges(program, { all, name, position } = {}) {
  const routines = program.roots.filter(n => n.kind === 'routine')
  if (program.file === ROOT_POLICY || !routines.length)
    throw Error(tr('Aucune déclaration ROUTINE complète à documenter.'))
  const targets = all ? routines : routines.filter(r => {
    if (name) return r.name === name
    if (routines.length === 1 || (position >= r.t.from && position <= r.close + 1)) return true
    if (position == null || position > r.t.from) return false
    const prefix = program.source.slice(0, r.t.from)
    const first = prefix.lastIndexOf('// @routine ')
    return first >= 0 && position >= first && prefix.trimEnd().endsWith('// @endroutine') &&
      prefix.slice(first).trimEnd().split('\n').every(line => /^\s*(?:\/\/|#)/.test(line))
  })
  if (!targets.length) throw Error(tr('Placez le curseur dans la routine à documenter.'))
  return targets.map(r => headerChange(program, r)).filter(Boolean)
}
