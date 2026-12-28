import { includeEdit, applyEdit } from './childRule.js'
import { lex } from './language.js'

// Une occurrence précise, et non le nom du fichier, identifie le lien à modifier.
function statement({ parent, instruction: n }) {
  if (!parent.node.body.includes(n))
    throw Error('Déplacez cet INCLUDE dans le code pour préserver la condition ou la boucle.')
  const source = parent.program.source
  const start = source.lastIndexOf('\n', n.t.from - 1) + 1
  const next = source.indexOf('\n', n.x.end)
  const end = next < 0 ? source.length : next
  const indent = source.slice(start, n.t.from)
  const tail = source.slice(n.x.end, end)
  const full = !indent.trim() && /^\s*(?:\/\/|#|$)/.test(tail)
  return { start, end, indent, full, n, source, comment: full ? tail.trimEnd() : '' }
}

function remove(link, keepComment) {
  const { start, end, source, n, full, comment } = statement(link)
  if (keepComment && comment)
    return { from: n.t.from, to: n.x.end + comment.length - comment.trimStart().length, insert: '' }
  const from = full ? start : n.t.from
  const to = full ? Math.min(source.length, end + 1) : n.x.end
  return { from, to, insert: '' }
}

function beside(link, position, command) {
  const { start, end, indent, n, full, source } = statement(link)
  const before = position === 'before'
  if (full) {
    const from = before ? start : end
    const text = indent + command
    return { from, to: from, insert: before ? text + '\n' : '\n' + text }
  }
  const from = before ? n.t.from : n.x.end
  const insert = before ? command + '\n' + source.slice(start).match(/^[ \t]*/)[0] : ' ' + command + '\n'
  return { from, to: from, insert }
}

function reachable(edges, source, destination) {
  const todo = [source],
    seen = new Set()
  while (todo.length) {
    const rule = todo.pop()
    if (rule === destination) return true
    if (seen.has(rule)) continue
    seen.add(rule)
    for (const { child } of edges.get(rule) || []) if (child.node) todo.push(child)
  }
  return false
}

function validParent(target) {
  const p = target.program
  if (!p.valid && lex(p.source, p.lists).length > 1)
    throw Error('Corrigez les erreurs de ' + p.file + ' avant le déplacement.')
}

function orderRoot(files, file, anchor, position) {
  if (file === anchor)
    throw Error('Dans un même fichier, l’ordre des routines racines suit leurs déclarations.')
  const names = Object.keys(files).filter((f) => f !== file)
  const index = anchor ? names.indexOf(anchor) + Number(position === 'after') : names.length
  names.splice(index, 0, file)
  return Object.fromEntries(names.map((name) => [name, files[name]]))
}

// Préparer toutes les modifications avant de toucher au stockage ou à CodeMirror.
export function moveRule(files, includes, row, anchor, position) {
  if (!row?.target || (position !== 'root' && !anchor?.target)) throw Error('Règle introuvable.')
  if (row === anchor) return files
  if (row.ambiguous || (position === 'inside' && anchor.ambiguous))
    throw Error('Ce fichier regroupe plusieurs routines. Précisez le lien INCLUDE dans le code.')
  const { edges, lookup } = includes
  const old = row.incoming
  const dest = position === 'root' ? null : position === 'inside' ? anchor.target : anchor.incoming?.parent
  const edits = new Map()
  function edit(program, change) {
    if (program.raw !== files[program.file]) throw Error('Le projet a changé. Recommencez le déplacement.')
    if (!edits.has(program)) edits.set(program, [])
    edits.get(program).push(change)
  }
  if (old) {
    validParent(old.parent)
    edit(old.parent.program, remove(old, !dest))
  }
  if (dest) {
    validParent(dest)
    if (reachable(edges, row.target, dest)) throw Error('Déplacement impossible : inclusion circulaire.')
    const siblings = edges.get(dest) || []
    if (siblings.some((e) => e.child === row.target && e.n !== old?.instruction))
      throw Error('Cette règle est déjà incluse dans ce parent.')
    if (old?.parent === dest) {
      const current = siblings.findIndex((e) => e.n === old.instruction)
      const idx =
        position === 'inside'
          ? siblings.length
          : siblings.findIndex((e) => e.n === anchor.incoming.instruction) + Number(position === 'after')
      if (idx === current || idx === current + 1) return files
    }
    const names = [old?.instruction.x.value, row.target.node.name, row.file]
    const name = names.find((v) => v && lookup(v, dest.program) === row.target)
    if (!name) throw Error('Le nom de cette règle est ambigu dans la destination.')
    const command = 'INCLUDE ' + JSON.stringify(name) + (old ? statement(old).comment : '')
    const change =
      position === 'inside'
        ? includeEdit(dest.program.source, dest.node.kind === 'routine' ? dest.node : null, command)
        : beside(anchor.incoming, position, command)
    edit(dest.program, change)
  } else {
    for (const links of edges.values()) {
      if (links.some((e) => e.child === row.target && e.n !== old?.instruction))
        throw Error('Cette règle est encore incluse dans un autre parent.')
    }
  }

  let next = { ...files }
  for (const [program, changes] of edits) {
    let raw = program.raw
    for (const change of changes.sort((a, b) => b.from - a.from)) raw = applyEdit({ raw }, change)
    next[program.file] = raw
  }
  if (!dest) next = orderRoot(next, row.file, anchor?.file, position)
  return next
}
