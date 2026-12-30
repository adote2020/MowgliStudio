import { lex } from './language.js'

export const todoTags = ['TODO', 'FIXME', 'BUG', 'HACK', 'NOTE']
const marker = new RegExp('(?<![\\p{L}\\p{M}\\p{N}_])(' + todoTags.join('|') + ')(?![\\p{L}\\p{M}\\p{N}_])', 'giu')

export function fileTodos(file, raw) {
  const source = raw.replace(/\r\n?/g, '\n')
  const rows = []
  let line = 1, lineStart = 0, pos = 0
  for (const token of lex(source, [], true)) {
    if (!token.comment || /^\/\/ @(routine|displayName|lists|CALL|INCLUDE|rootPolicy|ruleset)\b/.test(token.v)) continue
    const hits = [...token.v.matchAll(marker)]
    if (!hits.length) continue
    for (; pos < token.from; pos++) {
      if (source[pos] === '\n') {
        line++
        lineStart = pos + 1
      }
    }
    for (const [i, hit] of hits.entries()) {
      const from = token.from + hit.index
      const text = token.v.slice(hit.index + hit[0].length, hits[i + 1]?.index).replace(/^[\s:–-]+/, '').trimEnd()
      rows.push({ file, line, column: from - lineStart + 1, from, to: from + hit[0].length, tag: hit[0].toUpperCase(), text })
    }
  }
  return rows
}
