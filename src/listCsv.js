import { tr } from './i18n.js'
import { catalogValidator, parseValue } from './lists.js'

export const separators = { 'Point-virgule (;)': ';', 'Virgule (,)': ',', Tabulation: '\t' }
const columns = (kind) => (kind === 'MAP' ? ['Clé', 'Valeur'] : ['Valeur'])

function encodeCell(value) {
  const text = String(value)
  return /[",;\t\r\n]|^\s|\s$/.test(text) ? '"' + text.replaceAll('"', '""') + '"' : text
}

export function exportCsv(list) {
  const rows = list.kind === 'MAP' ? list.values : list.values.map((v) => [v])
  return (
    '\uFEFF' + [columns(list.kind), ...rows].map((row) => row.map(encodeCell).join(';')).join('\r\n') + '\r\n'
  )
}

export function detectSeparator(text) {
  let quoted = false
  let started = false
  for (const c of text.replace(/^\uFEFF/, '')) {
    if (c === '"') quoted = !quoted
    if (!quoted && /[;,\t]/.test(c)) return c
    if (!quoted && started && /[\r\n]/.test(c)) break
    if (!/\s/.test(c)) started = true
  }
  return ';'
}

// Enregistrer la ligne physique de départ même pour une cellule citée sur plusieurs lignes.
function readRows(text, separator) {
  if (!Object.values(separators).includes(separator)) throw Error(tr('Séparateur CSV inconnu.'))
  const source = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
  if (source.includes('\0')) throw Error(tr('Fichier illisible. Sélectionnez un CSV encodé en UTF-8.'))
  const rows = []
  let row = [],
    cell = '',
    quoted = false,
    closed = false,
    line = 1,
    start = 1
  for (let i = 0; i <= source.length; i++) {
    const ch = source[i]
    if (quoted) {
      if (ch === undefined) throw Error(tr('Ligne ') + start + tr(' · guillemet non fermé.'))
      if (ch === '"') {
        if (source[i + 1] === '"') {
          cell += '"'
          i++
        } else {
          quoted = false
          closed = true
        }
      } else {
        if (ch === '\n') line++
        cell += ch
      }
      continue
    }
    if (ch === undefined || ch === '\n' || ch === separator) {
      if (ch === separator) row.push(cell)
      else {
        if (row.length || cell.trim() || closed) rows.push({ line: start, fields: [...row, cell] })
        row = []
        start = ++line
      }
      cell = ''
      closed = false
    } else if (closed) throw Error(tr('Ligne ') + line + tr(' · caractère inattendu après le guillemet fermant.'))
    else if (ch === '"') {
      if (cell.length) throw Error(tr('Ligne ') + line + tr(' · guillemet inattendu dans un champ non délimité.'))
      quoted = true
    } else cell += ch
  }
  return rows
}

function headerType(fields) {
  if (!fields) return null
  const names = fields.map((s) => s.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu, ''))
  const isValue = (s) => ['value', 'valeur'].includes(s)
  if (names.length === 2 && ['cle', 'key'].includes(names[0]) && isValue(names[1])) return 'MAP'
  if (names.length === 1 && isValue(names[0])) return 'SIMPLE'
  return null
}

export function inspectCsv(text, separator = detectSeparator(text)) {
  const rows = readRows(text, separator)
  if (!rows.length) throw Error(tr('Le fichier CSV est vide.'))
  return { rows, header: headerType(rows[0].fields), separator }
}

// Aucune écriture dans le brouillon ou le stockage tant que toutes les entrées ne sont pas valides.
export function prepareImport(csv, draft, { header = !!csv.header, append = false } = {}) {
  const map = draft.kind === 'MAP'
  const width = map ? 2 : 1
  const data = csv.rows.slice(header ? 1 : 0)
  if (!data.length) throw Error(tr('Aucune donnée à importer. Vérifiez la présence de l’en-tête.'))
  const seen = new Set()
  const pairs = append && map ? draft.pairs.filter(([k, v]) => k || v) : []
  for (const [k] of pairs) {
    if (!k.trim() || seen.has(k))
      throw Error(tr('Corrigez les clés du dictionnaire avant de compléter cette MAP.'))
    seen.add(k)
  }
  const lines = append && !map && draft.content ? [draft.content.replace(/\n+$/, '')] : []
  const existing = lines.length ? lines[0].split('\n').map((line) => line.trim()) : []
  const validate = catalogValidator(draft.kind, existing)
  if (validate) existing.forEach(validate)
  for (const [index, { line, fields }] of csv.rows.entries()) {
    const fail = (reason) => {
      throw Error(tr('Ligne ') + line + ' · ' + reason)
    }
    if (fields.length !== width)
      fail(
        map
          ? tr('Deux colonnes attendues (clé et valeur).')
          : tr('Une seule colonne attendue pour ') + draft.kind + '.',
      )
    if (header && index === 0) continue
    const [key, value] = fields
    if (!key.trim()) fail(map ? tr('Clé manquante.') : tr('Valeur vide.'))
    if (map) {
      if (seen.has(key)) fail(tr('Clé en double « ') + key + ' ».')
      seen.add(key)
      pairs.push([key, value])
    } else {
      if (key.includes('\n')) fail(tr('Une entrée de liste simple doit tenir sur une seule ligne.'))
      try {
        if (validate) validate(key.trim())
        else parseValue(draft.kind, draft.kind === 'STRING' ? key : key.trim())
      } catch (e) {
        fail(e.message)
      }
      lines.push(validate ? key.trim() : key)
    }
  }
  const changes = map ? { pairs } : { content: lines.join('\n') }
  if (draft.kind === 'MediaType' && !append) changes.mediaKeys = undefined
  return {
    changes,
    count: data.length,
    preview: data.slice(0, 5),
    columns: columns(draft.kind),
  }
}
