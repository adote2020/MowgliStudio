import { httpTransaction } from './httpSimulation.js'
import { autoResponse } from './internet.js'
import { engineAPI, engineConfigured, engineMethods, engineStatus } from './engineSimulation.js'
import { cloudAPI } from './cloudSimulation.js'
import { executionAPI, Setting, ParameterList, PolicyError, readProperty, variant } from './executionSimulation.js'
import { createNetwork, networkFunctions } from './networkSimulation.js'
import { dateAPI } from './dateSimulation.js'
import { calculationAPI } from './calculations.js'
import { activeClock, stopwatchAPI } from './timing.js'
import { DataRef, encodingAPI } from './encodingSimulation.js'
import { tr } from './i18n.js'
import { defaults } from './samples.js'
import { applicationType, cloudServiceId, settingTypes } from './configuration.js'
import { textAPI, checkLength } from './textSimulation.js'
import { vectorOperations } from './vectorSimulation.js'
import { regexAPI } from './regexSimulation.js'
import { RE2JS } from 're2js'
import { createRuleFlow } from './ruleFlow.js'
import { indexDirectory, userKey, withDirectory } from './azureDirectory.js'
import { ROOT_POLICY, breakpointExpression } from './language.js'
import { writeLocations } from './watch.js'
import { jsonAPI } from './jsonSimulation.js'
import { conversionAPI, networkAPI, InternalVariant, convertVariant } from './dataSimulation.js'
import { privateAppAPI, privateAppMethods } from './privateApps.js'
import { createUCEServices } from './uceServices.js'
import { transferMatch, transferType } from './fileTransfers.js'
import { wildcard, validSmartMatch, smartEntry, matchContext, listSearchAPI } from './listMatches.js'
import { coveredBy, inRange, lookups, resolveList, listValue } from './lists.js'
import { simulatedCategories } from './urlCategories.js'
import { mediaAPI, mediaVector } from './mediaSimulation.js'
import { isEnabled, skippedRuleset, skippedTransaction } from './ruleSettings.js'

// Ces procédures enregistrent l’activation demandée sans effectuer de traitement distant.
const activations = new Set([
  'MWG.SetNextHopProxy',
  'MWG.ProxyControl',
  'MWG.Enable',
  'MWG.EnableCertificateVerification',
  'MWG.EnableContentInspection',
  'MWG.EnableDataTrickling',
  'MWG.EnableHTMLOpener',
  'MWG.EnableOpener',
  'MWG.EnablePreserveServerCert',
  'MWG.EnableProgressPage',
  'MWG.EnableSafeSearchEnforcer',
  'MWG.SetInternalGTISettings',
])
function display(v) {
  if (v instanceof DataRef) return v.toString()
  if (v instanceof InternalVariant) return display(v.value)
  if (v instanceof Setting) return v.id
  if (v instanceof Map) return JSON.stringify([...v])
  if (typeof v === 'object' && !(v instanceof URL)) return JSON.stringify(v)
  return typeof v === 'boolean' ? String(v).toUpperCase() : String(v)
}
const blank = (t) =>
  t === 'STRING'
    ? ''
    : t === 'BOOLEAN'
      ? false
      : t === 'NUMBER'
        ? 0
        : t.startsWith('VECTOR') || t === 'RegExJSi.List'
          ? []
          : t.startsWith('MAP')
            ? new Map()
            : undefined
const lower = (s) => s.toLowerCase()

function splitString(text, delimiter, option) {
  if (option === true) {
    // Chaque caractère est un séparateur littéral, y compris les caractères spéciaux.
    const separators = new Set(delimiter)
    const parts = []
    let start = 0, offset = 0
    for (const char of text) {
      if (separators.has(char)) {
        parts.push(text.slice(start, offset))
        start = offset + char.length
      }
      offset += char.length
    }
    parts.push(text.slice(start))
    return parts
  }
  const parts = delimiter === '' ? Array.from(text) : text.split(delimiter)
  if (typeof option !== 'string' || !option) return parts
  const trim = new Set(option)
  return parts.map(part => {
    const chars = Array.from(part)
    let start = 0, end = chars.length
    while (start < end && trim.has(chars[start])) start++
    while (end > start && trim.has(chars[end - 1])) end--
    return chars.slice(start, end).join('')
  })
}

function joinValues(type, values, other) {
  // La signature résolue distingue la conversion en STRING de la concaténation de listes.
  if (type !== 'STRING') {
    if (values.length + other.length > 100000) throw Error(tr('Valeur trop volumineuse.'))
    return values.concat(other)
  }
  const length = values.reduce((size, item) => size + item.length, Math.max(0, values.length - 1) * other.length)
  if (length > 100000) throw Error(tr('Valeur trop volumineuse.'))
  return values.join(other)
}

const sorted = new WeakSet()
function sortVector(a, sort) {
  if (sort) {
    a.sort((x, y) => (x === y ? 0 : x < y ? -1 : 1))
    sorted.add(a)
  }
  return a
}
function readFixtures(text, trace) {
  let fixtures
  try {
    fixtures = JSON.parse(text?.trim() || '{}')
  } catch {
    fixtures = null
  }
  // Un ancien brouillon ne peut plus être corrigé depuis le panneau de simulation.
  if (!fixtures || Array.isArray(fixtures) || typeof fixtures !== 'object') {
    trace(tr('Valeurs de test du projet ignorées · objet JSON invalide.'), undefined, 'warn')
    fixtures = {}
  }
  function compatible(v, t) {
    if (t.startsWith('VECTOR<'))
      return Array.isArray(v) && v.every((item) => compatible(item, t.slice(7, -1)))
    if (t === 'MWG.UrlCategory') return typeof v === 'string'
    return ['BOOLEAN', 'NUMBER', 'STRING'].includes(t) && typeof v === lower(t)
  }
  return ({ name, type }, args, fallback) => {
    // Une réponse par identifiant évite de confondre deux moteurs du même type.
    if (args[0] instanceof Setting) {
      const id = args[0].id
      const values = fixtures[name]
      if (!values || typeof values !== 'object' || !Object.hasOwn(values, id)) {
        if (fallback) return fallback()
        throw Error(name + tr(' · aucun résultat de test disponible pour « ') + id + tr(' » dans ce projet.'))
      }
      args = [id]
    }
    const unsupported = () => {
      throw Error(name + tr(' · appel non simulé localement.'))
    }
    if (!Object.hasOwn(fixtures, name) && fallback) return fallback()
    if (!Object.hasOwn(fixtures, name) || type === 'VOID' || args.length > 1) unsupported()
    let value = fixtures[name]
    if (args.length) {
      if (
        typeof args[0] !== 'string' ||
        value == null ||
        typeof value !== 'object' ||
        !Object.hasOwn(value, args[0])
      ) {
        if (fallback) return fallback()
        unsupported()
      }
      value = value[args[0]]
    }
    if (!compatible(value, type)) throw Error(name + tr(' · donnée SSE simulée de type ') + type + tr(' attendue.'))
    trace(tr('Donnée SSE fournie · ') + name)
    return value
  }
}
export function parseClientInfo(text) {
  let value
  try {
    value = JSON.parse(text?.trim() || '{}')
  } catch {
    return { error: tr('SCP Client Info contient du JSON invalide. Vérifiez les guillemets, les virgules et les antislashs.') }
  }
  if (!value || typeof value !== 'object' || Array.isArray(value))
    return { error: tr('SCP Client Info attend un objet JSON entre accolades.') }
  return { value }
}

function localAPI(c, stop, trace, compileRegex, configs = [], state = {}) {
  const http = httpTransaction(c, stop, trace, state.record)
  const network = createNetwork(c, http, trace)
  state.hasEgress = () => network.hasEgress
  const uce = createUCEServices(c.uce?.services, http, network, trace, stop, state.now)
  const { url, full } = http
  const media = () => mediaAPI(c, url, http.current, http.isResponse, trace, full)
  state.receiveResponse = () => ({ ...http.receiveResponse(), ...media() })
  const categories = simulatedCategories(c)
  const clientInfo = parseClientInfo(c.scpClientInfo)
  if (clientInfo.error) throw Error(clientInfo.error)
  let username = c.user ?? ''
  // Un nom distinctif AD occupe une ligne entière, virgules comprises.
  let userGroups = (c.groups ?? '')
    .split(/[\r\n]+/)
    .flatMap((line) => (/^\s*CN\s*=/i.test(line) ? [line] : line.split(',')))
    .map((group) => group.trim())
    .filter(Boolean)
  const vec = (a, v) => sortVector(v, sorted.has(a))
  return {
    ...executionAPI(c, state, () => username, clientInfo.value, trace),
    ...http.api,
    ...engineAPI(c, http, trace),
    ...privateAppAPI(c, http, trace, state.record),
    ...uce.api,
    ...network.api,
    ...cloudAPI(c, http, configs.find(config => config.id === cloudServiceId)?.value, trace),
    ...dateAPI(c),
    ...calculationAPI(c.randomSeed, state.probing),
    ...stopwatchAPI(state.now),
    ...encodingAPI(trace),
    httpSnapshot: () => ({ ...http.snapshot(), network: network.snapshot(), coaching: uce.snapshot() }),
    'MWG.UrlCategories': (_, target) => {
      if (target !== undefined && new URL(target).href !== url.href)
        throw Error(tr('Catégories indisponibles pour une autre URL que l’URL cible.'))
      if (!categories.length && !c.urlCategories)
        throw Error(tr('Renseignez « Catégories URL simulées » dans le simulateur.'))
      return [...categories]
    },
    'MWG.Category': (u) => {
      if (u !== url) throw Error(tr('Catégorie indisponible pour une autre URL que l’URL cible.'))
      if (!categories.length)
        throw Error(tr('Catégorie URL simulée absente. Sélectionnez au moins une catégorie dans le simulateur.'))
      return categories[0]
    },
    'MWG.Username': () => username,
    'MWG.SetUserName': (value) => {
      // Ignorer les substituts isolés qui ne représentent pas du texte UTF-8 valide.
      if (/[\uD800-\uDFFF]/u.test(value)) return
      trace('MWG.SetUserName · ' + quoted(username) + ' → ' + quoted(value))
      username = value
    },
    'MWG.UserGroups': () => [...userGroups],
    'MWG.SetUserGroups': (groups) => {
      userGroups = [...groups]
      trace(tr('Groupes utilisateurs → ') + quoted(userGroups))
    },
    'MWG.HostName': () => c.clientHostname ?? '',
    'MWG.ClientSystemInfo': () => clientInfo.value,
    ...networkAPI,
    ...conversionAPI(c),
    ...jsonAPI(trace),
    ...regexAPI(compileRegex, state.record),
    ...listSearchAPI(state.record),
    ...textAPI,
    'MWG.IsSmartMatchStringValid': validSmartMatch,
    ...media(),
    'MWG.Block': (reason, rule) => stop('blocked', rule ?? reason),
    'MWG.Exit': (reason) => stop('neutral', reason || tr('Déclencheur interrompu par MWG.Exit')),
    'MWG.Allow': (reason) => stop('allowed', reason),
    'Math.Pi': () => Math.PI,
    'Math.E': () => Math.E,
    'Math.Random': (a, b) => a + Math.random() * (b - a),
    'Math.Abs': Math.abs,
    'Math.Max': Math.max,
    'Math.Min': Math.min,
    'Math.Sqrt': value => {
      if (value < 0) trace(tr('Math.Sqrt · Racine carrée d’un nombre négatif. Résultat NaN.'), undefined, 'warn')
      return Math.sqrt(value)
    },
    'Math.Div': (a, b) => b === 0 ? Infinity : Math.trunc(a / b),
    'Math.Sgn': Math.sign,
    'Math.Pow': Math.pow,
    'Math.Round': value => Math.sign(value) * Math.round(Math.abs(value)),
    'Math.Ceil': Math.ceil,
    'Math.Floor': Math.floor,
    'Math.Modulus': (a, b) => a % b,
    ToString: (a, option) => {
      if (typeof a === 'number' && option !== undefined) {
        if (!Number.isInteger(option) || option < 0 || option > 100)
          throw Error(tr('Le nombre de décimales doit être un entier entre 0 et 100.'))
        return a.toFixed(option)
      }
      if (Array.isArray(a) && option !== undefined) return joinValues('STRING', a.map(String), option)
      return display(a)
    },
    ReplaceIfEmpty: (a, fallback) => a === undefined ? fallback : display(a) || fallback,
    ReplaceIfEquals: (a, match, replacement) => {
      const value = a === undefined ? '' : display(a)
      return value === match ? replacement : value
    },
    ToLower: lower,
    ToUpper: (a) => a.toUpperCase(),
    Length: (a) => a.length,
    StartsWith: (a, b) => a.startsWith(b),
    EndsWith: (a, b) => a.endsWith(b),
    StartsWithCaseInsensitive: (a, b) => lower(a).startsWith(lower(b)),
    EndsWithCaseInsensitive: (a, b) => lower(a).endsWith(lower(b)),
    EqualsCaseInsensitive: (a, b) => lower(a) === lower(b),
    Append: (a, b) => a + b,
    At: (a, n) => a[n] ?? '',
    Split: splitString,
    Add: (a, b) => vec(a, [...a, b]),
    Size: (a) => a.size ?? a.length,
    IsEmpty: (a) => (a.size ?? a.length) === 0,
    GetKeys: (a) => [...a.keys()],
    RemoveLast: (a) => vec(a, a.slice(0, -1)),
    SetSorted: (a, b) => sortVector([...a], b),
    IsSorted: (a) => sorted.has(a),
    Remove: (a, k) => {
      if (a instanceof Map) {
        const m = new Map(a)
        m.delete(k)
        return m
      }
      return vec(
        a,
        a.filter((_, i) => i !== k),
      )
    },
    Set: (a, k, v) =>
      a instanceof Map
        ? new Map(a).set(k, v)
        : vec(
            a,
            a.map((item, i) => (i === k ? v : item)),
          ),
    Valid: (a) => a !== undefined && !Number.isNaN(a),
  }
}

// La référence et l'interpréteur consultent les mêmes règles de résolution des surcharges.
function vectorOperation(name, args, record) {
  const [first, second] = args
  if (first === 'VECTOR<MediaType>' && Object.hasOwn(mediaVector, name)) return mediaVector[name]
  if (name === 'Contains' && first === 'VECTOR<Net.IPRange>' && second === 'VECTOR<Net.IP>')
    return (ranges, addresses) => {
      const ip = addresses.find(coveredBy(ranges))
      record(name, ip === undefined ? undefined : ranges.find(range => inRange(ip, range)))
      return ip !== undefined
    }
  if (name === 'Remove' && second === 'NUMBER' && args.length === 2) return
  if ((first?.startsWith('VECTOR<') || first === 'RegExJSi.List') && Object.hasOwn(vectorOperations, name))
    return vectorOperations[name]
}

const interpreterCalls = new Set([
  'MWG.SmartMatch', 'MWG.MapInList', 'MWG.MapMatchInList', 'MWG.ListLastMatches',
  'MWG.CreateParams', 'MWG.SetPropertyLongValue', 'MWG.SetUserDefinedInitDone', 'Utils.IsInPreRun',
  'MWG.CycleName', 'MWG.CycleTopName', 'MWG.AuthenticationSetRealm', 'MWG.AuthenticationSetMethod',
  'MWG.AuthenticationSetToken', 'MWG.SAMLSetRelayState', 'MWG.SetEnduserMessageLanguage',
  'MWG.EnableAgentlessPopup', 'LogExecutionError',
  'Get', 'Join', 'ToRegExJSi', 'RegExJSi.ToString', 'ContainsMatch', 'RoutineName', 'DEBUG',
  'MWG.SetUserDefinedVar', 'MWG.UserDefinedVar', 'MWG.SetPropertyValue', 'MWG.GetPropertyValue',
  'MWG.GetStringProperty', 'MWG.GetBooleanProperty', 'MWG.GetNumberProperty',
  'MWG.ConnectionVariablesAdd', 'MWG.ConnectionVariablesGet', 'MWG.ConnectionVariablesHave',
  'MWG.ConnectionVariablesRemove', 'MWG.LAST_USED_config', 'MWG.ToMWGSetting',
])
const cloudMethods = new Set(Object.keys(cloudAPI(defaults, { url: defaults.url })))
const executionMethods = new Set(Object.keys(executionAPI(defaults, {}, () => '', {})))
const configurable = new Set([
  'UCE.IngressCountry', 'UCE.LicensedSeats', 'UCE.CustomEgressAvailable', 'UCE.IsCoachingSessionActive',
  'UCE.ApplyCustomEgress', 'UCE.EnforceCustomEgressIP',
  ...[...executionMethods].filter(name => !interpreterCalls.has(name)),
  ...cloudMethods,
  ...privateAppMethods.filter(name => !['UCE.ContainsProfile','UCE.ApplyTagID','UCE.MarkForRBI'].includes(name)),
  ...networkFunctions,
  'DateTime.DayOfMonth', 'DateTime.DayOfWeek', 'DateTime.DayOfYear', 'DateTime.GetLocalTimezoneOffset',
  'MWG.DayOfMonthIsInRange', 'MWG.DayOfWeekIsInRange', 'MWG.DayOfYearIsInRange', 'MWG.GMTTimeIsInRange',
  'MWG.RandomNumber',
  'DateTime.Hour', 'DateTime.Minute', 'DateTime.Second', 'DateTime.MonthNumber', 'DateTime.Year',
  'DateTime.YearTwoDigits', 'DateTime.IsInRangeISO', 'DateTime.TimeIsInRange', 'DateTime.ToGMTString',
  'DateTime.ToISOString', 'DateTime.ToISOStringWithMs', 'DateTime.ToNumber', 'DateTime.ToWebReporterString',
  'ToIDString', 'ToWebUrlCategory', 'ToWebUrlCategoryList',
  'MWG.EndUserURL', 'MWG.EndUserURLGlobalResource', 'MWG.ProtocolFailureDescription', 'MWG.ProxyPort',
  'MWG.Request', 'MWG.Response', 'MWG.CurrentRequestOrResponse', 'MWG.ProtocolAndVersion',
  'MWG.GetHTTPOriginalHeaders', 'MWG.StatusCode', 'MWG.BodyData', 'MWG.RequestFirstLine',
  'MWG.BodySize', 'MWG.InternalOriginalURL', 'MWG.Headers', 'MWG.GetCookie', 'MWG.GetAllCookies',
  'MWG.GetUserAzureGroups', 'MWG.UrlCategories', 'MWG.Category', 'MWG.Username',
  'MWG.AuthenticationMethod', 'MWG.ClientIP', 'MWG.HostName', 'MWG.ClientSystemInfo', 'MWG.UserGroups',
  'MWG.Url', 'MWG.CommandName', 'MediaType.Ensured', 'MediaType.NotEnsured', 'Trigger', 'InitialTrigger',
])
const approximations = new Set([
  'UCE.GetOutboundConnectionInfo',
  'UCE.MarkForRBI',
  'MWG.IsSmartMatchStringValid', 'MWG.CacheListMatchInfo', 'MWG.StoreListMatchInfo',
  'MWG.GetPropertyValueWithConfig', 'MWG.SetErrorHandler', 'Error.Throw', 'MWG.LoggingSetStorageRegion',
  'MWG.SAMLCreateAuthnRequest', 'MWG.SAMLParseAuthnResponse', 'MWG.GetSAMLConfiguration',
  'MWG.SAMLGetRequestSetting', 'MWG.SAMLGetResponseSetting', 'MCP.Authenticate', 'MCP.GetSetting',
  'MWG.AuthenticationAddMethod', 'MWG.AuthenticationClearMethodList', 'MWG.AuthenticationClearNTLMCache',
  'MWG.SetApplicationActivity', 'MWG.ServiceAndActivityContained', 'RBI.ApplyRiskyWebSettings',
  'MWG.SetNextHopAddresses',
  'DateTime.ToString', 'DateTime.DateToString', 'DateTime.TimeToString', 'MWG.SortJSONArray',
  'ToShortString', 'ToDLPClassification', 'ToYouTubeVideoCategory', 'JSON.FromStringIgnoreErrors',
  'JSON.AsInt64', 'JSON.IsInt64',
  'MWG.SetRaw', 'MWG.GetHTTPHeader', 'MWG.Body', 'MWG.GetPOSTFormElement', 'MWG.ProtocolIsWebSocket',
  'MWG.EnableWebSocketSupport', 'MWG.EnableHTTPTunnel', 'MWG.BodyIsMultipartObject',
  'MWG.BodyHasMimeHeader', 'MWG.BodyHasMimeHeaderParameter', 'MWG.BodyMimeHeaderValue',
  'MWG.BodyMimeHeaderParameterValue', 'MWG.BodyFileName',
  'MWG.BodyFullFileName', 'MWG.BodyExtractedText', 'MWG.BodyWordCount', 'MWG.BodyTextLanguage',
  'MWG.BodyIsCompleteWithTimeout', 'MWG.BodyUncompressedSize',
  'MediaType.IsMagicBytesMismatch', 'MediaType.IsCompositeobject', 'MediaType.FromExtension',
  'MWG.GlobOrRegExToRegEx', 'MWG.X509CommonNameToRegEx', 'MWG.X509CommonNamesToRegExList',
  'TextLanguage', 'ToVolumeString', 'ToBoolVector', 'ToHostAndCertificate',
])
let apiNames
export function simulationStatus({ name, args, result }) {
  if (engineMethods.has(name)) return engineStatus(name, result)
  if (name === 'MWG.GetPropertyValue' && args.length === 2) return 'partial'
  if (vectorOperation(name, args)) return 'available'
  if (name === 'Contains' && args[0] === transferType) return 'configurable'
  if (activations.has(name)) return settingTypes.includes(args[0]) ? 'partial' : 'unavailable'
  if (approximations.has(name) || (name === 'MWG.Block' && args.length === 3)) return 'partial'
  if (configurable.has(name) || lookups.has(name)) return 'configurable'
  if (interpreterCalls.has(name) || (args[0] === 'MWG.InternalVariant' && name.startsWith('To'))) return 'available'
  apiNames ??= new Set(Object.keys(localAPI(defaults)))
  return apiNames.has(name) ? 'available' : 'unavailable'
}

function shorten(text, max = 2000) {
  return text.length > max ? text.slice(0, max) + '…' : text
}
const quoted = (v) => shorten(typeof v === 'string' ? JSON.stringify(v) : display(v), 300)

// Utiliser uniquement les résultats déjà évalués, y compris pour Math.Random et les appels SSE.
function explain(program, root, values) {
  const tests = []
  const source = (n) => shorten(program.source.slice(n.start, n.end), 500)
  function visit(n) {
    if (!values.has(n)) {
      tests.push({ expression: source(n), text: tr('Non évalué'), skipped: true })
      return
    }
    const value = values.get(n)
    if (n.op === 'AND' || n.op === 'OR') {
      visit(n.a)
      visit(n.b)
    } else if (n.op === 'NOT') {
      visit(n.x)
      tests.push({ expression: source(n), text: 'NOT ' + quoted(values.get(n.x)), value })
    } else if (n.kind === 'call' && n.name === 'Valid' && !values.has(n.args[0])) {
      tests.push({ expression: source(n), text: source(n) + tr(' · variable globale absente'), value })
    } else {
      const text =
        n.kind === 'binary'
          ? quoted(values.get(n.a)) + ' ' + n.op + ' ' + quoted(values.get(n.b))
          : n.kind === 'call' && n.args.length
            ? n.name + '(' + n.args.map((a) => quoted(values.get(a))).join(', ') + ')'
            : source(n)
      tests.push({ expression: source(n), text, value })
    }
  }
  visit(root)
  return tests
}

// L’interpréteur ne lance jamais le texte de la politique comme du JavaScript.
export function simulate(program, ctx) {
  return createSimulation(program, ctx).resume()
}

// Le générateur conserve la pile d'appels et les portées entre deux pauses.
export function createSimulation(program, ctx, readTime) {
  const clock = activeClock(readTime)
  const control = { now:clock.now }
  const execution = interpret(program, { ...ctx }, control)
  let final
  return {
    resume(breakpoints, step = false, conditional = true) {
      if (final) return final
      control.breakpoints = breakpoints
      control.conditional = conditional
      control.step = step
      clock.resume()
      try {
        const { value, done } = execution.next()
        if (done) final = value
        return value
      } finally {
        clock.pause()
      }
    },
  }
}

function* interpret(program, ctx, control) {
  let env = new Map(),
    current = 0,
    steps = 0,
    api,
    decision = 'neutral',
    reason = tr('Aucune décision explicite'),
    visited = 0
  const { resolveRoutine, includes, ruleset } = program
  let pending = []
  const globalNames = new Set(program.globals.map((s) => s.name))
  // Les noms sont connus à l’analyse, mais seules les déclarations exécutées sont partagées.
  const shared = new Set()
  // Ces mémoires indépendantes restent accessibles dans les CALL, INCLUDE et règles suivantes.
  const userDefined = new Map()
  const connection = new Map()
  const properties = new Map()
  let probing = false
  const matches = matchContext(() => probing, display)
  const state = { now:control.now, probing:() => probing, record:matches.record }
  const writers = new Map([
    ['MWG.SetUserDefinedVar', { store: userDefined, flag: 'userDefined', change: 'changedUserDefined' }],
    ['MWG.ConnectionVariablesAdd', { store: connection, flag: 'connection', change: 'changedConnection' }],
    ['MWG.SetPropertyValue', { store: properties, flag: 'property', change: 'changedProperty' }],
  ])
  writers.set('MWG.SetPropertyLongValue', writers.get('MWG.SetPropertyValue'))
  const directories = new Map()
  // Les variables et instantanés gardent le motif lisible. Le moteur reste local à la simulation.
  let lastRegex
  function compileRegex(pattern, name) {
    if (typeof pattern !== 'string') throw Error(name + tr(' · motif absent ou de type incompatible.'))
    if (lastRegex?.pattern() !== pattern) {
      try {
        lastRegex = RE2JS.compile(pattern)
      } catch (error) {
        throw Error(name + ' · ' + tr('Expression régulière invalide ou non prise en charge par RE2.') +
          ' ' + shorten(error.message, 300))
      }
    }
    return lastRegex
  }
  function withTemporaryVariables(values) {
    for (const entry of userDefined.values()) values.push(entry.info)
    for (const entry of connection.values()) values.push(entry.info)
    for (const entry of properties.values()) values.push(entry.info)
    return values
  }
  let routines = new Map(),
    vars = new Map()
  const frames = [],
    logs = [],
    done = Symbol()
  let fixture,
    lastSetting,
    evaluating,
    cells = 0,
    omitted = 0,
    droppedLogs = 0,
    lastRoutine
  const history = []
  const flow = createRuleFlow(ctx.trigger, control.now)
  // Capturer les valeurs avant toute sortie de portée. Les objets MWG peuvent être mutables.
  function capture(title, extra) {
    const values = []
    for (const [name, value] of env) {
      const info = vars.get(name)
      const item = typeof value === 'object' ? { ...info, value: shorten(display(value)) } : info
      if (item !== info && writeLocations.has(info)) writeLocations.set(item, writeLocations.get(info))
      values.push(item)
      vars.set(name, item)
    }
    withTemporaryVariables(values)
    return { title, trigger: ctx.trigger, file: program.file, line: current, routine: frames.join(' → '), flowId: flow.id, listMatch: matches.snapshot(), vars: values, ...extra }
  }
  function snapshot(title, extra = {}, terminal = false) {
    if (!terminal && (history.length >= 1000 || cells + env.size + userDefined.size + connection.size + properties.size > 40000)) {
      omitted++
      return
    }
    const state = capture(title, extra)
    cells += state.vars.length
    return history.push(state) - 1
  }
  const conditions = new WeakMap()
  function testPoint(n, text) {
    const line = current, setting = lastSetting
    let cached = conditions.get(n)
    if (cached?.text !== text) {
      cached = { text }
      conditions.set(n, cached)
    }
    if (cached.warned && !cached.node) return false
    try {
      if (!cached.node) {
        const live = [...env.keys()].map(name => vars.get(name))
        cached.node = breakpointExpression(text, program, line, live)
      }
      // Même évaluateur que IF, sans journal, dépense du budget ou changement de configuration.
      probing = true
      return evaluate(cached.node) === true
    } catch (error) {
      if (!cached.warned) {
        cached.warned = true
        probing = false
        current = line
        trace(tr('Point conditionnel ignoré') + ' · ' + text + ' · ' + error.message, undefined, 'warn')
      }
      return false
    } finally {
      probing = false
      current = line
      lastSetting = setting
    }
  }
  function* checkpoint(n) {
    const lines = control.breakpoints?.get(program.file)
    const condition = lines?.get?.(current)
    const hit = condition ? control.conditional && testPoint(n, condition) : lines?.has(current)
    if (!control.step && !hit) return
    const reason = hit && condition ? tr('Point conditionnel') + ' · ' + condition :
      hit ? tr('Point d’arrêt') : tr('Pas à pas')
    const previous = omitted ? null : history.at(-1)
    const live = capture(reason, {
      instruction: program.source.slice(n.t.from, n.t.from + 500).split('\n', 1)[0].trim(),
      changed: previous?.changed,
      changedUserDefined: previous?.changedUserDefined,
      changedConnection: previous?.changedConnection,
      changedProperty: previous?.changedProperty,
    })
    // Afficher la pause même si la trace est pleine, sans décaler les indices des journaux.
    yield {
      decision: 'paused', reason, trigger: ctx.trigger, file: program.file, line: current, steps,
      http: api?.httpSnapshot(),
      listMatches: matches.result(),
      flow: flow.read('paused', current),
      logs: [...logs], vars: live.vars, history: [...history, live], omitted,
    }
  }
  function trace(message, step, type = 'step') {
    if (probing) return
    if (logs.length < 500) logs.push({ file: program.file, line: current, message, step, type })
    else droppedLogs++
  }
  function stop(state, message) {
    decision = state
    reason = message
    throw done
  }
  function tick(node) {
    current = program.line(node.t.from)
    if (++steps > 25000) throw Error(tr('Limite de 25 000 opérations atteinte.'))
  }
  function evaluate(node) {
    const v = compute(node)
    evaluating?.set(node, v)
    return v
  }
  function requireGlobal(name) {
    if (globalNames.has(name) && !env.has(name))
      throw Error(tr('Variable globale « ') + name + tr(' » absente. Sa déclaration dans Root Policy n’a pas été exécutée.'))
  }
  function compute(node) {
    if (!probing) tick(node)
    const { kind, op, name, args } = node
    if (kind === 'literal') return node.value
    if (kind === 'setting')
      return node.config.type === applicationType ? node.config.value : new Setting(node.config.id)
    if (kind === 'var') {
      requireGlobal(name)
      if (!env.has(name))
        throw Error(
          tr('Variable « ') + name + tr(' » non initialisée') +
          (ruleset ? tr(' dans ce Ruleset. Vérifiez les déclencheurs et les règles ignorées.') : tr(' dans cette routine.')),
        )
      return env.get(name)
    }
    if (kind === 'list') return listValue(node.list)
    if (kind === 'vector') return node.items.map(evaluate)
    if (kind === 'map') return new Map(node.pairs.map((p) => p.map(evaluate)))
    if (kind === 'external') throw Error(tr('Ressource SSE externe indisponible.'))
    if (kind === 'unary') return op === 'NOT' ? !evaluate(node.x) : -evaluate(node.x)
    if (kind === 'binary') {
      const a = evaluate(node.a)
      if (op === 'AND') return a && evaluate(node.b)
      if (op === 'OR') return a || evaluate(node.b)
      const b = evaluate(node.b)
      current = program.line(node.t.from)
      switch (op) {
        case '+':
          return a + b
        case '-':
          return a - b
        case '*':
          return a * b
        case '/':
          if (b === 0) throw Error(tr('Division par zéro.'))
          return a / b
        case '<':
          return a < b
        case '>':
          return a > b
        case '<=':
          return a <= b
        case '>=':
          return a >= b
        default: {
          const eq = a instanceof DataRef && b instanceof DataRef
            ? a.bytes.length === b.bytes.length && a.bytes.every((byte, i) => byte === b.bytes[i])
            : typeof a === 'object' ? display(a) === display(b) : a === b
          return op === '==' ? eq : !eq
        }
      }
    }
    if (name === 'Valid' && args[0]?.kind === 'var' && globalNames.has(args[0].name) && !env.has(args[0].name))
      return false
    const params = args.map(evaluate)
    current = program.line(node.t.from)
    if (name === 'ToString' && args[0].type === 'JSON') return JSON.stringify(params[0]) ?? ''
    if (name === 'Join') return joinValues(node.type, ...params)
    if (name === 'ToRegExJSi') {
      const input = params[0]
      if (input instanceof InternalVariant && !['STRING', 'RegExJSi'].includes(input.type))
        throw Error('ToRegExJSi · ' + tr('Type RegExJSi ou STRING attendu, ') + input.type + tr(' reçu.'))
      return compileRegex(input instanceof InternalVariant ? input.value : input, name).pattern()
    }
    if (name === 'RegExJSi.ToString') return params[0]
    if (name === 'MWG.ServiceAndActivityContained') return api[name](params[0], args[0].type)
    if (name === 'MWG.ListLastMatches') return matches.read()
    if (name === 'MWG.CacheListMatchInfo') return matches.remember(...params)
    if (name === 'MWG.StoreListMatchInfo') {
      matches.store(params[0])
      const title = name + '(' + quoted(params[0]) + ')'
      trace(title, snapshot(title))
      return
    }
    if (name === 'MWG.MapInList' || name === 'MWG.MapMatchInList') {
      const [keys, values, input] = params
      const index = name === 'MWG.MapInList' ? keys.indexOf(input) : keys.findIndex(key => wildcard(key, input))
      const mapped = values[index] ?? ''
      matches.record(name, keys[index], index < 0 ? undefined : mapped)
      return mapped
    }
    if (name === 'MWG.SmartMatch') {
      const entry = smartEntry(...params)
      matches.record(name, entry)
      return entry !== undefined
    }
    if (name === 'ContainsMatch' ||
        (name === 'Find' && args[0].type === 'VECTOR<STRING>' && args[1].type === 'RegExJSi')) {
      const regex = compileRegex(params[1], name)
      const media = args[0].type === 'VECTOR<MediaType>'
      const index = params[0].findIndex(value => media ? regex.matches(value) : regex.matcher(value).find())
      matches.record(name, params[0][index])
      return name === 'Find' ? index : index >= 0
    }
    if (name === 'RoutineName') {
      // Comme pour INCLUDE, une règle .mwg sans en-tête prend le nom du fichier.
      return frames.at(-1) ?? program.file?.match(/^(.*)\.mwg$/i)?.[1] ?? ''
    }
    const writer = writers.get(name)
    if (writer) {
      const [key, value] = params
      const text = display(value)
      if (text.length > 100000) throw Error(tr('Valeur trop volumineuse.'))
      // Remplacer l'entrée entière pour préserver les étapes antérieures du débogueur.
      const info = { name: key, type: args[1].type, value: shorten(text), [writer.flag]: true }
      writeLocations.set(info, { file: program.file, line: current })
      const stored = writer.store === connection ? value : new InternalVariant(info.type, value)
      writer.store.set(key, { value: stored, info })
      const title = name + '(' + quoted(key) + ', ' + quoted(value) + ')'
      trace(title, snapshot(title, { [writer.change]: key }))
      return
    }
    if (name === 'MWG.UserDefinedVar') return userDefined.get(params[0])?.value
    if (name === 'MWG.CreateParams') return new ParameterList(params)
    if (name === 'MWG.Add' && args[0].type === 'MWG.InternalParameterList') {
      if (!(params[0] instanceof ParameterList)) throw Error(tr('Initialisez la liste avec MWG.CreateParams().'))
      return params[0].add(params[1])
    }
    if (name === 'MWG.GetPropertyValue')
      return readProperty(state.settings, properties, params[0], params[1])
    if (name === 'MWG.GetStringProperty' || name === 'MWG.GetBooleanProperty' || name === 'MWG.GetNumberProperty') {
      const entry = properties.get(params[0])
      return entry ? convertVariant(node.type, entry.value, display, blank) : fixture(node, params, () => blank(node.type))
    }
    if (name === 'MWG.ConnectionVariablesGet') return connection.get(params[0])?.value ?? ''
    if (name === 'MWG.ConnectionVariablesHave') return connection.has(params[0])
    if (name === 'MWG.ConnectionVariablesRemove') {
      connection.delete(params[0])
      const title = name + '(' + quoted(params[0]) + ')'
      trace(title, snapshot(title))
      return
    }
    if (name === 'ToRegExJSiList' && params[0] instanceof InternalVariant && params[0].type === 'VECTOR<STRING>')
      return api.ToRegExJSiList(params[0].value)
    if (args[0]?.type === 'MWG.InternalVariant' && name.startsWith('To'))
      return convertVariant(node.type, params[0], display, blank)
    if (name === 'DEBUG') {
      const text = params[0] !== undefined ? api.ToString(params[0])
        : args[0].type === 'UCE.PrivateApp' ? 'NULL' : tr('invalide')
      const title = 'DEBUG · ' + (text === '' ? '""' : text)
      trace(title, snapshot(title), 'debug')
      return
    }
    if (name === 'MWG.LAST_USED_config') {
      if (!lastSetting) throw Error(tr('Aucun objet de configuration utilisé dans cette simulation.'))
      return lastSetting
    }
    const config = params[0]
    if (config instanceof Setting) {
      if (name === 'MWG.ToMWGSetting') return config
      lastSetting = config
      if (name === 'Contains' && args[0].type === transferType) {
        const setting = program.configs.find(item => item.id === config.id)
        const entry = transferMatch(setting?.transfers, params[1], params[2])
        matches.record(name, entry && entry.domain + ' · ' + entry.mediaType)
        return !!entry
      }
      if (name === 'MWG.GetPropertyValueWithConfig')
        return readProperty(state.settings, properties, params[1], params[2], config.id)
      if (name === 'MWG.GetUserAzureGroups') {
        if (!directories.has(config.id)) {
          const setting = program.configs.find((item) => item.id === config.id)
          directories.set(config.id, indexDirectory(withDirectory(setting).azureGroups))
        }
        const groups = directories.get(config.id).get(userKey(params[1]))
        if (!groups) trace(tr('Utilisateur Azure AD introuvable') + ' · ' + params[1], undefined, 'warn')
        return groups ? [...groups] : []
      }
      if (name === 'MWG.UrlCategories') return fixture(node, params, () => api[name](...params))
      if (activations.has(name)) {
        if (name === 'MWG.EnableProgressPage') state.progress = true
        if (name === 'MWG.EnableDataTrickling') state.trickling = true
        const title = tr('Simulation locale · ') + name + ' · ' + config.id
        trace(title, snapshot(title))
        return
      }
    }
    const lookup = lookups.get(name)
    if (lookup) {
      const value = resolveList(program.lists, lookup, params[0])
      if (value !== undefined) return value
      if (lookup.kind === 'MAP') return new Map()
      if (lookup.kind === 'CA') return []
      // Les données de test JSON de la version précédente restent utilisables.
      if (ctx.fixtures?.trim()) return fixture(node, params)
      throw Error(
        tr('Liste ') +
          lookup.kind +
          tr(' introuvable par ') +
          (lookup.field === 'id' ? 'ID' : tr('nom')) +
          ' · « ' +
          params[0] +
          ' ».',
      )
    }
    const types = args.map(a => a.type)
    const operation = vectorOperation(name, types, matches.record)
    if (operation) {
      const value = operation(...params)
      if (value?.length) checkLength(value.length)
      return value
    }
    // Conserver les réponses explicites des anciens projets jusqu’à la configuration du simulateur.
    if (ctx.fixtures?.trim() && engineMethods.has(name) && params.length <= 1 && node.type !== 'VOID' &&
        !engineConfigured(ctx, name))
      return fixture(node, params, () => api[name](...params))
    if (!ctx.execution && ctx.fixtures?.trim() && executionMethods.has(name) && params.length <= 1 &&
        node.type !== 'VOID' && !['Trigger','InitialTrigger','MWG.IsAuthenticated','MWG.AuthenticationMethod'].includes(name))
      return fixture(node, params, () => api[name](...params))
    if (!ctx.cloud && ctx.fixtures?.trim() && cloudMethods.has(name) && params.length <= 1 && node.type !== 'VOID')
      return fixture(node, params, () => api[name](...params))
    if (!ctx.network && ctx.fixtures?.trim() && networkFunctions.includes(name) && params.length <= 1 &&
        !(name === 'MWG.OutboundIPFromPool' && state.hasEgress()))
      return fixture(node, params, () => api[name](...params))
    if (!Object.hasOwn(api, name) && name !== 'Get') return fixture(node, params)
    if (name === 'Get') {
      const [a, k] = params
      if (a instanceof Map) {
        matches.record(name, a.has(k) ? k : undefined, a.get(k))
        return a.has(k) ? a.get(k) : blank(node.type)
      }
      return Object.hasOwn(a,k) ? a[k] : blank(node.type)
    }
    if (name === 'Error.Throw') state.throwToken = node.t
    const v = api[name](...params)
    if (name === 'MWG.Set' || name === 'MWG.SetRaw') {
      if (!params[0] && args[0].kind === 'var') save({ ...args[0], kind: 'assign' }, v)
      return
    }
    if (
      ((typeof v === 'string' || Array.isArray(v)) && v.length > 100000) ||
      (node.type === 'JSON' && display(v)?.length > 100000)
    )
      throw Error(tr('Valeur trop volumineuse.'))
    return v
  }
  function save(n, value) {
    if (n.kind !== 'declare') requireGlobal(n.name)
    if (n.kind === 'declare' && (globalNames.has(n.name) || program.bindings?.exported.has(n.t.from)))
      shared.add(n.name)
    if (n.sorted && Array.isArray(value)) value = sortVector([...value], true)
    const str = n.type === 'UCE.PrivateApp' && value === undefined ? 'NULL' : display(value) ?? tr('invalide')
    if (str.length > 100000) throw Error(tr('Valeur trop volumineuse.'))
    env.set(n.name, value)
    const info = { name: n.name, type: n.type, value: shorten(str) }
    writeLocations.set(info, { file: program.file, line: program.line(n.t.from) })
    if (globalNames.has(n.name)) info.global = true
    else if (shared.has(n.name)) info.ruleset = true
    vars.set(n.name, info)
    current = program.line(n.t.from)
    snapshot(n.name + ' = ' + quoted(value), { changed: n.name })
  }
  function* invoke(n, name = evaluate(n.x)) {
    current = program.line(n.t.from)
    const child = n.kind === 'INCLUDE'
    const target = child
      ? includes.targets.get(n)
      : routines.has(name)
        ? { program, node: routines.get(name) }
        : resolveRoutine(name, program)
    const link = { kind: n.kind, from: current }
    if (target.message) {
      flow.enter(name, program.file, current, link)
      throw Error(target.message)
    }
    if (child && !target.program.valid) throw Error(tr('Règle enfant invalide · ') + target.program.file)
    const title = n.kind + ' "' + name + '"'
    if (!isEnabled(target.node) || (child && !matchesTrigger(target.node))) {
      const skipped =
        title + (isEnabled(target.node) ? tr(' · ignoré pour ') + ctx.trigger : tr(' · règle désactivée'))
      const leave = flow.enter(target.node.name, target.program.file, target.program.line(target.node.t.from), link)
      trace(skipped, snapshot(skipped))
      leave(isEnabled(target.node) ? 'trigger' : 'disabled')
      return
    }
    link.callStep = snapshot(title)
    trace(title, link.callStep)
    const caller = { program, env, vars, routines, current }
    // Un appel explicite partage la transaction HTTP et le budget de simulation.
    // Les variables d'un autre fichier et ses déclarations restent locales.
    env = new Map()
    vars = new Map()
    const external = target.program.file !== program.file
    if (external) {
      program = target.program
      routines = new Map()
    }
    // CALL et INCLUDE partagent les globales et respectent la portée lexicale du fichier.
    for (const key of external ? shared : target.node.visible) {
      if (!caller.env.has(key)) continue
      env.set(key, caller.env.get(key))
      vars.set(key, caller.vars.get(key))
    }
    const result = yield* runRoutine(target.node, link)
    for (const [key, value] of env) {
      caller.env.set(key, value)
      caller.vars.set(key, vars.get(key))
    }
    // En cas de blocage, de sortie ou d’erreur, garder la pile et la ligne de l’arrêt.
    ;({ program, env, vars, routines, current } = caller)
    if (!result) {
      const back = tr('Retour de ') + name
      trace(back, snapshot(back))
    }
    return result
  }
  function matchesTrigger(n) {
    return n.events.includes(state.inError ? 'Error' : ctx.trigger) || n.events.includes('ANY')
  }
  // Les blocs IF et LOOP partagent la file de leur routine. Chaque appel a sa propre file.
  function* runScope(body) {
    const outer = pending
    pending = []
    let result = yield* run(body)
    if (!result) {
      for (const n of pending) {
        current = program.line(n.t.from)
        yield* checkpoint(n)
        result = yield* invoke(n)
        if (result) break
      }
    }
    pending = outer
    return result
  }
  function* runRoutine(n, link) {
    current = program.line(n.t.from)
    const leave = flow.enter(n.name, program.file, current, link)
    if (frames.length >= 40) throw Error(tr('Trop d’appels imbriqués.'))
    frames.push(n.name)
    const previousPreRun = state.prerun
    state.prerun = n.attributes?.prerun?.toLowerCase() === 'true'
    yield* checkpoint(n)
    visited++
    const title = 'Routine ' + n.name
    trace(title, snapshot(title))
    const result = yield* block(n.body, n)
    leave(result?.kind === 'END' ? 'end' : 'done')
    frames.pop()
    state.prerun = previousPreRun
    if (result?.kind === 'END') {
      if (result.target === n.name || result.target === 1) return
      if (typeof result.target === 'number') return { ...result, target: result.target - 1 }
    }
    return result
  }
  function* block(body, routine) {
    const parent = env
    env = new Map(parent)
    const result = yield* (routine ? runScope(body) : run(body))
    if (routine) {
      if (!result) current = program.line(routine.close)
      const title = tr('Fin de ') + routine.name
      lastRoutine = { title, trigger: ctx.trigger, file: program.file, line: current }
      if (snapshot(title) === undefined && frames.length === 1) {
        // Conserver la fin de la dernière routine, même si les boucles ont saturé la trace.
        lastRoutine.vars = withTemporaryVariables([...env.keys()].map((name) => vars.get(name)))
      }
    }
    // Une exception ou une décision terminale conserve le contexte exact de l’arrêt.
    for (const k of parent.keys()) parent.set(k, env.get(k))
    if (ruleset) {
      for (const k of shared) if (env.has(k)) parent.set(k, env.get(k))
    }
    env = parent
    return result
  }
  function* run(body) {
    for (const n of body) {
      tick(n)
      // Les routines et les INCLUDE ne s'arrêtent qu'à leur exécution effective.
      if (n.kind !== 'routine' && n.kind !== 'INCLUDE') yield* checkpoint(n)
      let result
      switch (n.kind) {
        case 'routine':
          routines.set(n.name, n)
          if (!includes.localChildren.has(n)) {
            if (isEnabled(n) && matchesTrigger(n)) result = yield* runRoutine(n)
            else if (n.events.length || ruleset || !isEnabled(n)) {
              const leave = flow.enter(n.name, program.file, current)
              const enabled = isEnabled(n)
              if (!enabled || ruleset) {
                const skipped = 'Routine ' + n.name + (enabled ? tr(' · ignorée pour ') + ctx.trigger : tr(' · désactivée'))
                trace(skipped, snapshot(skipped))
              }
              leave(enabled ? 'trigger' : 'disabled')
            }
          }
          break
        case 'INCLUDE':
          pending.push(n)
          break
        case 'CALL':
          result = yield* invoke(n)
          break
        case 'if': {
          const values = new Map()
          evaluating = values
          const ok = evaluate(n.cond)
          evaluating = undefined
          current = program.line(n.t.from)
          const tests = explain(program, n.cond, values)
          const branch = ok ? 'THEN' : n.no.length ? 'ELSE' : tr('Bloc ignoré')
          const title = tr(ok ? 'Condition vraie' : 'Condition fausse')
          const step = snapshot(title, {
            tests,
            branch,
            ok,
            condition: shorten(program.source.slice(n.cond.start, n.cond.end)),
          })
          const failed = tests.findLast((t) => t.value === false)
          const why = failed ? failed.text + (failed.expression === failed.text ? ' → FALSE' : '') : ''
          trace(title + (ok ? '' : ' · ' + shorten(why, 90)), step, ok ? 'step' : 'condition')
          const branchBody = ok ? n.yes : n.no
          // Dans Root Policy, le bloc retenu initialise directement la portée globale.
          result = yield* (program.file === ROOT_POLICY ? run(branchBody) : block(branchBody))
          break
        }
        case 'loop': {
          const val = evaluate(n.x),
            count = n.name ? val.length : val
          if (!Number.isSafeInteger(count) || count < 0) throw Error(tr('Nombre d’itérations invalide.'))
          snapshot((n.name ? 'FOR' : 'LOOP') + ' · ' + count + tr(' itération(s)'))
          for (let j = 0; j < count; j++) {
            tick(n)
            if (n.name) save({ ...n, type: n.x.type.slice(7, -1) }, val[j])
            const step = yield* block(n.body)
            if (step?.kind === 'BREAK') break
            if (step && step.kind !== 'CONTINUE') return step
          }
          break
        }
        case 'declare':
        case 'assign':
          save(n, n.x ? evaluate(n.x) : blank(n.type))
          break
        case 'exec': {
          const before = history.length + omitted
          evaluate(n.x)
          if (history.length + omitted === before) snapshot(n.x.name)
          break
        }
        case 'END': {
          if (n.target === 0) break
          if (typeof n.target === 'string' && !frames.includes(n.target))
            throw Error(tr('Routine parente inconnue.'))
          const title = 'END (' + n.target + tr(') · fin de ') + (frames.at(-1) || program.file || tr('la règle'))
          trace(title, snapshot(title))
          return n
        }
        case 'EXIT':
          stop('neutral', tr('Déclencheur interrompu par EXIT'))
          break
        default:
          return n
      }
      if (result) return result
    }
  }
  const entryProgram = program
  const skipped = skippedTransaction(entryProgram, ctx)
  function* runCycle() {
    try {
      const skip = skippedRuleset(program, ctx.trigger)
      if (skipped) stop('neutral', 'Ruleset ' + ruleset.name + ' · ' + skipped)
      if (!program.valid) throw Error(tr('Corrigez les erreurs avant la simulation.'))
      if (!api) {
        api = localAPI(ctx, stop, trace, compileRegex, program.configs, state)
        for (const [name, raw] of Object.entries(state.settings.properties)) {
          const value = variant(raw)
          const info = { name, type: value.type, value: shorten(display(value)), property: true }
          properties.set(name, { value, info })
        }
        fixture = readFixtures(ctx.fixtures, trace)
      } else {
        Object.assign(api, state.receiveResponse())
        const title = 'Web.Response · ' + tr('Internet local') + ' · HTTP ' + ctx.status
        trace(title, snapshot(title), 'info')
      }
      if (ruleset) {
        const title = 'Ruleset ' + ruleset.name
        if (skip) {
          trace(title + ' · ' + skip, snapshot(title))
          return
        }
        trace(title, snapshot(title))
      }
      if (program.policy?.roots.length) {
        const entry = program
        program = entry.policy
        current = program.line(program.roots[0].t.from)
        const leave = flow.enter(ROOT_POLICY, program.file, current)
        const title = tr('Root Policy · Initialisation des variables globales')
        trace(title, snapshot(title))
        yield* run(program.roots)
        leave()
        program = entry
        current = 0
      }
      const roots = program.rootPrograms || [program]
      for (const root of roots) {
        if (root !== program) {
          // Seules les déclarations réellement exécutées passent à la règle suivante.
          program = root
          current = 0
          routines = new Map()
          env = new Map([...env].filter(([key]) => shared.has(key)))
          vars = new Map([...vars].filter(([key]) => shared.has(key)))
        }
        // Les fichiers sans en-tête peuvent eux aussi contenir CALL ou INCLUDE.
        const leave = root.roots.some((n) => n.kind !== 'routine')
          ? flow.enter(root.file?.replace(/\.mwg$/i, '') || 'MOWGLI', root.file, root.line(root.roots[0].t.from))
          : null
        const result = yield* runScope(root.roots)
        leave?.(result?.kind === 'END' ? 'end' : 'done')
        if (result?.kind === 'END' && result.target !== 1) break
      }
      if (
        !visited &&
        roots.length &&
        roots.every((p) => p.roots.length && p.roots.every((n) => n.kind === 'routine'))
      )
        reason = roots.every((p) => p.roots.every((n) => !isEnabled(n) || includes.localChildren.has(n)))
          ? tr('Toutes les règles sont désactivées')
          : tr('Aucune routine pour ') + ctx.trigger
    } catch (e) {
      if (e instanceof PolicyError && state.handler && !state.inError) {
        state.inError = true
        state.errorId = e.id
        state.error = e.message
        const title = 'Error.Throw · ' + e.id + ' · ' + e.category + ' · ' + e.message
        trace(title, snapshot(title), 'warn')
        try {
          yield* invoke({ kind: 'CALL', t: state.throwToken }, state.handler)
          e = done
        } catch (next) {
          e = next
        }
      }
      if (e !== done) {
        decision = 'unknown'
        reason = e instanceof PolicyError ? 'Error.Throw · ' + e.id + ' · ' + e.category + ' · ' + e.message : e.message
      }
    }
    // Ne pas masquer les variables locales du dernier instantané de routine par les seules globales.
    const atRoutineEnd =
      lastRoutine &&
      program.file === lastRoutine.file &&
      current === lastRoutine.line &&
      env.size === shared.size
    if (decision === 'neutral' && atRoutineEnd && lastRoutine.vars) {
      history.push(lastRoutine)
      omitted--
    } else if (
      decision !== 'neutral' ||
      reason !== tr('Aucune décision explicite') ||
      !history.length ||
      omitted ||
      (env.size && !atRoutineEnd)
    ) {
      snapshot(reason, { terminal: true }, true)
    }
  }

  yield* runCycle()
  const requestPassed = ctx.trigger === 'Web.Request' && !skipped && !state.inError &&
    (decision === 'neutral' || decision === 'allowed')
  // Le passage vers Internet ne préjuge pas du verdict de la réponse.
  const requestMessage = requestPassed
    ? ['Web.Request', tr('Autorisé'), reason !== tr('Aucune décision explicite') && reason].filter(Boolean).join(' · ')
    : undefined
  if (requestPassed && autoResponse(ctx)) {
    // Une sortie peut venir du milieu d’un CALL. Refermer sa pile avant le retour du serveur.
    const request = { decision, reason }
    const step = history.length - 1
    trace(requestMessage, step, 'good')
    flow.nextCycle('Web.Response', decision, current, step, reason)
    ctx.trigger = 'Web.Response'
    program = entryProgram
    current = 1
    frames.length = 0
    pending = []
    routines = new Map()
    visited = 0
    lastRoutine = lastSetting = evaluating = undefined
    state.prerun = false
    env = new Map([...env].filter(([key]) => shared.has(key)))
    vars = new Map([...vars].filter(([key]) => shared.has(key)))
    decision = 'neutral'
    reason = tr('Aucune décision explicite')
    yield* runCycle()
    if (decision === 'neutral' && request.decision === 'allowed') {
      decision = request.decision
      reason = request.reason
    }
  }
  if (droppedLogs)
    logs.push({ message: droppedLogs + tr(' messages supplémentaires non affichés.'), type: 'warn' })
  return {
    decision,
    reason,
    requestMessage: ctx.trigger === 'Web.Request' ? requestMessage : undefined,
    trigger: ctx.trigger,
    http: api?.httpSnapshot(),
    listMatches: matches.result(),
    flow: flow.read(decision, current),
    logs,
    vars: withTemporaryVariables([...vars.values()]),
    file: program.file,
    line: current,
    steps,
    history,
    omitted,
  }
}
