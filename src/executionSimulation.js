import { tr } from './i18n.js'
import { inRange } from './lists.js'
import { InternalVariant } from './dataSimulation.js'
import { executionSettings } from './executionSettings.js'

export class Setting {
  constructor(id) { this.id = id }
}
export class PolicyError extends Error {
  constructor(id, category, detail) {
    super(detail)
    this.id = id
    this.category = category
  }
}

const own = (obj, key) => obj != null && Object.hasOwn(obj, key) ? obj[key] : undefined
const nested = (obj, key, subkey) => own(own(obj, key), subkey) ?? {}

export function variant(value) {
  if (value === undefined || value instanceof InternalVariant) return value
  const type = typeof value === 'string' ? 'STRING' : typeof value === 'number' ? 'NUMBER'
    : typeof value === 'boolean' ? 'BOOLEAN' : Array.isArray(value) && value.every(v => typeof v === 'string')
      ? 'VECTOR<STRING>' : 'JSON'
  return new InternalVariant(type, value)
}

// Les paramètres sont ordonnés. Un vecteur reste un seul argument.
export class ParameterList {
  constructor(items = []) { this.items = items }
  add(item) { return new ParameterList([...this.items, item]) }
  toJSON() {
    return this.items.map(item => item instanceof Map ? Object.fromEntries(item) : item)
  }
  named(key) {
    let found
    for (let i = 0; i < this.items.length; i++) {
      const arg = this.items[i]
      const raw = arg instanceof InternalVariant ? arg.value : arg
      if (typeof raw === 'string' && i + 1 < this.items.length) {
        if (raw === key) found = this.items[i + 1]
        i++
      } else if (raw instanceof Map) {
        if (raw.has(key)) found = raw.get(key)
      } else if (raw && typeof raw === 'object' && !Array.isArray(raw) && Object.hasOwn(raw,key)) {
        found = raw[key]
      }
    }
    return variant(found)
  }
}

export function readProperty(settings, properties, key, params, config) {
  if (params) {
    const rows = own(settings.responses, key)
    if (rows) {
      const args = JSON.stringify(params)
      const row = rows.find(row => row.config === config && JSON.stringify(row.args) === args)
      if (row) return variant(row.value)
    }
    const value = params.named(key)
    if (value !== undefined) return value
  }
  if (config !== undefined) {
    const value = own(own(settings.configured, config), key)
    if (value !== undefined) return variant(value)
  }
  return properties.get(key)?.value
}

const cycle = trigger => trigger.replace(/^Web\./, '')
const domain = value => value.trim().toLowerCase().split('@').at(-1).replace(/\.$/, '')

export function executionAPI(ctx, state, username, client, trace) {
  const c = executionSettings(ctx.execution)
  state.settings = c
  state.error = c.error
  state.errorId = c.errorId
  state.inError = ctx.trigger === 'Error'
  state.progress = c.progress
  state.trickling = c.trickling
  const initial = () => ctx.trigger === 'EmbeddedObject' ? ctx.initial : ctx.trigger
  const methods = new Map()
  const tenants = new Map(Object.entries(c.tenants).map(([key,value]) => [domain(key), value]))
  let method = ctx.authenticationMethod ?? 'SWPS'
  let cache = c.cache, realm = c.realm, token = c.token, relay = c.relay
  let initialized = c.initDone, popup = c.popup, language = c.language, region = c.region
  const failed = c.state === 'Failed'
  const path = c.processPath || client.exerelativepath || client.exefullpath || ''
  const errorValue = value => {
    if (!state.inError) throw Error(tr('Cette fonction nécessite un gestionnaire d’erreur ou le déclencheur Error.'))
    return value
  }
  return {
    Trigger: () => state.inError ? 'Error' : ctx.trigger,
    InitialTrigger: initial,
    'MWG.CycleName': () => cycle(ctx.trigger),
    'MWG.CycleTopName': () => cycle(initial()),
    'Utils.IsInPreRun': () => !!state.prerun,
    'MWG.PolicyExecutionDuration': () => c.duration,
    'MWG.PolicyExecutionError': () => state.error,
    'MWG.GetErrorId': () => state.errorId,
    'Error.Message': () => errorValue(state.error),
    'Error.Severity': () => errorValue(c.severity),
    'Error.Throw': (id, category, detail) => { throw new PolicyError(id, category, detail) },
    'MWG.SetErrorHandler': routine => { state.handler = routine },
    LogExecutionError: text => { trace('LogExecutionError · ' + text, undefined, 'warn') },
    'MWG.LastRule': () => c.lastRule,
    'MWG.LastRuleSetPath': () => c.lastPath,
    'MWG.BlockReason': () => c.blockReason,
    'MWG.BlockReasonId': () => c.blockId,
    'MWG.GetMessageTemplateName': () => c.template,
    'MWG.UserDefinedInitDone': () => initialized,
    'MWG.SetUserDefinedInitDone': () => { initialized = true },
    'MWG.TracingInformation': () => c.tracing,
    'MWG.InCustomerControlledPolicy': () => c.controlled,
    'MWG.GetCustomer': () => c.customer,
    'MWG.CustomerIdentificationMethod': () => c.identification,
    'MWG.GetCustomerResourceAsJSON': (customer, path) => nested(c.resources,customer,path),
    'MWG.GetServiceAssignmentFromTenant': (tenant, service) => nested(c.assignments,tenant,service),
    'MWG.UUID': () => c.uuid,
    'MWG.GetEnduserMessageLanguage': () => language,
    'MWG.SetEnduserMessageLanguage': value => { language = value },
    'MWG.GetLogStorageRegion': () => region,
    'MWG.LoggingSetStorageRegion': setting => { region = setting.id },
    'MWG.IsAgentlessPopupEnabled': () => popup,
    'MWG.EnableAgentlessPopup': value => { popup = value },
    'MWG.ProgressPageEnabled': () => state.progress,
    'MWG.ProgressPageSent': () => c.sent,
    'MWG.DataTricklingEnabled': () => state.trickling,
    'MWG.IsGRE': () => c.gre,
    'MWG.IsIPSec': () => c.ipsec,
    'MWG.GetIPSecDevice': () => c.ipsecDevice,
    'MWG.IsTransparentTLS': () => c.transparent,
    'MWG.IsUpload': () => c.upload,
    'MWG.IsStream': () => c.stream,
    'MWG.H2StreamID': () => c.streamId,
    'MWG.GetMWGNHPAddress': () => c.nextHop,
    'MWG.CommandCategories': () => c.commands.split(',').map(s => s.trim()).filter(Boolean),
    'MWG.ClientProcessExePath': () => String(path),
    'MWG.ClientProcessName': () => c.processName || String(client.exeproductname || String(path).split(/[\\/]/).at(-1)),
    'MWG.AuthenticationMethod': () => method,
    'MWG.AuthenticationSetMethod': name => { method = name },
    'MWG.AuthenticationGetRealm': () => realm,
    'MWG.AuthenticationSetRealm': value => { realm = value },
    'MWG.AuthenticationToken': () => token,
    'MWG.AuthenticationSetToken': value => { token = value },
    'MWG.AuthenticationRawCredentials': () => c.credentials,
    'MWG.AuthenticationRawUsername': () => c.rawUser || ctx.user || '',
    'MWG.IsAuthenticated': () => c.state === 'Auto' ? !!username() : c.state === 'Authenticated',
    'MWG.AuthenticationFailed': () => failed,
    'MWG.AuthenticationFailureID': () => failed ? c.failureId : 0,
    'MWG.AuthenticationFailureMessage': () => failed ? c.failureMessage : '',
    'MWG.AuthenticationIsLandingOnServer': () => c.landing,
    'MWG.AuthenticationIsServerRequest': () => c.serverRequest,
    'MWG.AuthenticationCacheRemainingTime': () => cache,
    'MWG.AuthenticationClearNTLMCache': () => { cache = 0 },
    'MWG.AuthenticationAddMethod': (name, value, overwrite) => {
      if (!methods.has(name) || overwrite) methods.set(name, value)
      trace('MWG.AuthenticationAddMethod · ' + [...methods.keys()].join(', '))
    },
    'MWG.AuthenticationClearMethodList': () => {
      methods.clear()
      trace('MWG.AuthenticationClearMethodList')
    },
    'MWG.KerberosProtectionLevel': () => c.kerberos,
    'MWG.IAMAuthorized': audience => own(c.iam, audience) ?? '',
    'MWG.IAMAuthErrorMessage': () => c.iamError,
    'MWG.SAMLAttributes': () => new Map(Object.entries(c.attributes)),
    'MWG.SAMLRelayState': () => relay,
    'MWG.SAMLSetRelayState': value => { relay = value },
    'MWG.SAMLError': () => c.samlError,
    'MWG.SAMLIDPSSOEndpoint': () => c.endpoint,
    'MWG.SamlConfigByLocation': () => c.samlLocation,
    'MWG.SAMLGetTenantByMailDomain': (...args) => tenants.get(domain(args.at(-1))) ?? '',
    'MWG.IPAuthGetTenant': (_, ip) => Object.entries(c.ipTenants).find(([range]) => inRange(ip, range))?.[1] ?? '',
    'MWG.GetSAMLConfiguration': id => new Setting(id),
    'MWG.SAMLGetProcessingOptions': (tenant, id) => nested(c.samlOptions,tenant,id),
    'MWG.SAMLGetRequestSetting': (tenant, id) => new Setting(tenant + '/' + id + '/request'),
    'MWG.SAMLGetResponseSetting': (tenant, id) => new Setting(tenant + '/' + id + '/response'),
    'MWG.SAMLCreateAuthnRequest': () => c.samlRequest,
    'MWG.SAMLParseAuthnResponse': (_, method, issuer, response) => !!(c.samlAccepted && !c.samlError && method && issuer && response),
    'MCP.GetSetting': id => new Setting(id),
    'MCP.Authenticate': (_, customer) => !!c.mcpCustomer && customer === c.mcpCustomer,
  }
}
