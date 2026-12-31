import { tr } from './i18n.js'
import { keywords } from './catalog.js'
import { ROOT_POLICY, lex } from './language.js'

export function parentRoutines(program, row) {
  const routines = program.roots.filter((n) => n.kind === 'routine')
  return row.routine ? routines.filter((n) => n.name === row.routine) : routines
}

// CodeMirror et le parseur comptent les sauts de ligne comme un seul caractère.
export function includeEdit(source, routine, command) {
  if (!routine) {
    const prefix = source && !source.endsWith('\n') ? '\n' : ''
    return { from: source.length, to: source.length, insert: prefix + command + '\n' }
  }
  const { close, body, t } = routine
  const lineStart = (pos) => source.lastIndexOf('\n', pos - 1) + 1
  const indentation = (pos) => source.slice(lineStart(pos), pos).match(/^[ \t]*/)[0]
  const before = source.slice(lineStart(close), close)
  const base = indentation(t.from)
  const indent = body.map((n) => indentation(n.t.from)).find((s) => s.length > base.length) || base + '    '
  if (!before.trim()) {
    return { from: lineStart(close), to: lineStart(close), insert: indent + command + '\n' }
  }
  return {
    from: close - before.match(/[ \t]*$/)[0].length,
    to: close,
    insert: '\n' + indent + command + '\n' + base,
  }
}

export function applyEdit(program, change) {
  const { raw } = program
  const { from, to, insert } = change
  const eol = raw.match(/\r\n?|\n/)?.[0] || '\n'
  let start = from,
    end = to
  for (const match of raw.matchAll(/\r\n/g)) {
    if (match.index >= end) break
    if (match.index < start) start++
    end++
  }
  return raw.slice(0, start) + insert.replaceAll('\n', eol) + raw.slice(end)
}

export function prepareChild(programs, parentFile, routineName, draft) {
  const p = programs.get(parentFile)
  if (!p || parentFile === ROOT_POLICY) return { error: tr('Choisissez un fichier de règles.') }
  const routine = p.roots.find((n) => n.kind === 'routine' && n.name === routineName)
  if ((routineName && !routine) || (!p.valid && lex(p.source, p.lists).length > 1)) {
    return { error: tr('Corrigez les erreurs du fichier parent avant de créer une règle enfant.') }
  }
  if (!routine && p.roots.some((n) => n.kind === 'routine'))
    return { error: tr('Choisissez la routine parente.') }

  const plan = prepareRule(programs, draft)
  if (!plan.file) return plan
  const { name, label, file, code } = plan
  const command = 'INCLUDE "' + name + '"'
  const existing = p.invocations.find(
    (n) => n.kind === 'INCLUDE' && n.owner === (routineName || '') && [name, label, file].includes(n.x.value),
  )
  const change = existing ? null : includeEdit(p.source, routine, command)
  return {
    file,
    code,
    command: existing ? 'INCLUDE ' + JSON.stringify(existing.x.value) : command,
    change,
    parentSource: change ? applyEdit(p, change) : p.raw,
  }
}

// Une alerte pointe sur un INCLUDE déjà écrit. Ne jamais modifier sa position ou son parent.
export function prepareMissingChild(programs, row, indent = 4) {
  const parent = programs.get(row.file)
  if (!row.missing || row.ambiguous || !parent?.invocations.some(n =>
    n.kind === 'INCLUDE' && n.x.value === row.name && parent.line(n.t.from) === row.line))
    return { error: tr('Vérifiez la référence INCLUDE avant de créer la règle.') }
  const plan = prepareRule(programs, row.name)
  if (!plan.file) return plan
  const label = row.name === plan.file ? plan.name : row.name
  const todo = '// TODO ' + tr('Compléter la règle')
  const body = ' '.repeat(indent) + todo
  return {
    file: plan.file,
    code: ruleSource(plan.name, label, 'ANY', true, body),
    parentSource: parent.raw,
    cursor: { column: indent + 1, length: todo.length },
  }
}

function ruleSource(name, label, events, enabled, body) {
  const displayName = label === name ? '' : ', displayName=' + JSON.stringify(label)
  return `ROUTINE ${name} ON ${events} [enabled="${enabled}"${displayName}] {\n${body}\n}`
}

export function prepareRule(programs, draft, events = 'ANY', enabled = true) {
  const label = draft
    .trim()
    .replace(/\.mwg$/i, '')
    .trim()
  if (!draft) return { empty: true }
  const name = label
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[\s-]+/g, '_')
  if (!/^[A-Za-z]\w*$/.test(name) || keywords.includes(name)) {
    return { error: tr('Commencez par une lettre et utilisez un nom non réservé, sans caractères spéciaux.') }
  }
  const file = name + '.mwg'
  if (Array.from(programs.keys()).some((f) => f.toLowerCase() === file.toLowerCase())) {
    return { error: tr('Le fichier ') + file + tr(' existe déjà.') }
  }
  for (const other of programs.values()) {
    if (
      other.symbols.some(
        (s) => s.kind === 'routine' && (s.name === name || [name, label].includes(s.attributes.displayName)),
      )
    ) {
      return { error: tr('Une règle du projet utilise déjà ce nom.') }
    }
  }
  const code = ruleSource(name, label, events, enabled, '    ')
  return { name, label, file, code }
}
