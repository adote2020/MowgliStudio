import { parse } from 'tldts'
import { tr } from './i18n.js'
import { bodyAPI, httpBody } from './httpBody.js'
import { isResponseCycle, noPayload, responseError, validStatus } from './internet.js'
import { checkLength } from './textSimulation.js'
import { address } from './lists.js'

function webURL(value, base) {
  let parsed
  try {
    parsed = new URL(value, base)
  } catch {
    throw Error(tr('URL invalide. Indiquez une URL complète.'))
  }
  if (!['http:', 'https:'].includes(parsed.protocol)) throw Error(tr('Protocole HTTP ou HTTPS attendu.'))
  checkLength(parsed.href.length)
  return parsed
}

const hostInfo = value => parse(value instanceof URL ? value.hostname : value)
const domain = value => hostInfo(value).domain ?? ''
function suffix(value) {
  const info = hostInfo(value)
  return info.hostname?.includes('.') ? info.publicSuffix ?? '' : ''
}

function cookies(headers) {
  const entries = new Map()
  function read(pair) {
    const pos = pair.indexOf('=')
    if (pos <= 0) return
    const name = pair.slice(0, pos).trim()
    const value = pair.slice(pos + 1).trim().replace(/^"(.*)"$/, '$1')
    if (name) entries.set(name, value)
  }
  for (const line of headers.get('cookie') ?? []) line.split(';').forEach(read)
  // Les attributs Path, Expires, Secure, etc. ne sont pas des cookies distincts.
  for (const line of headers.get('set-cookie') ?? []) read(line.split(';', 1)[0])
  return entries
}

// Recherche insensible à la casse. Garder la casse affichée et les lignes initiales pour le débogage.
class HeaderMap extends Map {
  names = new Map()
  constructor(input = '') {
    super()
    checkLength(input.length)
    const lines = input.split(/\r?\n/).filter(line => line.trim())
    this.original = lines.join('\r\n')
    for (const line of lines) {
      const i = line.indexOf(':')
      if (i <= 0) throw Error(tr('En-tête incorrect. Format attendu : Nom: valeur'))
      this.add(line.slice(0, i).trim(), line.slice(i + 1).trim())
    }
  }
  add(key, value) {
    const name = key.toLowerCase()
    const values = Array.isArray(value) ? value : [value]
    if (!key || /[:\r\n]/.test(key) || values.some(v => /[\r\n]/.test(v)))
      throw Error(tr('En-tête incorrect. Format attendu : Nom: valeur'))
    if (!this.has(name)) this.names.set(name, key)
    const list = this.get(name) ?? []
    for (const item of values) list.push(item)
    this.set(name, list)
  }
  labels() {
    return [...this.keys()].map(k => this.names.get(k) ?? k)
  }
  lines() {
    const lines = []
    for (const [k, values] of this)
      for (const v of values) lines.push((this.names.get(k) ?? k) + ': ' + v)
    return lines.join('\r\n')
  }
}

let sequence = 0
export function httpTransaction(ctx, stop, trace, record) {
  let requestId
  let clientIp = ctx.ip
  const url = webURL(ctx.url)
  url.raw = ctx.url
  let originalUrl = ctx.url
  let isResponse = false
  const version = ctx.httpVersion ?? 'HTTP/1.1'
  const request = {
    headers: new HeaderMap(ctx.headers), status: 0, method: ctx.method,
    body: httpBody(ctx.requestBody), version,
  }
  // Ne jamais lire un brouillon de réponse pendant Web.Request.
  const response = { version }
  let current = request, received = 0
  function receive() {
    const error = responseError(ctx)
    if (error) throw Error(tr('Internet local') + ' · ' + error)
    response.status = Number(ctx.status)
    response.headers = new HeaderMap(ctx.responseHeaders)
    const empty = noPayload(request.method, response.status)
    response.body = httpBody(empty ? '' : ctx.responseBody)
    if (!empty && !response.headers.has('content-length') && !response.headers.has('transfer-encoding')) {
      response.headers.add('Content-Length', String(response.body.data.length))
      response.headers.original = [response.headers.original, 'Content-Length: ' + response.body.data.length]
        .filter(Boolean).join('\r\n')
    }
    received = response.body.data.length
    current = response
    isResponse = true
  }
  if (isResponseCycle(ctx)) receive()
  const blockHeaders = new HeaderMap()
  if (!request.headers.has('host')) request.headers.add('Host', url.host)
  const basic = () => ['CONNECT', 'CERTVERIFY'].includes(request.method)
  const full = value => {
    if (basic()) throw Error(tr('Contexte HTTP incomplet pour ') + request.method + '.')
    return value
  }
  const getResponse = () => {
    if (!isResponse) throw Error(tr('Réponse indisponible pour ce déclencheur.'))
    return response
  }
  const firstLine = () => {
    const target = basic() ? url.hostname + ':' + (url.port || '443') : url.pathname + url.search
    return [request.method, target, version].join(' ')
  }
  let tunnel = false, webSocketSupport = false, redirect, generated = false
  const webSocket = () => [request, ...(isResponse ? [response] : [])].some(message =>
    message.headers.get('upgrade')?.some(v => v.toLowerCase() === 'websocket'))

  function assign(target, next, raw = next.href) {
    // Conserver l’identité de l’objet partagé par les alias, les CALL et les INCLUDE.
    if (!target) target = next
    const changedHost = target.host !== next.host
    target.href = next.href
    target.raw = raw
    if (target === url && changedHost) request.headers.set('host', [url.host])
    trace('URL → ' + raw)
    return target
  }
  function send(status, body) {
    response.status = status
    response.body = httpBody(body)
    response.headers = new HeaderMap()
    response.headers.add('Content-Length', String(response.body.data.length))
    generated = true
  }
  function redirectTo(...args) {
    const legacy = args.length === 5
    const target = legacy ? originalUrl : args[0]
    const reason = legacy ? args[0] : args[1]
    if (!target.trim()) throw Error(tr('Destination de redirection vide.'))
    const destination = webURL(target, url).href
    redirect = { destination, reason, rule: args.at(-2), ruleset: args.at(-1) }
    send(302, '')
    response.headers.add('Location', destination)
    stop('redirected', 'HTTP 302 → ' + destination + (reason ? ' · ' + reason : ''))
  }
  function snapshot() {
    const result = {
      url: url.href, raw: url.raw, originalUrl, method: request.method, firstLine: firstLine(),
      requestHeaders: request.headers.lines(), requestBody: request.body.toJSON(),
      clientIp, tunnel, webSocketSupport,
    }
    if (isResponse || generated) Object.assign(result, {
      status: response.status, responseHeaders: response.headers.lines(), responseBody: response.body.toJSON(),
    })
    if (redirect) result.redirect = { ...redirect }
    if (blockHeaders.size) result.blockHeaders = blockHeaders.lines()
    return result
  }

  const api = {
    'MWG.Request': () => request,
    'MWG.RequestID': () => requestId ??= globalThis.crypto?.randomUUID?.() ?? 'local-' + Date.now() + '-' + ++sequence,
    'MWG.ClientIP': () => address(clientIp).toString(),
    'MWG.SetClientIP': value => {
      clientIp = address(value).toString()
      trace('MWG.ClientIP → ' + clientIp)
    },
    'MWG.EndUserURL': () => ctx.endUserUrl,
    'MWG.EndUserURLGlobalResource': () => ctx.globalResourceUrl,
    'MWG.ProtocolFailureDescription': () => ctx.protocolFailure,
    'MWG.ProxyPort': () => {
      const port = Number(ctx.proxyPort)
      if (!Number.isInteger(port) || port < 1 || port > 65535) throw Error(tr('Port proxy invalide.'))
      return port
    },
    'MWG.Response': getResponse,
    'MWG.CurrentRequestOrResponse': () => current,
    'MWG.CommandName': () => request.method,
    'MWG.SetCommandName': value => {
      if (!value.trim()) return
      request.method = value.trim()
      trace(tr('Méthode HTTP') + ' → ' + request.method)
    },
    'MWG.RequestFirstLine': firstLine,
    'MWG.ProtocolAndVersion': message => message.version,
    'MWG.ConnectionProtocol': () => url.protocol.slice(0, -1).toUpperCase(),
    'MWG.HTTPTunnelEnabled': () => tunnel,
    'MWG.EnableHTTPTunnel': () => { tunnel = true },
    'MWG.EnableWebSocketSupport': () => { webSocketSupport = true },
    'MWG.ProtocolIsWebSocket': webSocket,
    'MWG.Url': () => url,
    'MWG.InternalOriginalURL': () => originalUrl,
    'MWG.SetOriginalInternalUrl': value => { originalUrl = value },
    'MWG.Set': (target, value) => assign(target, webURL(value)),
    'MWG.SetRaw': (target, value) => assign(target, webURL(value), value),
    'MWG.SetHost': (target, host) => {
      if (!host || /[\/\\?#@\s]/.test(host)) throw Error(tr('Nom d’hôte HTTP invalide.'))
      const next = new URL(target.href)
      const parsed = webURL(next.protocol + '//' + host)
      next.hostname = parsed.hostname
      if (/:\d+$/.test(host)) next.port = parsed.port
      assign(target, next)
    },
    'MWG.SetParameter': (_, key, value) => {
      const next = new URL(url.href)
      next.searchParams.set(key, value)
      checkLength(next.href.length)
      assign(url, next)
    },
    'MWG.Host': u => u.hostname,
    'MWG.HostIsIP': u => hostInfo(u).isIp === true,
    'MWG.Domain': domain,
    'MWG.DomainSuffix': suffix,
    'MWG.Protocol': u => u.protocol.slice(0, -1),
    'MWG.Port': u => Number(u.port || (u.protocol === 'https:' ? 443 : 80)),
    'MWG.Path': u => full(u.pathname),
    'MWG.Raw': u => full(u?.raw ?? u?.href ?? ''),
    'MWG.ToString': u => full(u?.href ?? ''),
    'MWG.FileName': u => full(u.pathname.split('/').pop()),
    'MWG.FileExtension': u => full(u.pathname.match(/\.([^./]+)$/)?.[1] || ''),
    'MWG.Parameter': (u, key) => full(u.searchParams.get(key) ?? ''),
    'MWG.HasParameter': (u, key) => full(u.searchParams.has(key)),
    'MWG.Parameters': u => full([...u.searchParams].map(([key, value]) => key + '=' + value)),
    'MWG.ParameterString': u => full(u.search),
    'MWG.HostIsSubdomainOfAny': (u, domains) => {
      const domain = domains.find(d => u.hostname.endsWith('.' + d.toLowerCase()))
      record('MWG.HostIsSubdomainOfAny', domain)
      return domain !== undefined
    },
    'MWG.Headers': message => message === response ? response.headers : full(message.headers),
    'MWG.BlockHeaders': () => blockHeaders,
    'MWG.Keys': h => h.labels(),
    'MWG.Get': (h, k) => h.get(k.toLowerCase())?.[0] ?? '',
    'MWG.GetAll': (h, k) => [...(h.get(k.toLowerCase()) ?? [])],
    'MWG.GetAllCookies': cookies,
    'MWG.GetCookie': (h, k) => cookies(h).get(k) ?? '',
    'MWG.GetHTTPHeader': h => new Map([...h].map(([key, values]) => [key, [...values]])),
    'MWG.GetHTTPOriginalHeaders': h => h.original,
    'MWG.HasHeader': (h, k) => h.has(k.toLowerCase()),
    'MWG.Add': (h, k, v) => {
      const values = Array.isArray(v) ? v : [v]
      checkLength(h.lines().length + values.reduce((n, item) => n + k.length + item.length + 4, 0))
      h.add(k, v)
      trace(tr('En-tête ajouté · ') + k)
    },
    'MWG.Remove': (h, k) => {
      h.delete(k.toLowerCase())
      trace(tr('En-tête retiré · ') + k)
    },
    'MWG.RemoveAll': h => h.clear(),
    'MWG.RemoveAllStartWith': (h, prefix) => {
      for (const key of h.keys()) if (key.startsWith(prefix.toLowerCase())) h.delete(key)
    },
    'MWG.StatusCode': message => message.status,
    'MWG.SetHTTPStatusCode': n => {
      if (!validStatus(n)) throw Error(tr('Le statut HTTP doit être compris entre 100 et 599.'))
      getResponse().status = n
      trace(tr('Statut HTTP → ') + n)
    },
    'MWG.Redirect': redirectTo,
    'MWG.GenerateResponse': (...args) => {
      // La surcharge historique ignore le NUMBER et génère elle aussi un statut 200.
      send(200, args.at(-1))
      stop('responded', 'HTTP 200 · ' + tr('Réponse générée'))
    },
    ...bodyAPI(request, current, getResponse),
  }
  return {
    api, url, full, snapshot,
    get current() { return current },
    get isResponse() { return isResponse },
    get received() { return received },
    receiveResponse() {
      receive()
      return bodyAPI(request, current, getResponse)
    },
  }
}
