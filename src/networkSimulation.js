import { address } from './lists.js'
import { tr } from './i18n.js'

// Adresses de documentation uniquement. Aucun accès au résolveur du poste.
export const sampleDNS = [
  { host: 'www.skyhighsecurity.com', addresses: ['192.0.2.20'], ms: 8, location: 'US', source: '' },
  { host: 'example.org', addresses: ['192.0.2.10', '2001:db8::10'], ms: 12, location: 'FR', source: 'forward' },
  { host: 'www.example.org', addresses: ['192.0.2.10'], ms: 4, location: 'FR', source: '' },
]
export const metrics = {
  GetConnectionRunTime: 's',
  BytesRecvFromClient: 'B', BytesRecvFromServer: 'B', BytesSentToClient: 'B', BytesSentToServer: 'B',
  FirstSentFirstReceivedClient: 'ms', FirstSentFirstReceivedServer: 'ms', LastSentFirstReceivedServer: 'ms',
  LastSentLastReceivedClient: 'ms', LastSentLastReceivedServer: 'ms', HandleConnectToServer: 'ms',
  TimeForTransaction: 'ms', TimeForExternals: 'ms',
}
export const networkFields = [
  'ClientEGressIP', 'ClientEGressPort', 'OriginalDestinationIP', 'OutboundIPFromPool', 'OutboundPort',
  'ClientLocation', 'ClientLocationID', 'ConnectionTracingID', 'DiscardedHost',
]
export const networkFunctions = [
  ...networkFields, ...Object.keys(metrics), 'ConnectionProtocolIsIM', 'ClientLocationDetected',
  'DNSLookupHost', 'DNSLookupHostReverse', 'DestinationIP', 'ResolveHostViaDNS',
  'UrlGeolocation', 'UrlCategorizedByForwardDNS', 'UrlCategorizedByReverseDNS',
].map(name => 'MWG.' + name)

function requireValue(ok, field) {
  if (!ok) throw Error(tr('Paramètre réseau invalide') + ' · ' + field)
}
function literal(host) {
  if (typeof host !== 'string' || (!host.includes(':') && !/^[0-9.]+$/.test(host))) return
  try {
    return address(host.replace(/^\[([^\]]+)\]$/, '$1')).toString()
  } catch {
    return undefined
  }
}
function hostname(input) {
  if (typeof input !== 'string') return
  const host = input.trim().replace(/\.$/, '')
  if (!host || /[\s\\/:@?#%[\]\x00-\x1f]/.test(host)) return
  try {
    const name = new URL('http://' + host).hostname
    if (name.length <= 253 && !literal(name) &&
      name.split('.').every(part => /^[a-z0-9_](?:[a-z0-9_-]{0,61}[a-z0-9_])?$/.test(part))) return name
  } catch { /* Nom non valide, y compris les adresses numériques ambiguës. */ }
}
function ips(values) {
  requireValue(Array.isArray(values), 'IP')
  return [...new Set(values.map(value => address(value).toString()))]
}
export function validateNetwork(data) {
  requireValue(data && Array.isArray(data.dns), 'DNS')
  const seen = new Set()
  const dns = data.dns.map((row, i) => {
    try {
      const host = hostname(row?.host)
      requireValue(host, tr('Nom d’hôte'))
      if (seen.has(host)) throw Error(tr('Hôte déjà défini') + ' · ' + host)
      seen.add(host)
      const { ms = 0, location = '', source = '' } = row
      const addresses = ips(row.addresses)
      requireValue(addresses.length, 'IP')
      requireValue(Number.isSafeInteger(ms) && ms >= 0, 'ms')
      requireValue(typeof location === 'string', 'MWG.UrlGeolocation')
      requireValue(['', 'forward', 'reverse'].includes(source), 'DNS')
      return { host, addresses, ms, location, source }
    } catch (e) {
      throw Error('DNS #' + (i + 1) + ' · ' + e.message)
    }
  })
  const result = { dns }
  for (const key of [...networkFields, 'ConnectionProtocolIsIM', ...Object.keys(metrics)]) {
    const value = data[key]
    if (value === undefined || value === '') continue
    if (key === 'OutboundIPFromPool') result[key] = ips(value)
    else if (key.endsWith('IP')) result[key] = address(value).toString()
    else {
      if (key.endsWith('Port')) requireValue(Number.isInteger(value) && value >= 1 && value <= 65535, key)
      else if (Object.hasOwn(metrics, key)) requireValue(Number.isSafeInteger(value) && value >= 0, key)
      else requireValue(typeof value === (key === 'ConnectionProtocolIsIM' ? 'boolean' : 'string'), key)
      result[key] = value
    }
  }
  return result
}

export function dnsIndex(rows) {
  const direct = new Map(), reverse = new Map()
  for (const row of rows) {
    direct.set(row.host, row)
    for (const ip of row.addresses) {
      if (!reverse.has(ip)) reverse.set(ip, [])
      reverse.get(ip).push(row.host)
    }
  }
  function lookup(host) {
    const ip = literal(host)
    return ip ? { addresses: [ip] } : direct.get(hostname(host))
  }
  const names = ip => [...(reverse.get(literal(ip)) ?? [])]
  return { lookup, names, preview: text => literal(text) ? names(text) : lookup(text)?.addresses }
}

function proxies(entries, secure) {
  requireValue(Array.isArray(entries), 'MWG.SetNextHopAddresses')
  return entries.map((entry, i) => {
    const { host, port = secure ? 8081 : 8080, snhp_cn = '' } = entry ?? {}
    requireValue(typeof host === 'string' && (literal(host) || hostname(host)) &&
      Number.isInteger(port) && port > 0 && port <= 65535 && typeof snhp_cn === 'string',
    'MWG.SetNextHopAddresses #' + (i + 1))
    return { host, port, snhp_cn, secure }
  })
}

export function createNetwork(ctx, http, trace) {
  const settings = validateNetwork(ctx.network ?? { dns: sampleDNS })
  const dns = dnsIndex(settings.dns)
  let lastHost, lastRecord
  function current() {
    if (lastHost !== http.url.hostname) {
      lastHost = http.url.hostname
      lastRecord = dns.lookup(lastHost)
    }
    return lastRecord
  }
  const destination = () => current()?.addresses[0]
  const initialUrl = http.url.href.split('#')[0]
  const useDNS = () => !['DCC', 'Cloud'].includes(ctx.cloud?.source) || http.url.href.split('#')[0] !== initialUrl
  const original = settings.OriginalDestinationIP ?? destination()
  let nextHops, egress
  const sharedIP = settings.OutboundIPFromPool?.[0] ?? '192.0.2.1'
  function report(name, values) {
    if (!values.length) trace(tr('Aucun résultat DNS local') + ' · ' + name, undefined, 'warn')
    return values
  }
  function geolocation(...args) {
    const target = args.at(-1)
    if (typeof target !== 'string') return current()?.location ?? ''
    let host = target
    try { host = new URL(target).hostname } catch { /* Nom seul */ }
    return dns.lookup(host)?.location ?? ''
  }
  const api = {
    'MWG.DNSLookupHost': host => report(host, [...(dns.lookup(host)?.addresses ?? [])]),
    'MWG.DNSLookupHostReverse': ip => report(ip, dns.names(ip)),
    'MWG.ResolveHostViaDNS': () => current()?.ms ?? 0,
    'MWG.DestinationIP': destination,
    'MWG.OriginalDestinationIP': () => original,
    'MWG.ClientEGressIP': () => settings.ClientEGressIP ?? address(ctx.ip).toString(),
    'MWG.ClientEGressPort': () => settings.ClientEGressPort ?? 49152,
    'MWG.OutboundIPFromPool': index => index === 0 && egress ? egress.ip : settings.OutboundIPFromPool?.[index],
    'MWG.OutboundPort': () => settings.OutboundPort ?? 49153,
    'MWG.ClientLocation': () => settings.ClientLocation ?? '',
    'MWG.ClientLocationID': () => settings.ClientLocationID ?? '',
    'MWG.ClientLocationDetected': () => !!(settings.ClientLocation || settings.ClientLocationID),
    'MWG.ConnectionID': () => 'local-' + http.api['MWG.RequestID'](),
    'MWG.ConnectionTracingID': () => settings.ConnectionTracingID ?? '',
    'MWG.ConnectionProtocolIsIM': () => settings.ConnectionProtocolIsIM ?? false,
    'MWG.DiscardedHost': () => settings.DiscardedHost ?? '',
    'MWG.UrlGeolocation': geolocation,
    'MWG.UrlCategorizedByForwardDNS': () => useDNS() && current()?.source === 'forward',
    'MWG.UrlCategorizedByReverseDNS': () => useDNS() && current()?.source === 'reverse',
    'MWG.SetNextHopAddresses': (entries, secure) => {
      nextHops = proxies(entries, secure)
      trace('MWG.SetNextHopAddresses · ' + nextHops.map(p => p.host + ':' + p.port).join(', '))
    },
  }
  for (const key of Object.keys(metrics)) api['MWG.' + key] = () => settings[key] ?? 0
  // Mesurer le corps à son arrivée, avant les modifications des règles.
  api['MWG.BytesRecvFromServer'] = () => settings.BytesRecvFromServer ?? http.received
  function outboundInfo(key, ingressCountry) {
    if (!key.trim()) return {}
    let host = key.trim()
    if (host.includes('://')) {
      try { host = new URL(host).hostname } catch { return {} }
    }
    if (key === egress?.id || key === settings.ConnectionTracingID ||
        key === api['MWG.ConnectionID']()) host = http.url.hostname
    const target = literal(host) ?? hostname(host)
    if (!target) return {}
    const destinationIP = dns.lookup(target)?.addresses[0] ?? ''
    if (!destinationIP && target !== (literal(http.url.hostname) ?? hostname(http.url.hostname))) return {}
    return {
      destination:target, destinationIP, outboundIP:egress?.ip ?? sharedIP,
      outboundPort:api['MWG.OutboundPort'](), egressId:egress?.id ?? '',
      dedicated:egress?.dedicated ?? false, ingressCountry,
    }
  }
  return {
    api, sharedIP, outboundInfo,
    get hasEgress() { return !!egress },
    setEgress(value) { egress = value },
    snapshot: () => ({ destination: destination(), original, ms: api['MWG.ResolveHostViaDNS'](), nextHops, egress }),
  }
}
