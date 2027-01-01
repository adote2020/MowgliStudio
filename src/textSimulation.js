import { tr } from './i18n.js'

export function checkLength(size) {
  if (size > 100000) throw Error(tr('Valeur trop volumineuse.'))
}

// Les fonctions littérales ne donnent pas de sens spécial à $1, $& ou aux antislashs.
function substitute(text, needle, replacement, all) {
  if (!needle) return text
  const parts = []
  let from = 0, index = text.indexOf(needle)
  while (index >= 0) {
    parts.push(text.slice(from, index), replacement)
    from = index + needle.length
    if (!all) break
    index = text.indexOf(needle, from)
  }
  checkLength(text.length + parts.length / 2 * (replacement.length - needle.length))
  parts.push(text.slice(from))
  return parts.join('')
}

function replaceRange(text, start, count, replacement) {
  if (start < 0 || start > text.length) return text
  if (replacement === undefined) return text.slice(0, start) + count
  return text.slice(0, start) + replacement + (count < 0 ? '' : text.slice(start + count))
}

function findChar(text, characters, start, backwards) {
  // Les indices suivent les unités UTF-16 de Length, At et Slice.
  const set = new Set(characters.split(''))
  const offset = backwards ? Math.min(start, text.length - 1) : Math.max(0, start)
  for (let i = Math.trunc(offset); i >= 0 && i < text.length; i += backwards ? -1 : 1)
    if (set.has(text[i])) return i
  return -1
}

function trimChars(text, chars, left, right) {
  if (chars === undefined) return left && right ? text.trim() : left ? text.trimStart() : text.trimEnd()
  const set = new Set(chars), input = Array.from(text)
  let start = 0, end = input.length
  if (left) while (start < end && set.has(input[start])) start++
  if (right) while (end > start && set.has(input[end - 1])) end--
  return input.slice(start, end).join('')
}

const html = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }

// Estimation locale par mots fréquents. Aucun texte n'est transmis à un service distant.
const hints = {
  fr: 'bonjour salut merci je vous nous le la les des une un est ceci dans pour avec monde comment français',
  en: 'hello hi thanks thank you the this that is and with for how are world english',
  de: 'hallo danke guten tag der die das ein eine und ist mit wie welt deutsch',
  es: 'hola gracias el los las una este es para con por del mundo español',
  it: 'ciao grazie gli il che per con della mondo italiano',
  pt: 'olá obrigado uma para com dos você mundo português',
}
function textLanguage(text) {
  const words = new Set(text.toLowerCase().match(/\p{L}+/gu))
  let best = 0, language = ''
  for (const [code, terms] of Object.entries(hints)) {
    const score = terms.split(' ').filter(term => words.has(term)).length
    if (score > best) {
      best = score
      language = code
    } else if (score === best) language = ''
  }
  return language
}

// Les chaînes, les motifs et les types MIME partagent une représentation textuelle.
export const textVectors = {
  GetRange: (values, start, end) => values.slice(start, end),
  Insert: (values, item, index) => [...values.slice(0, index), item, ...values.slice(index)],
  IsDisjoined: (values, other) => {
    const set = new Set(other)
    return !values.some(value => set.has(value))
  },
  IsSubSet: (values, other) => {
    const set = new Set(other)
    return values.every(value => set.has(value))
  },
  Remove: (values, target, end) => {
    if (Array.isArray(target)) {
      const set = new Set(target)
      return values.filter(value => !set.has(value))
    }
    return values.filter((_, i) => i < target || i > (end ?? target))
  },
  Reverse: values => [...values].reverse(),
}

const fold = values => values.map(value => value.toLowerCase())
export const textAPI = {
  IsDisjoinedCaseInsensitive: (a, b) => textVectors.IsDisjoined(fold(a), fold(b)),
  IsSubSetCaseInsensitive: (a, b) => textVectors.IsSubSet(fold(a), fold(b)),
  OverlapsCaseInsensitive: (a, b) => !textVectors.IsDisjoined(fold(a), fold(b)),
  Slice: (text, start, count) => start < 0 ? '' :
    text.slice(start, count === undefined || count < 0 ? undefined : start + count),
  SubstringBetween: (text, left, right) => {
    const index = text.indexOf(left)
    if (index < 0) return ''
    const start = index + left.length, end = text.indexOf(right, start)
    return end < 0 ? '' : text.slice(start, end)
  },
  Insert: (text, position, value) => replaceRange(text, position, 0, value),
  Replace: replaceRange,
  Erase: (text, start, count = -1) => replaceRange(text, start, count, ''),
  EraseAll: (text, needle) => substitute(text, needle, '', true),
  ReplaceAll: (text, needle, replacement) => substitute(text, needle, replacement, true),
  ReplaceFirst: (text, needle, replacement) => substitute(text, needle, replacement, false),
  Trim: (s, chars) => trimChars(s, chars, true, true),
  TrimLeft: (s, chars) => trimChars(s, chars, true, false),
  TrimRight: (s, chars) => trimChars(s, chars, false, true),
  FindFirstOf: (text, chars, start = 0) => findChar(text, chars, start, false),
  FindLastOf: (text, chars, start = text.length) => findChar(text, chars, start, true),
  FindLast: (s, part, start) => s.lastIndexOf(part, start),
  ReverseFind: (s, start, part) => part === undefined ? s.lastIndexOf(start) : s.lastIndexOf(part, start),
  EscapeHTML: text => text.replace(/[&<>"']/g, c => html[c]),
  EscapeJSON: text => JSON.stringify(text).slice(1, -1),
  ToDataRef: text => text,
  TextLanguage: textLanguage,
  ToVolumeString: bytes => {
    const units = ['B', 'KB', 'MB', 'GB', 'TB', 'PB']
    let i = 0
    while (Math.abs(bytes) >= 1024 && i < units.length - 1) {
      bytes /= 1024
      i++
    }
    return Math.round(bytes) + ' ' + units[i]
  },
  'MWG.CRLFString': () => '\r\n',
  'MWG.LFString': () => '\n',
}
