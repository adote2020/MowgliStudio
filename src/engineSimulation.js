import { engineNames, engineProfile, validateEngines } from './engineSettings.js'
import { isResponseCycle } from './internet.js'
import { tr } from './i18n.js'

const list = values => [...new Set(values.map(v => v.trim()).filter(Boolean))]
const locations = { headers:1, body:2, both:3 }
const severity = ['Info','Warning','Minor','Major','Critical']
export function engineConfigured(ctx, name) {
  const engine = name.includes('DLP') ? 'dlp'
    : /^(RBI|UCE)\./.test(name) ? 'rbi'
    : /^MWG\.(BodyInfected|MalwareProbability|VirusNames|AVMitreTags|Antimalware)/.test(name) ? 'av' : 'ssl'
  const scope = isResponseCycle(ctx) ? 'response' : 'request'
  return Boolean(ctx.engines?.[scope]?.[engine] || ctx.engines?.common?.[engine])
}
const rbiPolicies = [
  'ApplyClipboardPolicy','ApplyFullIsolationSettings','PermitDownloadToLocalBrowser','SetBlockPasswordManager',
  'SetBlockPrinting','SetClipboardPolicyBlock','SetClipboardPolicyPermit','SetDownloadFileControlBlock',
  'SetDownloadFileControlPermit','SetIsolatationIndicatorColor','SetIsolationIndicatorWidth','SetPopupTitle',
  'SetShowBorder','SetShowDialog','SetShowLogo','SetShowSessionLoadingScreen','SetSiteReadOnly','SetStayIsolatedList',
  'SetUploadFileControlBlock','SetUploadFileControlPermit','SetWatermarking',
]

// État propre à une transaction. Seuls les résultats de test sont consultés.
export function engineAPI(ctx, http, trace) {
  const settings = validateEngines(ctx.engines)
  const scope = () => http.isResponse ? 'response' : 'request'
  const profile = engine => engineProfile(settings, scope(), engine)
  function read(engine) {
    const data = profile(engine)
    if (!data) throw Error(tr('Configurez le moteur dans Simulateur → Moteurs') + ' · ' + engineNames[engine])
    return data
  }
  const action = (name, ...args) => trace(name + (args.length ? ' · ' +
    args.map(a => a?.id ?? (typeof a === 'string' ? a : JSON.stringify(a))).join(' · ').slice(0,500) : ''))
  const av = () => read('av')
  const rbi = () => read('rbi')
  const tls = () => read('ssl')
  let clientApplied = false, marked = false
  const app = { name:'Local' }
  const classifier = { calls:0, bypass:[] }
  let customBody, customScope
  function scan(kind, text, mask = locations.body, target) {
    const cfg = read('dlp')
    const empty = { classes:[], terms:[] }
    const message = http.current
    if (target) {
      const mime = message.headers.get('content-type')?.[0]?.split(';')[0].trim().toLowerCase()
      const ext = http.url.pathname.split('/').pop().split('.').at(-1).toLowerCase()
      if (target.bypass.some(v => v.toLowerCase() === mime || v.toLowerCase().replace(/^\./,'') === ext)) return empty
      target.calls++
    }
    const where = text === undefined ? locations[cfg.location] & mask : locations.body
    if (!where) return empty
    const terms = list(kind === 'dictionary' ? cfg.dictionary : cfg.terms)
    let matches = terms
    if (cfg.literal) {
      const body = target && customScope === scope() ? customBody : message.body.toJSON()
      const source = (text ?? [(where & 1) ? message.headers.lines() : '', (where & 2) ? body : ''].join('\n')).toLowerCase()
      matches = terms.filter(term => source.includes(term.toLowerCase()))
    }
    return {
      classes: kind === 'dictionary' || (cfg.literal && !matches.length) ? [] : list(cfg.classes),
      terms: matches,
    }
  }
  const match = (c, id, mask = locations.both) => scan('classification', undefined, mask, c).classes.includes(id)
  const cn = () => tls().cn.trim() || http.url.hostname
  const wildcard = name => name.startsWith('*.')
  function matchesHost(_, host) {
    const target = host.toLowerCase()
    return [cn(), ...list(tls().altNames)].some(raw => {
      const name = raw.toLowerCase()
      return name === target || (wildcard(name) && target.includes('.') && target.slice(target.indexOf('.')) === name.slice(1))
    })
  }
  const api = {
    'MWG.BodyInfected': () => av().infected,
    'MWG.VirusNames': () => list(av().names),
    'MWG.MalwareProbability': () => av().probability,
    'MWG.AVMitreTags': () => list(av().tags),
    'MWG.AntimalwareEnableStreamScanner': (...args) => action('MWG.AntimalwareEnableStreamScanner', ...args),

    'MWG.DLPClassificationMatches': (_, text) => scan('classification',text).classes.length > 0,
    'MWG.DLPClassificationMatchedClassifications': (_, text) => scan('classification',text).classes,
    'MWG.DLPClassificationMatchedTerms': (_, text) => scan('classification',text).terms,
    'MWG.DLPDictionaryMatches': (_, text) => scan('dictionary',text).terms.length > 0,
    'MWG.DLPDictionaryMatchedTerms': (_, text) => scan('dictionary',text).terms,
    'MWG.GetDLPClassifier': () => classifier,
    'DLP.ScanAttachments': () => locations.body,
    'DLP.ScanHeaders': () => locations.headers,
    'DLP.ScanEverywhere': () => locations.both,
    'DLP.Match': match,
    'DLP.LocationMatch': match,
    'DLP.DLPServiceCallCount': c => c.calls,
    'DLP.SetBody': (_, body) => {
      customBody = body.toString()
      customScope = scope()
      action('DLP.SetBody', body.bytes.length)
    },
    'DLP.SetBypassList': (c, values) => { c.bypass = [...values] },
    'DLP.StartRoutine': (_, name) => ({ name, rule:'', matches:[] }),
    'DLP.StartRule': (collector, name) => { collector.rule = name },
    'DLP.Add': (collector, level, label = '') => {
      if (collector.matches.length >= 1000) throw Error(tr('Valeur trop volumineuse.'))
      collector.matches.push({ rule:collector.rule, level, label })
    },
    'DLP.HasAtLeast': (collector, threshold) => collector.matches.some(m => m.level >= threshold),
    'DLP.CreateIncident': (_, collector, name) => action('DLP.CreateIncident', name, collector.name, collector.matches.length),

    'RBI.GetRequestID': () => rbi().requestId,
    'RBI.GetSessionID': () => rbi().sessionId,
    'RBI.GetTabID': () => rbi().tabId,
    'RBI.InSessionCreation': () => rbi().creating,
    'RBI.IsFullIsolationSession': () => rbi().full,
    'RBI.IsInIsolation': () => rbi().isolated,
    'RBI.MustBeIsolated': () => rbi().required,
    'RBI.HasUserIsolateAllSeat': () => rbi().seat,
    'RBI.LicensedFullIsolationSeats': () => rbi().licenses,
    'RBI.GetIsolateAllSeatInfo': () => ({ licensed:rbi().licenses, used:rbi().used, assigned:rbi().seat }),
    'UCE.GetPrivateApp': () => app,
    'UCE.IsMarkedForRBI': () => marked || rbi().marked,
    'UCE.MarkForRBI': () => { marked = true; action('UCE.MarkForRBI') },

    'MWG.CreateCertificateAuthorityList': () => [],
    'MWG.IsSSLClientContextApplied': () => clientApplied || tls().applied,
    'MWG.SetSSLHandlingAsWebServer': value => action('MWG.SetSSLHandlingAsWebServer',value),
    'MWG.ClientCertRequested': () => tls().clientRequested,
    'MWG.GetSSLClientCertificateSerial': () => tls().clientSerial,
    'MWG.HasMatchingCertificate': matchesHost,
    'MWG.ServerCertCN': cn,
    'MWG.ServerCertCNHasWildCard': () => wildcard(cn()),
    'MWG.ServerCertAlternativeCNs': () => list(tls().altNames),
    'MWG.ServerCertDaysExpired': () => tls().days,
    'MWG.ServerCertValidityDays': () => tls().validity,
    'MWG.IsServerCertSelfSigned': () => tls().selfSigned,
    'MWG.ServerCertSha1Digest': () => tls().sha1,
    'MWG.ServerCertSha256Digest': () => tls().sha256,
    'MWG.ServerCertSignatureMethod': () => tls().signature,
    'MWG.ServerChainComplete': () => tls().complete,
    'MWG.ServerChainContainsExpiredCA': () => tls().expiredCA,
    'MWG.ServerChainContainsRevoked': () => tls().revoked,
    'MWG.ServerChainContainsViolation': () => {
      const c = tls()
      return c.violation || c.revoked || c.expiredCA || !c.complete || c.days < 0 || !c.trusted || !c.known
    },
    'MWG.ServerChainFirstKnownCAIsTrusted': () => tls().known && tls().trusted,
    'MWG.ServerChainFoundKnownCA': () => tls().known,
    'MWG.ServerChainIssuerCNs': () => list(tls().issuers),
    'MWG.ServerChainLength': () => list(tls().issuers).length + 1,
    'MWG.ServerChainRevocationStatiKnown': () => tls().revocationKnown,
    'MWG.ServerChainSignatureAlgorithms': () => tls().algorithms.map(a => a.trim()).filter(Boolean),
    'MWG.ServerHostAndCert': () => http.url.hostname + '|' + (tls().sha256 || cn()),
    'MWG.ServerOnlyCert': () => tls().sha256 || cn(),
    'MWG.ServerKeyExChangeBits': () => tls().serverBits,
    'MWG.SSLClientCipher': () => tls().clientCipher,
    'MWG.SSLClientCipherKeyExchangeBits': () => tls().clientBits,
    'MWG.SSLClientProtocol': () => tls().clientProtocol,
    'MWG.SSLServerCertificateChain': () => tls().chain,
    'MWG.SSLServerCipher': () => tls().serverCipher,
    'MWG.SSLServerProtocol': () => tls().serverProtocol,
  }
  for (const suffix of ['FwdProxy','RevProxy']) {
    const name = 'MWG.SetSSLClientContext' + suffix
    api[name] = setting => { clientApplied = true; action(name,setting) }
  }
  severity.forEach((key,i) => { api['DLP.Severity' + key] = () => i + 1 })
  for (const key of ['SaveEvidence','SaveEvidenceEx','SetEvidenceTimeOut','SetScanTimeOut']) {
    api['DLP.' + key] = (c, ...args) => {
      c[key] = args
      action('DLP.' + key, ...args)
    }
  }
  for (const key of rbiPolicies) api['RBI.' + key] = (...args) => action('RBI.' + key, ...args)
  return api
}

export const engineMethods = new Set(Object.keys(engineAPI({},{})))
export function engineStatus(name, result) {
  if (result === 'VOID' || name.startsWith('MWG.ServerChain') || name.startsWith('DLP.Scan') ||
      name.startsWith('DLP.Severity') || ['MWG.HasMatchingCertificate','MWG.ServerHostAndCert','MWG.ServerOnlyCert',
        'RBI.GetIsolateAllSeatInfo','UCE.GetPrivateApp','DLP.DLPServiceCallCount'].includes(name)) return 'partial'
  if (['MWG.CreateCertificateAuthorityList','MWG.GetDLPClassifier','DLP.StartRoutine','DLP.HasAtLeast'].includes(name))
    return 'available'
  return 'configurable'
}
