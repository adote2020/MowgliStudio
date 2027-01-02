import { tr } from './i18n.js'

export const isResponseCycle = ctx =>
  (ctx.trigger === 'EmbeddedObject' ? ctx.initial : ctx.trigger) === 'Web.Response'

export const autoResponse = ctx => ctx.trigger === 'Web.Request' && ctx.autoResponse !== false

export const byteLength = text => new TextEncoder().encode(text).length
export const validStatus = status => /^[1-5]\d\d$/.test(status)
export const noPayload = (method, status) =>
  method === 'HEAD' || Number(status) < 200 || Number(status) === 204 || Number(status) === 304

export const responseExamples = [
  ['200', 'Page HTML', 'text/html', 'Content-Language: fr\nCache-Control: no-cache\nSet-Cookie: lang=fr; Path=/; SameSite=Lax',
    '<!doctype html>\n<html lang="fr">\n  <head><title>Portail</title></head>\n  <body>\n    <h1>Bienvenue</h1>\n    <p>La page est disponible.</p>\n  </body>\n</html>'],
  ['200', 'API JSON', 'application/json', 'Cache-Control: no-store\nX-Request-ID: demo-42\nSet-Cookie: session=demo; Path=/; HttpOnly\nSet-Cookie: lang=fr; Path=/',
    { status: 'ok', user: 'alice', roles: ['Reader', 'Editor'] }],
  ['302', 'Redirection', 'text/html', 'Location: https://example.org/login', '<p>Redirecting…</p>'],
  ['401', 'Authentification requise', 'application/json', 'WWW-Authenticate: Bearer realm="demo"', { error: 'authentication_required' }],
  ['403', 'Accès refusé', 'text/html', 'Content-Language: fr', '<html lang="fr"><body><h1>Accès refusé</h1></body></html>'],
  ['404', 'Page introuvable', 'application/json', 'Cache-Control: no-cache', { error: 'not_found' }],
  ['429', 'Trop de requêtes', 'application/json', 'Retry-After: 60', { error: 'rate_limit', retryAfter: 60 }],
  ['500', 'Erreur du serveur', 'application/json', 'X-Request-ID: demo-500', { error: 'internal_error' }],
].map(([status, title, type, extra, body]) => ({
  title, status, responseHeaders: 'Server: Studio/1.0\nContent-Type: ' + type + '; charset=utf-8\n' + extra,
  responseBody: typeof body === 'string' ? body : JSON.stringify(body, null, 2),
}))

export function withExample(ctx, { status, responseHeaders, responseBody }) {
  const trigger = autoResponse(ctx) || isResponseCycle(ctx) ? ctx.trigger : 'Web.Response'
  return { ...ctx, trigger, status, responseHeaders, responseBody }
}

export function responseFormat(headers) {
  const type = /^content-type:[ \t]*([^;\r\n]*)/im.exec(headers)?.[1].trim().toLowerCase() ?? ''
  if (type === 'text/html') return 'HTML'
  if (type.endsWith('/json') || type.endsWith('+json')) return 'JSON'
  return type === 'text/plain' ? 'Text' : 'Other'
}

export function withFormat(headers, format) {
  const media = { HTML: 'text/html', JSON: 'application/json', Text: 'text/plain' }[format]
  const lines = headers.split(/\r?\n/).filter(line => !/^content-type:/i.test(line) && line.trim())
  if (media) lines.unshift('Content-Type: ' + media + '; charset=utf-8')
  return lines.join('\n')
}

export function responseError({ status, responseHeaders = '', responseBody = '' }) {
  if (!validStatus(status)) return tr('Le statut HTTP doit être compris entre 100 et 599.')
  if (responseHeaders.split(/\r?\n/).some(line => line.trim() && !/^[!#$%&'*+.^_|\x60~0-9A-Za-z-]+:[^\r\n]*$/.test(line)))
    return tr('En-tête incorrect. Format attendu : Nom: valeur')
  if (responseHeaders.length > 100000 || byteLength(responseBody) > 100000)
    return tr('Valeur trop volumineuse.')
  return ''
}
