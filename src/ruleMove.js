import { tr } from './i18n.js'
import { includeEdit, applyEdit } from './childRule.js'
import { lex } from './language.js'

// Une occurrence précise, et non le nom du fichier, identifie le lien à modifier.
function statement({ parent, instruction: n }) {
  if (!parent.node.body.includes(n))
    throw Error(tr('Déplacez cet INCLUDE dans le code pour préserver la condition ou la boucle.'))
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

function validParent(target, group, validInGroup) {
  const p = target.program
  if (!p.valid && lex(p.source, p.lists).length > 1 && !(group && validInGroup?.(p.file, group)))
    throw Error(tr('Corrigez les erreurs de ') + p.file + tr(' avant le déplacement.'))
}

function insertAt(order, file, anchor, position) {
  if (file === anchor)
    throw Error(tr('Dans un même fichier, l’ordre des routines racines suit leurs déclarations.'))
  if (anchor && !order.includes(anchor)) throw Error(tr('La destination a changé. Recommencez le déplacement.'))
  const names = order.filter((f) => f !== file)
  const index = anchor ? names.indexOf(anchor) + Number(position === 'after') : names.length
  names.splice(index, 0, file)
  return names.length === order.length && names.every((name, i) => name === order[i]) ? order : names
}

function orderRoot(files, file, anchor, position) {
  const order = Object.keys(files)
  const names = insertAt(order, file, anchor, position)
  if (names === order) return files
  return Object.fromEntries(names.map((name) => [name, files[name]]))
}

// Préparer toutes les modifications avant de toucher au stockage ou à CodeMirror.
export function moveRule(files, includes, row, anchor, position, options = {}) {
  if (!row?.target || (position !== 'root' && !anchor?.target)) throw Error(tr('Règle introuvable.'))
  if (row === anchor) return files
  if (row.ambiguous || (position === 'inside' && anchor.ambiguous))
    throw Error(tr('Ce fichier regroupe plusieurs routines. Précisez le lien INCLUDE dans le code.'))
  const { edges, lookup } = includes
  const old = row.incoming
  const dest = position === 'root' ? null : position === 'inside' ? anchor.target : anchor.incoming?.parent
  const edits = new Map()
  function edit(program, change) {
    if (program.raw !== files[program.file]) throw Error(tr('Le projet a changé. Recommencez le déplacement.'))
    if (!edits.has(program)) edits.set(program, [])
    edits.get(program).push(change)
  }
  if (old) {
    validParent(old.parent, options.from, options.validInGroup)
    edit(old.parent.program, remove(old, !dest))
  }
  if (dest) {
    validParent(dest, options.to, options.validInGroup)
    if (reachable(edges, row.target, dest)) throw Error(tr('Déplacement impossible : inclusion circulaire.'))
    const siblings = edges.get(dest) || []
    if (siblings.some((e) => e.child === row.target && e.n !== old?.instruction))
      throw Error(tr('Cette règle est déjà incluse dans ce parent.'))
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
    if (!name) throw Error(tr('Le nom de cette règle est ambigu dans la destination.'))
    const command = 'INCLUDE ' + JSON.stringify(name) + (old ? statement(old).comment : '')
    const change =
      position === 'inside'
        ? includeEdit(dest.program.source, dest.node.kind === 'routine' ? dest.node : null, command)
        : beside(anchor.incoming, position, command)
    edit(dest.program, change)
  } else {
    for (const links of edges.values()) {
      if (links.some((e) => e.child === row.target && e.n !== old?.instruction))
        throw Error(tr('Cette règle est encore incluse dans un autre parent.'))
    }
  }

  let next = edits.size ? { ...files } : files
  for (const [program, changes] of edits) {
    let raw = program.raw
    for (const change of changes.sort((a, b) => b.from - a.from)) raw = applyEdit({ raw }, change)
    next[program.file] = raw
  }
  if (!dest && !options.to) next = orderRoot(next, row.file, anchor?.file, position)
  return next
}

// L’ordre des fichiers régit Standalone Rule, celui des membres régit chaque Ruleset.
// Seuls les changements de parent et d’ordre des enfants réécrivent les INCLUDE.
export function moveExplorerRule(files, groups, includes, source, destination, position, validInGroup) {
  const { row, group: from } = source
  const { row: anchor, group: to } = destination
  if (!row?.target || (position !== 'root' && !anchor?.target)) throw Error(tr('Règle introuvable.'))
  if (row === anchor && from === to) return { files, groups }
  const file = row.file
  const root = position === 'root' || (position !== 'inside' && !anchor.incoming)
  if ((from && !groups.includes(from)) || (to && !groups.includes(to)))
    throw Error(tr('Le Ruleset a changé. Recommencez le déplacement.'))
  if (row === anchor) throw Error(tr('Cette règle est déjà présente dans les deux Rulesets.'))
  if (root && from !== to && to?.members.includes(file) && !row.incoming)
    throw Error(tr('Cette règle appartient déjà au Ruleset « ') + to.name + ' ».')
  const otherRoot = includes.roots.some((r) => r !== row && r.file === file)
  if (row.incoming && root && otherRoot)
    throw Error(tr('Ce fichier contient déjà une règle racine. Séparez les routines avant le déplacement.'))

  let nextFiles = files
  if (row.incoming || !root) {
    nextFiles = moveRule(files, includes, row, anchor, position, { from, to, validInGroup })
  } else if (!to) {
    nextFiles = orderRoot(files, file, anchor?.file, position)
  }

  // Une racine autonome ne peut appartenir à aucun groupe. Une règle devenue
  // enfant n'est plus membre direct, sauf s'il reste une autre racine dans son fichier.
  const detachAll = root ? !to : !row.incoming && !otherRoot
  const alsoRemoved = []
  const nextGroups = groups.map((group) => {
    let members = group.members
    if (group === to && root) {
      members = insertAt(members, file, anchor?.file, position)
    } else if ((detachAll || (root && group === from)) && members.includes(file)) {
      if (group !== from) alsoRemoved.push(group.name)
      members = members.filter((name) => name !== file)
    }
    return members === group.members ? group : { ...group, members }
  })
  return {
    files: nextFiles,
    groups: nextGroups.every((g, i) => g === groups[i]) ? groups : nextGroups,
    alsoRemoved,
  }
}
