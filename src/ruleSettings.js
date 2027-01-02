import { tr } from './i18n.js'
import { autoResponse } from './internet.js'
import { keywords, triggers } from './catalog.js'
import { applyEdit, parentRoutines, prepareRule } from './childRule.js'
import { lex, ROOT_POLICY } from './language.js'

export const ruleEvents = triggers.slice(0, 3)

// Une racine et ses INCLUDE suivent le même emplacement dans l'explorateur.
// Les groupes conservent leurs références au fichier unique du projet.
export function ruleTree(roots, groups) {
  const owners = new Map()
  for (const group of groups) {
    for (const name of group.members) if (!owners.has(name)) owners.set(name, group)
  }
  const standalone = roots.filter((row) => !owners.has(row.file))
  const byFile = new Map()
  function index(row, group) {
    if (row.missing) return
    if (!byFile.has(row.file)) byFile.set(row.file, group)
    for (const child of row.children) index(child, group)
  }
  for (const row of roots) index(row, owners.get(row.file))
  return { standalone, byFile }
}

export const isEnabled = (node) => node.attributes?.enabled?.toLowerCase() !== 'false'
export function skippedTransaction(program, ctx) {
  const reason = skippedRuleset(program, ctx.trigger)
  return reason && autoResponse(ctx) && !skippedRuleset(program, 'Web.Response') ? undefined : reason
}
export function skippedRuleset(program, trigger) {
  const group = program.ruleset
  if (!group) return
  if (!group.enabled) return tr('désactivé')
  if (!group.events.includes(trigger)) return tr('ignoré pour ') + trigger
  if (!program.rootPrograms.length) return tr('aucune règle à la racine')
}
export const eventText = (events) => (events.includes('ANY') ? 'ANY' : '(' + events.join(', ') + ')')

export function toggleEvent(events, event, checked) {
  const active = events.includes('ANY') ? ruleEvents : events
  return triggers.filter((item) => (item === event ? checked : active.includes(item)))
}

// Les positions proviennent de l’analyseur, y compris pour les attributs sur plusieurs lignes.
export function headerChanges(programs, row, { enabled, events }) {
  const program = programs.get(row.file)
  if (!program || row.file === ROOT_POLICY) throw Error(tr('Règle introuvable.'))
  const nodes = parentRoutines(program, row)
  const changes = []
  if (!nodes.length) {
    if (
      row.routine ||
      program.symbols.some((s) => s.kind === 'routine') ||
      (!program.valid && lex(program.source, program.lists).length > 1)
    )
      throw Error(tr('Corrigez la déclaration de la routine dans ') + row.file + '.')
    // Un fichier de code libre n’a pas encore d’en-tête à modifier.
    const base = row.file
      .replace(/\.mwg$/i, '')
      .normalize('NFD')
      .replace(/\p{M}/gu, '')
      .replace(/[^\w]/g, '_')
    const stem = /^[a-z]/i.test(base) && !keywords.includes(base) ? base : 'Regle_' + base
    const used = new Set(
      [...programs.values()].flatMap((p) => p.roots.filter((n) => n.kind === 'routine').map((n) => n.name)),
    )
    let name = stem
    for (let i = 2; used.has(name); i++) name = stem + '_' + i
    const source = program.source
    const head =
      'ROUTINE ' + name + ' ON ' + eventText(events ?? ['ANY']) + ' [enabled="' + (enabled ?? true) + '"] {\n'
    changes.push({
      from: 0,
      to: source.length,
      insert: head + source + (source.endsWith('\n') ? '' : '\n') + '}',
    })
  }
  for (const { header } of nodes) {
    if (enabled !== undefined || !header.enabled) {
      const value = '"' + (enabled ?? true) + '"'
      if (header.enabled) {
        changes.push({ from: header.enabled.from, to: header.enabled.to, insert: value })
      } else if (header.attributesFrom !== undefined) {
        changes.push({
          from: header.attributesFrom,
          to: header.attributesFrom,
          insert: 'enabled=' + value + ', ',
        })
      } else {
        changes.push({ from: header.to, to: header.to, insert: ' [enabled=' + value + ']' })
      }
    }
    if (events) {
      const { from, to } = header
      // Garder les commentaires intercalés entre deux déclencheurs d’un en-tête multiligne.
      const notes = program.source.slice(from, to).match(/(?:\/\/|#)[^\n]*\n[ \t]*/g) ?? []
      changes.push({ from, to, insert: notes.join('') + eventText(events) })
    }
  }
  changes.sort((a, b) => a.from - b.from)
  let raw = program.raw
  for (const change of [...changes].reverse()) raw = applyEdit({ raw }, change)
  return { changes, raw }
}

export function prepareMember(programs, group, draft, events = group?.events ?? ruleEvents, enabled = true) {
  const plan = prepareRule(programs, draft, eventText(events), enabled)
  if (!plan.file) return plan
  // Une référence INCLUDE en attente absorberait la nouvelle racine dès sa création.
  const aliases = new Set([plan.name, plan.label, plan.file])
  for (const program of programs.values()) {
    if (program.invocations.some((n) => n.kind === 'INCLUDE' && aliases.has(n.x.value))) {
      return {
        error: tr('Ce nom est déjà utilisé par un INCLUDE dans ') + program.file + tr('. Choisissez un autre nom.'),
      }
    }
  }
  if (!group) return plan
  return { ...plan, group: { ...group, members: [...group.members, plan.file] } }
}

export function updateMembership(groups, file, newName) {
  return groups.map((group) => {
    if (!group.members.includes(file)) return group
    const members = newName
      ? group.members.map((f) => (f === file ? newName : f))
      : group.members.filter((f) => f !== file)
    return { ...group, members }
  })
}

export function restoreRulesets(groups, files) {
  if (!Array.isArray(groups)) throw Error(tr('Liste des Rulesets invalide.'))
  const names = new Set()
  return groups.map((group, i) => {
    const { name, enabled, events, members } = group ?? {}
    if (
      typeof name !== 'string' ||
      !name.trim() ||
      names.has(name.trim().toLowerCase()) ||
      typeof enabled !== 'boolean' ||
      !Array.isArray(events) ||
      !events.every((e) => ruleEvents.includes(e)) ||
      new Set(events).size !== events.length ||
      !Array.isArray(members) ||
      !members.every((f) => typeof f === 'string' && f !== ROOT_POLICY && Object.hasOwn(files, f)) ||
      new Set(members).size !== members.length
    )
      throw Error(tr('Ruleset n° ') + (i + 1) + tr(' invalide. Vérifiez le nom, les critères et les fichiers.'))
    names.add(name.trim().toLowerCase())
    return { name, enabled, events, members }
  })
}
