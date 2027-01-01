import { lex } from './language.js'
import { tr } from './i18n.js'

export const indentSizes = [2, 4, 8]

function statementStarts(roots) {
  const starts = new Set()
  const pending = [roots]
  while (pending.length) {
    const body = pending.pop()
    for (const [i, node] of body.entries()) {
      if (i) starts.add(node.t.from)
      if (node.body) pending.push(node.body)
      if (node.kind === 'if') pending.push(node.yes, node.no)
    }
  }
  return starts
}

const matches = { '}': '{', ')': '(', ']': '[' }
const spacedBeforeParen = new Set(['IF', 'ON', 'NOT', 'AND', 'OR', 'IN', 'THEN', 'ELSE', 'DO', 'LOOP'])
const unaryAfter = new Set(['(', '[', '=', ':', ',', '+', '-', '*', '/', '<', '>', '<=', '>=', '==', '!=', 'LOOP'])

function space(left, right) {
  if (!left) return ''
  if (right.comment) return '  '
  if (left.v === '{' && right.v === '}') return ''
  if (right.v === ':') return ''
  if (right.v === '{' || left.v === '}') return ' '
  if (right.generic || left.openType || left.negative) return ''
  if (['.', ',', ')', ']'].includes(right.v) || ['.', '(', '['].includes(left.v)) return ''
  if (left.attributeEquals || right.attributeEquals) return ''
  if (right.v === '(' && !spacedBeforeParen.has(left.v) && /^[a-zA-Z_]\w*$/.test(left.v)) return ''
  return ' '
}

// Une modification par intervalle blanc pour conserver les sélections et points d’arrêt.
// Les positions sont celles du document CodeMirror, normalisé en LF.
export function formatChanges(program, size = 4) {
  const { source, lists, roots } = program
  const tokens = lex(source, lists, true)
  const starts = statementStarts(roots)
  const stack = []
  const changes = []
  const unit = ' '.repeat(indentSizes.includes(size) ? size : 4)
  const incomplete = () => { throw Error(tr('Formatage suspendu. Vérifiez les chaînes et les délimiteurs.')) }
  let previous, code, depth = 0, generic = 0
  function replace(from, to, insert) {
    if (source.slice(from, to) !== insert) changes.push({ from, to, insert })
  }
  for (const token of tokens) {
    const { v, from } = token
    const start = previous?.to ?? 0
    const gap = source.slice(start, from)
    const breaks = gap.split('\n').length - 1
    if (!v) {
      replace(start, from, '\n'.repeat(breaks))
      break
    }
    if (v.startsWith('"') && !/^"(?:\\.|[^"\\])*"$/.test(v)) incomplete()
    if (Object.hasOwn(matches, v)) {
      if (stack.pop() !== matches[v]) incomplete()
      if (v === '}') depth--
    }
    if (v === '<' && ['VECTOR', 'MAP'].includes(code?.v)) {
      generic++
      token.generic = token.openType = true
    } else if (v === '>' && generic) {
      generic--
      token.generic = true
    }
    token.negative = v === '-' && (!code || unaryAfter.has(code.v))
    token.attributeEquals = v === '=' && stack.at(-1) === '['
    const split = previous && !token.comment && (
      (previous.v === '{' && v !== '}') || (v === '}' && previous.v !== '{') ||
      (previous.v === '}' && v !== 'ELSE') || starts.has(from)
    )
    if (breaks || split) {
      const single = ['THEN', 'ELSE', 'DO'].includes(code?.v) && v !== '{' && v !== 'IF'
      const continuation = stack.length > depth || single ? 1 : 0
      replace(start, from, '\n'.repeat(breaks || 1) + unit.repeat(Math.min(80, depth + continuation)))
    } else {
      replace(start, from, space(previous, token))
    }
    if (['{', '(', '['].includes(v)) stack.push(v)
    if (v === '{') depth++
    previous = token
    if (!token.comment) code = token
  }
  if (stack.length || generic) incomplete()
  if (!changes.length) return changes

  // Les anciens ID de listes peuvent contenir des signes de ponctuation.
  // Refuser tout regroupement ou découpage accidentel d'un jeton.
  let at = 0, formatted = ''
  for (const change of changes) {
    formatted += source.slice(at, change.from) + change.insert
    at = change.to
  }
  const check = lex(formatted + source.slice(at), lists, true)
  if (check.length !== tokens.length || check.some((t, i) => t.v !== tokens[i].v))
    throw Error(tr('Formatage annulé pour préserver le sens du code.'))
  return changes
}
