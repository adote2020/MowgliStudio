// Une entrée par passage, même si plusieurs appels ciblent la même routine.
// La pile reste indépendante de la trace des variables et de ses limites.
export function createRuleFlow(trigger) {
  const nodes = []
  let active, omitted = 0

  function enter(name, file, line, link) {
    const parent = active
    if (nodes.length < 1000) {
      active = { id: nodes.length, trigger, parent: parent?.id, name, file, line, ...link, status: 'waiting' }
      nodes.push(active)
    } else {
      active = undefined
      omitted++
    }
    return (status = 'done') => {
      if (active) active.status = status
      active = parent
    }
  }

  return {
    enter,
    nextCycle(next, decision, line, step, reason) {
      for (const node of nodes) {
        if (node.status !== 'waiting') continue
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
      const visits = nodes.map((node) => {
        if (node.status !== 'waiting') return node
        if (node !== active) return { ...node, status: decision === 'paused' ? 'waiting' : 'interrupted' }
        return { ...node, status: decision === 'neutral' ? 'exit' : decision, stopLine: line }
      })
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
