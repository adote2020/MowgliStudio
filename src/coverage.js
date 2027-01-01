import { tr } from './i18n.js'
import { simulationStatus } from './runtime.js'

export const simulationLabels = {
  all: 'Toutes les simulations',
  available: 'Disponible',
  partial: 'Partielle',
  configurable: 'Configurable',
  unavailable: 'Indisponible',
}

export function coverageCsv(signatures) {
  const rows = [[tr('Type'), tr('Nom'), 'Signature', tr('Type de retour'), tr('Simulation locale')]]
  for (const s of signatures) rows.push([
    tr(s.result === 'VOID' ? 'Procédure' : 'Fonction'), s.name, s.label, s.result,
    tr(simulationLabels[simulationStatus(s)]),
  ])
  return '\uFEFF' + rows.map(row => row.map(cell => '"' + cell.replaceAll('"', '""') + '"').join(';')).join('\r\n') + '\r\n'
}
