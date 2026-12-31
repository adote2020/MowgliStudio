import { tr } from './i18n.js'
// Les liens sont recalculés à chaque édition sans modifier les arbres mis en cache.
export function linkIncludes(entry, programs, routines, issues, allRules, scope) {
  const aliases = new Map(),
    files = new Map(),
    edges = new Map()
  const byNode = new Map()
  for (const matches of routines.values()) {
    for (const target of matches) byNode.set(target.node, target)
  }
  const targets = new Map(),
    included = new Set(),
    localChildren = new Set()
  function alias(name, target) {
    if (!name) return
    if (!aliases.has(name)) aliases.set(name, new Set())
    aliases.get(name).add(target)
  }
  for (const program of programs) {
    const name = program.file?.replace(/\.mwg$/i, '')
    const file = {
      program,
      node: {
        name,
        body: program.roots,
        events: ['ANY'],
        visible: [],
        t: { from: 0 },
        close: program.source.length,
      },
    }
    const declared = new Map()
    for (const node of program.roots) {
      if (node.kind !== 'routine') continue
      const target = byNode.get(node)
      declared.set(node.name, target)
      alias(node.attributes.displayName, target)
    }
    const single = declared.size === 1 ? declared.values().next().value : null
    if (declared.size <= 1) {
      alias(name, single || file)
      alias(program.file, single || file)
    }
    files.set(program, { file, declared })
  }
  function lookup(name, program) {
    const matches = routines.get(name) || [...(aliases.get(name) || [])]
    if (!matches.length) return { message: tr('Règle enfant « ') + name + tr(' » introuvable.'), severity: 'warning' }
    if (matches.length === 1) return matches[0]
    const local = files.get(program)?.declared.get(name)
    return (
      local || {
        message: tr('Règle enfant « ') + name + tr(' » ambiguë. Vérifiez le nom des routines.'),
        severity: 'error',
      }
    )
  }
  for (const [program, { file, declared }] of files) {
    for (const n of program.invocations) {
      if (n.kind !== 'INCLUDE' || !n.x.value.trim()) continue
      const parent = declared.get(n.owner) || file
      const child = lookup(n.x.value, program)
      targets.set(n, child)
      if (!edges.has(parent)) edges.set(parent, [])
      edges.get(parent).push({ n, child })
      if (child.node) {
        included.add(child)
        if (allRules || child.program === program) localChildren.add(child.node)
      }
    }
  }

  // Ne remonter que les diagnostics de la politique ouverte et de ses descendants.
  const path = new Set(),
    checked = new Set()
  function check(parent) {
    if (checked.has(parent)) return
    path.add(parent)
    const p = parent.program
    for (const { n, child } of edges.get(parent) || []) {
      let { message, severity = 'error' } = child
      if (path.has(child)) message = tr('Inclusion circulaire vers « ') + n.x.value + ' ».'
      else if (path.size >= 40) message = tr('Trop de règles enfants imbriquées.')
      else if (child.node && !child.program.valid && child.program !== entry) {
        const problem = child.program.issues.find((i) => i.severity === 'error')
        message = child.program.file + tr(' · ligne ') + problem.line + ' · ' + problem.message
      }
      if (message) {
        const { from, to } = n.x.t
        issues.push({
          message,
          severity,
          from,
          to,
          file: p.file,
          line: p.line(from),
          column: from - p.source.lastIndexOf('\n', from - 1),
        })
      } else check(child)
    }
    path.delete(parent)
    checked.add(parent)
  }
  const active = files.get(entry)
  for (const group of allRules ? files.values() : active ? [active] : []) {
    if (scope && !scope.has(group.file.program.file)) continue
    check(group.file)
    for (const target of group.declared.values()) check(target)
  }

  // Une référence partagée reste cliquable, sans dupliquer tout son sous-arbre.
  const seen = new Set(),
    roots = [],
    candidates = []
  function branch(target, depth = 0, incoming = null) {
    const { program, node } = target
    const group = files.get(program)
    const showName =
      target !== group.file &&
      (group.declared.size > 1 || edges.has(group.file) || (depth > 0 && node.name !== group.file.node.name))
    const row = {
      file: program.file,
      name: node.name,
      target,
      incoming,
      ambiguous: target === group.file && group.declared.size > 1,
      showName,
      routine: target !== group.file ? node.name : undefined,
      multiple: target !== group.file && group.declared.size > 1,
      line: program.line(node.t.from),
      children: [],
    }
    if (seen.has(target) || depth >= 40) return { ...row, reference: true }
    seen.add(target)
    for (const { n, child } of edges.get(target) || []) {
      row.children.push(
        child.node
          ? branch(child, depth + 1, { parent: target, instruction: n })
          : {
              file: program.file,
              line: program.line(n.t.from),
              name: n.x.value,
              missing: true,
              ambiguous: child.severity === 'error',
              children: [],
            },
      )
    }
    return row
  }
  for (const { file, declared } of files.values()) {
    const nodes = [...declared.values()]
    const related = nodes.some((t) => included.has(t) || edges.has(t))
    if (edges.has(file) || (!related && nodes.length !== 1)) candidates.push(file)
    if (related || nodes.length === 1) candidates.push(...nodes)
  }
  for (const t of candidates) if (!included.has(t) && !seen.has(t)) roots.push(branch(t))
  // Garder les fichiers accessibles même si le projet contient un cycle.
  for (const t of candidates) if (!seen.has(t)) roots.push(branch(t))

  const refs = []
  for (const name of new Set([...routines.keys(), ...aliases.keys()])) {
    const target = lookup(name, entry)
    if (
      !target.node ||
      target === active?.file ||
      (target.program === entry && active?.declared.size === 1 && !edges.has(active.file))
    )
      continue
    const { program, node } = target
    if (name !== node.name && name !== node.attributes?.displayName) continue
    refs.push({ name, file: program.file, line: program.line(node.t.from) })
  }
  return { targets, localChildren, roots, refs, edges, lookup }
}
