import { tr } from './i18n.js'
import { mediaCount } from './mediaCatalog.js'
import { normalizedMediaName } from './mediaSimulation.js'

export const transferType = 'UCE.FileTransferControlList'
export const exampleTransfers = [
  { domain: 'files.example.org', mediaType: 'application/pdf' },
  { domain: '*.example.org', mediaType: 'application/zip' },
]

const hostname = value => value.trim().toLowerCase().replace(/\.$/, '')
function validDomain(domain) {
  if (domain === '*') return true
  const host = domain.replace(/^\*\./, '')
  return host.length <= 253 && host.split('.').every(part =>
    /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(part))
}

export function validateTransfers(rows = []) {
  if (!Array.isArray(rows) || rows.length > 1000)
    throw Error(tr('Liste de transferts invalide ou supérieure à 1 000 entrées.'))
  const seen = new Set()
  return rows.map((row, i) => {
    const domain = typeof row?.domain === 'string' ? hostname(row.domain) : ''
    const mediaType = typeof row?.mediaType === 'string' ? normalizedMediaName(row.mediaType) : ''
    const prefix = tr('Ligne ') + (i + 1) + ' · '
    if (!validDomain(domain)) throw Error(prefix + tr('Domaine invalide. Exemple : *.example.org'))
    if (!mediaCount(mediaType)) throw Error(prefix + tr('Sélectionnez un type de média du catalogue.'))
    const key = domain + ' ' + mediaType
    if (seen.has(key)) throw Error(prefix + tr('Cette association existe déjà.'))
    seen.add(key)
    return { domain, mediaType }
  })
}

export function transferMatch(rows = [], host, types) {
  const name = hostname(host)
  if (!name || name.includes('*') || !validDomain(name)) return
  const media = new Set([types].flat().filter(Boolean).map(normalizedMediaName))
  return rows.find(({ domain, mediaType }) => media.has(mediaType) &&
    (domain === '*' || domain === name || (domain.startsWith('*.') && name.endsWith(domain.slice(1)))))
}
