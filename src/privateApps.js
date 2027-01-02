import { tr } from './i18n.js'
import { engineProfile } from './engineSettings.js'
import { validDomain, hostname } from './domains.js'
import { validateServices } from './uceServices.js'

export const blankApp = {
  id: '', name: '', domain: '', protocol: 'HTTPS', connector: '', certConfig: '', groups: [],
  browser: true, doubleEncrypt: false, sticky: false, marked: false,
}

export const uceDefaults = {
  // null suit l’URL. Une chaîne vide force une destination publique.
  selected: null, profiles: [], tagId: 0,
  apps: [
    { ...blankApp, id:'app-101', name:'Atlas RH', domain:'rh.example.org', groups:['RH','Interne'],
      connector:'Paris-01', certConfig:'cert-rh', doubleEncrypt:true },
    { ...blankApp, id:'app-102', name:'Orion Finance', domain:'finance.example.org', groups:['Finance'],
      connector:'Lyon-01', certConfig:'cert-finance', sticky:true, marked:true },
    { ...blankApp, id:'app-103', name:'Forge Git', domain:'git.example.org', groups:['Dev','Interne'],
      connector:'Paris-02', protocol:'SSH', browser:false, doubleEncrypt:true },
    { ...blankApp, id:'app-104', name:'Nova Lab', domain:'*.lab.example.org', groups:['Dev','Lab'],
      connector:'Lyon-02', sticky:true },
  ],
}

function text(value, required = false) {
  if (typeof value !== 'string' || value.length > 255 || (required && !value.trim()) || /[\x00-\x1f]/.test(value))
    throw Error(tr('Champ UCE invalide ou trop long.'))
  return value.trim()
}

function names(values) {
  if (!Array.isArray(values) || values.length > 250) throw Error(tr('Liste de noms UCE invalide.'))
  return [...new Set(values.map(value => text(value, true)))]
}

export function validateUCE(data = uceDefaults) {
  if (!Array.isArray(data?.apps) || data.apps.length > 1000)
    throw Error(tr('Catalogue UCE invalide ou supérieur à 1 000 applications.'))
  const ids = new Set(), domains = new Set()
  const apps = data.apps.map(row => {
    const app = { ...blankApp, ...row }
    const id = text(app.id, true), domain = hostname(text(app.domain, true))
    if (ids.has(id.toLowerCase())) throw Error(tr('Cet identifiant existe déjà.'))
    if (domain === '*' || !validDomain(domain)) throw Error(tr('Domaine invalide. Exemple : *.example.org'))
    if (domains.has(domain)) throw Error(tr('Ce domaine est déjà attribué à une application.'))
    ids.add(id.toLowerCase())
    domains.add(domain)
    const flags = {}
    for (const key of ['browser','doubleEncrypt','sticky','marked']) {
      if (typeof app[key] !== 'boolean') throw Error(tr('Option UCE invalide.') + ' · ' + key)
      flags[key] = app[key]
    }
    return { id, domain, name:text(app.name, true), protocol:text(app.protocol, true),
      connector:text(app.connector), certConfig:text(app.certConfig), groups:names(app.groups), ...flags }
  })
  const { selected = null, profiles = [], tagId = 0 } = data
  if (selected !== null && selected !== '' && !apps.some(app => app.id === selected))
    throw Error(tr('Application UCE introuvable.'))
  if (!Number.isSafeInteger(tagId) || tagId < 0) throw Error(tr('Identifiant de tag UCE invalide.'))
  const extra = data.services === undefined ? {} : { services:validateServices(data.services) }
  return { apps, selected, profiles:names(profiles), tagId, ...extra }
}

export function detectPrivateApp({ apps, selected }, url) {
  if (selected !== null) return apps.find(app => app.id === selected)
  let host
  try { host = hostname(new URL(url).hostname) } catch { return }
  let best
  for (const app of apps) {
    if (host === app.domain) return app
    if (app.domain.startsWith('*.') && host.endsWith(app.domain.slice(1)) &&
        (!best || app.domain.length > best.domain.length)) best = app
  }
  return best
}

// Les marques d’isolation et le tag durent une transaction, y compris le cycle de réponse.
export function privateAppAPI(ctx, http, trace, record) {
  const data = validateUCE(ctx.uce)
  const marked = new Set()
  let tag = data.tagId
  const rbi = () => engineProfile(ctx.engines ?? {}, http.isResponse ? 'response' : 'request', 'rbi')
  // Les anciens projets pouvaient marquer la connexion via le moteur RBI seul.
  const canMark = app => !!app?.id || (ctx.uce === undefined && !!rbi())
  return {
    'UCE.GetPrivateApp': () => detectPrivateApp(data, http.url),
    'UCE.IsPrivateApp': app => !!app?.id,
    'UCE.ID': app => app?.id ?? '',
    'UCE.Name': app => app?.name ?? '',
    'UCE.AppGroups': app => [...(app?.groups ?? [])],
    'UCE.GetProtocol': app => app?.protocol ?? '',
    'UCE.GetCertConfig': app => app?.certConfig ?? '',
    'UCE.UsedConnector': app => app?.connector ?? '',
    'UCE.DoubleEncrypt': app => !!app?.doubleEncrypt,
    'UCE.GetBrowserAccess': app => !!app?.browser,
    'UCE.IsSticky': app => !!app?.sticky,
    'UCE.IsMarkedForRBI': app => canMark(app) && (marked.has(app?.id) || !!app?.marked || !!rbi()?.marked),
    'UCE.MarkForRBI': app => {
      if (!canMark(app)) return
      marked.add(app?.id)
      trace('UCE.MarkForRBI' + (app ? ' · ' + app.name : ''))
    },
    'UCE.GetClientDeviceProfiles': () => data.profiles.map(name => ({ name })),
    'UCE.ContainsProfile': (profiles, name) => {
      const key = name.toLowerCase()
      const found = profiles.find(profile => profile.name.toLowerCase() === key)
      record('UCE.ContainsProfile', found?.name)
      return !!found
    },
    'UCE.GetTagID': () => tag,
    'UCE.ApplyTagID': value => {
      if (!Number.isSafeInteger(value) || value < 0) throw Error(tr('Identifiant de tag UCE invalide.'))
      tag = value
      trace('UCE.ApplyTagID · ' + tag)
    },
  }
}

export const privateAppMethods = Object.keys(privateAppAPI({}, {}))
