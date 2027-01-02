import { tr } from './i18n.js'
import { lex } from './language.js'

// MOWGLI encode les caractères de contrôle en \xNN.
const quoteKey = (name) => '"' + name.replace(/["\\\x00-\x1f]/g, (ch) =>
  ch === '"' || ch === '\\' ? '\\' + ch : '\\x' + ch.charCodeAt(0).toString(16).padStart(2, '0'),
) + '"'

export function completeUserDefined(context, before, project) {
  const match = /\bMWG\s*\.\s*(GetPropertyValueWithConfig\s*\(\s*[\w.]+(?:\(\))?\s*,|(?:UserDefinedVar|ConnectionVariables(?:Get|Have|Remove)|GetPropertyValue|Get(?:Boolean|Number|String)Property)\s*\()\s*(?:"((?:[^"\\\n]|\\.)*)|([\w.-]*))$/.exec(before)
  if (!match) return null

  // Ne pas activer les suggestions sur du code cité dans une chaîne ou un commentaire.
  const start = before.lastIndexOf('\n', match.index) + 1
  const head = lex(before.slice(start, match.index + 3))
  if (head.at(-2)?.v !== 'MWG' || head.at(-2).from !== match.index - start) return null

  const [, reader, quotedPrefix, barePrefix] = match
  const quoted = quotedPrefix !== undefined
  const prefix = quotedPrefix ?? barePrefix
  const from = context.pos - prefix.length - Number(quoted)
  const rest = context.state.sliceDoc(context.pos, context.state.doc.lineAt(context.pos).to)
  // Remplacer toute la clé, même si le curseur est au milieu de guillemets déjà appariés.
  const suffix = quoted ? /^(?:[^"\\\n]|\\.)*"/.exec(rest) : /^(?:"(?:[^"\\\n]|\\.)*"|[\w.-]*)/.exec(rest)
  const to = context.pos + (suffix?.[0].length ?? 0)
  const query = prefix.toLowerCase()
  const options = []
  const refs = reader.startsWith('Get') ? project.propertyRefs()
    : reader.startsWith('UserDefinedVar') ? project.userDefinedRefs() : project.connectionRefs()
  for (const [name, writes] of refs) {
    const apply = quoteKey(name)
    if (!name.toLowerCase().includes(query) && !apply.slice(1, -1).toLowerCase().includes(query)) continue
    const origins = writes.map(({ type, file, line }) => type + ' · ' + file + tr(' · L. ') + line)
    options.push({
      label: name,
      type: 'variable',
      detail: origins[0] + (origins.length > 1 ? ' (+' + (origins.length - 1) + ')' : ''),
      info: origins.length > 1 ? origins.join('\n') : undefined,
      apply,
    })
  }
  if (!options.length) return null
  options.sort((a, b) => a.label.localeCompare(b.label))
  return { from, to, options, filter: false }
}
