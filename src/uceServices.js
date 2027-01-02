import { tr } from './i18n.js'
import { address } from './lists.js'

export const serviceDefaults = {
  country: 'FR', seats: 100, responseDelay: 0, sessions: [], connections: {},
  egress: [
    { id: 'Paris', ip: '192.0.2.35', available: true },
    { id: 'Brussels', ip: '2001:db8::36', available: true },
    { id: 'Backup', ip: '198.51.100.42', available: false },
  ],
}

const object = value => value !== null && typeof value === 'object' && !Array.isArray(value)
function check(ok, field) {
  if (!ok) throw Error(tr('Paramètre UCE invalide') + ' · ' + field)
}
function identifier(id) {
  return typeof id === 'string' && id.trim().length > 0 && id.length <= 255 && !/[\x00-\x1f]/.test(id)
}

function rows(input, field, convert) {
  check(Array.isArray(input) && input.length <= 1000, field)
  const ids = new Set()
  return input.map((row, i) => {
    check(object(row) && identifier(row.id), field + ' #' + (i + 1))
    const id = row.id.trim()
    if (ids.has(id)) throw Error(tr('Cet identifiant existe déjà.') + ' · ' + id)
    ids.add(id)
    return { id, ...convert(row) }
  })
}

export function validateServices(input = {}) {
  check(object(input), 'UCE')
  const { country, seats, responseDelay, egress, sessions, connections } = { ...serviceDefaults, ...input }
  check(typeof country === 'string' && /^[a-z]{2}$/i.test(country), 'UCE.IngressCountry')
  check(Number.isSafeInteger(seats) && seats >= 0, 'UCE.LicensedSeats')
  check(Number.isSafeInteger(responseDelay) && responseDelay >= 0, 'Web.Response')
  check(object(connections) && Object.entries(connections).every(([key, info]) => identifier(key) && object(info)) &&
    JSON.stringify(connections).length <= 100000, 'UCE.GetOutboundConnectionInfo')
  return {
    country:country.toUpperCase(), seats, responseDelay, connections,
    egress:rows(egress, 'UCE.CustomEgressAvailable', row => {
      check(typeof row.available === 'boolean', 'UCE.CustomEgressAvailable')
      return { ip:address(row.ip).toString(), available:row.available }
    }),
    sessions:rows(sessions, 'UCE.StartCoachingSession', row => {
      check(Number.isSafeInteger(row.ttl) && row.ttl >= 0, 'UCE.StartCoachingSession')
      return { ttl:row.ttl }
    }),
  }
}

// Une instance par transaction. L’horloge active exclut les pauses du débogueur.
export function createUCEServices(input, http, network, trace, stop, now) {
  const data = validateServices(input)
  const profiles = new Map(data.egress.map(row => [row.id, row]))
  const startedInResponse = http.isResponse
  const seconds = () => now() / 1000 + (http.isResponse && !startedInResponse ? data.responseDelay : 0)
  const sessions = new Map(data.sessions.map(({ id, ttl }) => [id, ttl]))
  const available = id => profiles.get(id)?.available ?? false

  function select(id, enforce, settings = []) {
    const name = enforce ? 'UCE.EnforceCustomEgressIP' : 'UCE.ApplyCustomEgress'
    const title = name + ' · ' + id
    if (available(id)) {
      const ip = profiles.get(id).ip
      network.setEgress({ id, ip, dedicated:true })
      trace(title + ' → ' + ip)
    } else if (!enforce) {
      trace(title + ' · ' + tr('Profil indisponible, sortie inchangée.'), undefined, 'warn')
    } else if (settings.length) {
      stop('blocked', title + ' · ' + tr('IP dédiée indisponible') + ' · ' + (settings[0]?.id ?? 'MWG.BlockSetting'))
    } else {
      network.setEgress({ id:'', ip:network.sharedIP, dedicated:false })
      trace(title + ' · ' + tr('IP partagée') + ' → ' + network.sharedIP, undefined, 'warn')
    }
  }

  return {
    api: {
      'UCE.IngressCountry': () => data.country,
      'UCE.LicensedSeats': () => data.seats,
      'UCE.CustomEgressAvailable': available,
      'UCE.ApplyCustomEgress': id => select(id, false),
      'UCE.EnforceCustomEgressIP': (id, ...settings) => select(id, true, settings),
      'UCE.GetOutboundConnectionInfo': key => {
        if (Object.hasOwn(data.connections, key)) return structuredClone(data.connections[key])
        return network.outboundInfo(key, data.country)
      },
      'UCE.IsCoachingSessionActive': id => sessions.has(id) && seconds() < sessions.get(id),
      'UCE.StartCoachingSession': (id, ttl) => {
        const title = 'UCE.StartCoachingSession · ' + id
        if (!(ttl > 0) || !Number.isFinite(ttl) || !identifier(id)) {
          trace(title + ' · ' + tr('Session ignorée, identifiant ou durée invalide.'), undefined, 'warn')
          return
        }
        sessions.set(id, seconds() + ttl)
        trace(title + ' · ' + ttl + ' s')
      },
    },
    snapshot() {
      if (!sessions.size) return []
      const time = seconds()
      return [...sessions].map(([id, end]) => ({ id, remaining:Math.max(0, Math.ceil(end - time)) }))
    },
  }
}
