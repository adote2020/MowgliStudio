// Une entrée par passage, même si plusieurs appels ciblent la même routine.
// La pile reste indépendante de la trace des variables et de ses limites.
export function createRuleFlow(trigger, now = () => performance.now()) {
  const nodes = []
  const starts = []
  let active, omitted = 0

  function enter(name, file, line, link) {
    const parent = active
    if (nodes.length < 1000) {
      active = { id: nodes.length, trigger, parent: parent?.id, name, file, line, ...link, status: 'waiting' }
      nodes.push(active)
      starts.push(now())
    } else {
      active = undefined
      omitted++
    }
    return (status = 'done') => {
      if (active) {
        active.status = status
        if (status !== 'disabled' && status !== 'trigger') active.elapsedMs = now() - starts[active.id]
      }
      active = parent
    }
  }

  return {
    enter,
    nextCycle(next, decision, line, step, reason) {
      const end = now()
      for (const node of nodes) {
        if (node.status !== 'waiting') continue
        node.elapsedMs = end - starts[node.id]
        if (node !== active) node.status = 'interrupted'
        else Object.assign(node, {
          status: decision === 'neutral' ? 'exit' : decision, stopLine: line, stopStep: step, reason,
        })
      }
      active = undefined
      trigger = next
    },
    get id() { return active?.id },
    read(decision, line) {
      // Ne pas modifier une pause déjà affichée lorsque l'exécution reprend.
      const end = now()
      const visits = nodes.map((node) => {
        const visit = { ...node }
        if (node.status === 'waiting') {
          visit.elapsedMs = end - starts[node.id]
          if (node !== active) visit.status = decision === 'paused' ? 'waiting' : 'interrupted'
          else Object.assign(visit, { status:decision === 'neutral' ? 'exit' : decision, stopLine:line })
        }
        visit.selfMs = visit.elapsedMs
        return visit
      })
      // Soustraire seulement les enfants directs, qui incluent déjà leurs descendants.
      for (const node of visits) {
        if (node.parent == null || node.elapsedMs == null) continue
        const parent = visits[node.parent]
        parent.selfMs = Math.max(0, parent.selfMs - node.elapsedMs)
      }
      return { nodes: visits, omitted }
    },
  }
}

// Les feuilles occupent une ligne chacune. Centrer chaque parent entre
// ses enfants sans faire dépendre la disposition de la taille de l'écran.
export function layoutFlow(nodes) {
  const cards = nodes.map((node) => ({ ...node, children: [] }))
  const roots = []
  for (const card of cards) {
    if (card.parent == null) roots.push(card)
    else cards[card.parent].children.push(card)
  }
  let rows = 0, columns = 0
  function place(card, depth) {
    card.column = depth
    columns = Math.max(columns, depth + 1)
    if (!card.children.length) card.row = rows++
    else {
      for (const child of card.children) place(child, depth + 1)
      card.row = (card.children[0].row + card.children.at(-1).row) / 2
    }
  }
  for (const card of roots) place(card, 0)
  return { cards, rows, columns }
}
