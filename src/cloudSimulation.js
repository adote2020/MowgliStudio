import { tr } from './i18n.js'

export const appRisks = ['Unverified', 'Low', 'Medium', 'High']
export const urlRisks = ['Unverified', 'Minimal', 'Medium', 'High']
export const sources = ['Network', 'Cloud', 'DCC']
export const bodyRatings = ['Unknown', 'Good', 'Bad']
export const cloudDefaults = {
  inCloud: true, serviceId: '', serviceName: '', appId: '', appName: '', activity: '',
  category: '', categoryId: '', subcategory: '', subcategoryId: '', groups: '',
  appScore: '0', appRisk: 'Unverified', urlScore: '0', urlLabel: '', urlRisk: 'Unverified',
  source: 'Network', lookup: false, body: 'Unknown', tie: '0', riskySession: false, riskyUrl: false,
  overrides: [],
}
export const cloudExample = {
  ...cloudDefaults, serviceName: 'Demo Drive', serviceId: '00123',
  category: 'Productivity', categoryId: '10', subcategory: 'Storage', subcategoryId: '12',
  groups: 'Storage\nCollaboration', appScore: '75', appRisk: 'High',
  urlScore: '35', urlLabel: 'Suspicious', urlRisk: 'Medium', source: 'Cloud', body: 'Good', tie: '85',
}
export const serviceTypes = new Set([
  'MWG.ApplicationServiceGroupType', 'MWG.ServiceGroupAndActivityType',
  'MWG.ServiceCategoryAndActivityType', 'MWG.ServiceSubCategoryAndActivityType',
])
export const validActivity = token => /^[A-Za-z][A-Za-z_-]*$/.test(token)
function check(ok, field) {
  if (!ok) throw Error(tr('Paramètre Cloud invalide') + ' · ' + field)
}
function score(value, key) {
  check(typeof value === 'string' && /^-?\d+$/.test(value) && Number.isSafeInteger(Number(value)), key)
  return Number(value)
}
function urlKey(url) {
  try {
    const target = new URL(url)
    target.hash = ''
    return target.href
  } catch {
    return null
  }
}
export function validateCloud(data) {
  check(data && typeof data === 'object' && !Array.isArray(data), 'Cloud')
  const result = { ...cloudDefaults }
  for (const key of Object.keys(result)) {
    if (!Object.hasOwn(data, key)) continue
    check(typeof data[key] === typeof result[key], key)
    result[key] = data[key]
  }
  for (const [key, choices] of Object.entries({ appRisk: appRisks, urlRisk: urlRisks, source: sources, body: bodyRatings }))
    check(choices.includes(result[key]), key)
  for (const key of ['appScore', 'urlScore', 'tie']) score(result[key], key)
  check(!result.activity || validActivity(result.activity), 'MWG.SetApplicationActivity')
  check(Array.isArray(result.overrides), 'URL')
  const urls = new Set()
  result.overrides = result.overrides.map((row, i) => {
    const name = 'URL #' + (i + 1)
    check(typeof row?.url === 'string' && typeof row.label === 'string' && urlRisks.includes(row.risk), name)
    const key = urlKey(row.url)
    check(key && !urls.has(key), name)
    urls.add(key)
    score(row.score, name)
    return { url: row.url, label: row.label, risk: row.risk, score: row.score }
  })
  return result
}

export function cloudAPI(ctx, http, configuredId, trace) {
  const c = validateCloud(ctx.cloud ?? {})
  const serviceId = configuredId ?? c.serviceId
  const baseId = c.appId || serviceId
  let activity = c.activity
  const groups = new Map(), assigned = new Set()
  for (const line of c.groups.split(/\r?\n/)) {
    const [name, ids] = line.split('=', 2).map(part => part.trim())
    if (!name) continue
    const members = ids === undefined ? [serviceId || baseId] : ids.split(',').map(id => id.trim())
    if (ids === undefined || ((serviceId || baseId) && members.includes(serviceId || baseId))) assigned.add(name)
    else assigned.delete(name)
    groups.set(name, [...new Set(members.filter(Boolean))])
  }
  const inGroup = group => assigned.has(group)
  const appId = () => activity && baseId ? baseId + ':' + activity : baseId
  const appName = () => c.appName || (c.serviceName && activity ? c.serviceName + ':' + activity : c.serviceName)
  const rows = new Map(c.overrides.map(row => [urlKey(row.url), row]))
  const initial = urlKey(http.url)
  const baseline = { risk: c.urlRisk, label: c.urlLabel, score: c.urlScore }
  const unknown = { risk: 'Unverified', score: '0', label: '' }
  function rating(target) {
    const key = urlKey(target ?? http.url)
    return rows.get(key) ?? (key === initial ? baseline : unknown)
  }
  const isOriginal = () => urlKey(http.url) === initial
  const api = {
    'MWG.InTheCloud': () => c.inCloud,
    'MWG.CloudServiceID': () => serviceId,
    'MWG.CloudServiceName': () => c.serviceName,
    'MWG.ApplicationID': appId,
    'MWG.ApplicationServiceName': appName,
    'MWG.ApplicationCategory': () => c.category,
    'MWG.ApplicationCategoryID': () => c.categoryId,
    'MWG.ApplicationSubCategory': () => c.subcategory,
    'MWG.ApplicationSubCategoryID': () => c.subcategoryId,
    'MWG.ApplicationRisk': () => Number(c.appScore),
    'MWG.ApplicationRiskType': () => c.appRisk,
    'MWG.ApplicationHasHighRisk': () => c.appRisk === 'High',
    'MWG.ApplicationHasMediumRisk': () => c.appRisk === 'Medium',
    'MWG.ApplicationHasLowRisk': () => c.appRisk === 'Low',
    'MWG.ApplicationHasUnverifiedRisc': () => c.appRisk === 'Unverified',
    'MWG.ApplicationIsInServiceGroup': inGroup,
    'MWG.ApplicationServiceGroup': name => [...(groups.get(name) ?? [])],
    'MWG.ServiceIsContainedInServiceGroups': names => names.some(inGroup),
    'MWG.ServiceAndActivityContained': (values, type) => values.some(value => {
      const [name, token] = value.split(':', 2)
      if (!name || !token || token !== activity || value !== name + ':' + token) return false
      if (type === 'VECTOR<MWG.ServiceCategoryAndActivityType>') return name === c.category || name === c.categoryId
      if (type === 'VECTOR<MWG.ServiceSubCategoryAndActivityType>') return name === c.subcategory || name === c.subcategoryId
      return inGroup(name)
    }),
    'MWG.SetApplicationActivity': token => {
      if (!validActivity(token)) throw Error(tr('Activité invalide · utilisez des lettres, tirets ou underscores, avec une lettre au début.'))
      activity = token
      trace('MWG.SetApplicationActivity · ' + token)
    },
    'MWG.URLReputation': (_, target) => Number(rating(target).score),
    'MWG.URLReputationString': (_, target) => {
      const row = rating(target)
      return row.label || row.risk
    },
    'MWG.UrlHasHighRisk': () => rating().risk === 'High',
    'MWG.UrlHasMediumRisk': () => rating().risk === 'Medium',
    'MWG.UrlHasMinimalRisk': () => rating().risk === 'Minimal',
    'MWG.UrlHasUnverifiedRisk': () => rating().risk === 'Unverified',
    'MWG.UrlCategorizationCloudLookupDone': () => isOriginal() && (c.lookup || c.source === 'Cloud'),
    'MWG.UrlCategorizedByCloundLookup': () => isOriginal() && c.source === 'Cloud',
    'MWG.UrlCategorizedByDCC': () => isOriginal() && c.source === 'DCC',
    'MWG.BodyReputationIsKnown': () => c.body !== 'Unknown',
    'MWG.BodyReputationIsBad': () => c.body === 'Bad',
    'MWG.BodyReputationIsGood': () => c.body === 'Good',
    'MWG.TIEFileReputation': () => Number(c.tie),
    'RBI.UrlIsRisky': () => isOriginal() && c.riskyUrl,
    'RBI.IsRiskyWebSession': () => c.riskySession,
    'RBI.ApplyRiskyWebSettings': (...flags) => {
      trace('RBI.ApplyRiskyWebSettings · ' + flags.map(flag => flag ? 'TRUE' : 'FALSE').join(', '))
    },
  }
  return api
}
