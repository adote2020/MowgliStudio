import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { analyze, analyzePolicy, analyzeProject, ROOT_POLICY } from '../src/language.js'
import { createSimulation, simulate, simulationStatus } from '../src/runtime.js'
import { ruleEvents } from '../src/ruleSettings.js'
import { singleCycle as defaults } from '../src/samples.js'
import { signatures } from '../src/catalog.js'
import { executionAPI } from '../src/executionSimulation.js'
import { executionSettings, jsonFields } from '../src/executionSettings.js'

const demo = Object.fromEntries(Object.entries(jsonFields).map(([key,[,example]]) => [key,JSON.stringify(example)]))
const debug = result => result.logs.filter(l => l.type === 'debug').map(l => l.message.slice(8))
function run(code, execution = {}, ctx = {}, decision = 'neutral') {
  const program = analyze(code)
  assert.deepEqual(program.issues, [])
  const result = simulate(program, { ...defaults, ...ctx, execution })
  assert.equal(result.decision, decision, result.reason)
  return result
}
const calls = (...names) => names.map(name => 'DEBUG(MWG.' + name + '())').join('\n')

test('Exemple complet des trois nouveaux onglets', () => {
  const code = readFileSync(new URL('../exemples/Contexte_Auth.mwg', import.meta.url), 'utf8')
  assert.deepEqual(debug(run(code, demo, { user:'alice' }, 'allowed')), ['Request','SWPS','25','50','Reader'])
  const failed = run(code, { state:'Failed', failureId:401, failureMessage:'Denied' }, {}, 'blocked')
  assert.equal(failed.reason, 'Denied')
  assert.deepEqual(debug(failed), ['Request','SWPS','401'])
})

test('Cycles, préroutine, phase imbriquée et retour à la routine parente', () => {
  const program = analyzeProject({
    entry: 'ROUTINE Entry ON ANY [prerun="true"] { DEBUG(Utils.IsInPreRun()) CALL "Test" DEBUG(Utils.IsInPreRun()) }',
    child: 'ROUTINE Test ON () { DEBUG(Utils.IsInPreRun()) DEBUG(MWG.CycleName()) DEBUG(MWG.CycleTopName()) DEBUG(InitialTrigger()) }',
  }, 'entry')
  assert.deepEqual(program.issues, [])
  const result = simulate(program, { ...defaults, trigger:'EmbeddedObject', initial:'Web.Response' })
  assert.deepEqual(debug(result), ['TRUE','FALSE','EmbeddedObject','Response','Web.Response','TRUE'])
})

test('Authentification réussie, anonyme, échouée ou déduite du nom courant', () => {
  const code = calls('IsAuthenticated','AuthenticationFailed','AuthenticationFailureID','AuthenticationFailureMessage') +
    '\nMWG.SetUserName("") DEBUG(MWG.IsAuthenticated()) DEBUG(MWG.AuthenticationRawUsername())'
  for (const [state, expected] of [
    ['Authenticated',['TRUE','FALSE','0','""','TRUE']],
    ['Anonymous',['FALSE','FALSE','0','""','FALSE']],
    ['Failed',['FALSE','TRUE','403','Denied','FALSE']],
    ['Auto',['TRUE','FALSE','0','""','FALSE']],
  ]) {
    assert.deepEqual(debug(run(code, {state, failureId:403, failureMessage:'Denied'}, {user:'alice'})), [...expected,'alice'])
  }
})

test('Les setters de session, les propriétés et le débogueur partagent la transaction sans modifier les entrées', () => {
  const files = {
    [ROOT_POLICY]: 'MWG.SetPropertyLongValue("counter", 0) MWG.SetUserDefinedInitDone()',
    entry: 'ROUTINE Entry ON ANY { DEBUG(MWG.AuthenticationMethod) CALL "Auth" INCLUDE "Child" }',
    auth: 'ROUTINE Auth ON () { MWG.AuthenticationSetMethod("SAML") MWG.AuthenticationSetRealm("test") MWG.AuthenticationSetToken("demo") MWG.SAMLSetRelayState("state") }',
    child: 'ROUTINE Child ON ANY { MWG.SetPropertyLongValue("counter", 9) }',
    next: 'ROUTINE Next ON ANY {\nDEBUG(MWG.GetNumberProperty("counter"))\n' +
      calls('UserDefinedInitDone','AuthenticationMethod','AuthenticationGetRealm','AuthenticationToken','SAMLRelayState') + '\n}',
  }
  const group = { name:'Demo', events:ruleEvents, enabled:true, members:['entry','next'] }
  const program = analyzePolicy(files, [], new Map(), undefined, group)
  assert.deepEqual(program.issues, [])
  const session = createSimulation(program, defaults)
  const pause = session.resume(new Map([['next',new Map([[2,'MWG.GetNumberProperty("counter") == 9']])]]))
  assert.equal(pause.decision,'paused')
  assert.equal(pause.vars.find(v => v.property && v.name === 'counter').value,'9')
  assert.equal(pause.history.find(step => step.changedProperty === 'counter').vars.find(v => v.property).value, '0')
  const result = session.resume()
  assert.deepEqual(debug(result), ['SWPS','9','TRUE','SAML','test','demo','state'])
  assert.deepEqual(debug(simulate(program, defaults)), debug(result))
})

test('Méthodes, cache NTLM, domaine, requête serveur et portée IAM simulés', () => {
  const result = run([
    'MWG.AuthenticationAddMethod("test","mock-1",FALSE)',
    'MWG.AuthenticationAddMethod("test","mock-2",TRUE)',
    'MWG.AuthenticationClearMethodList()',
    calls('AuthenticationMethod','AuthenticationCacheRemainingTime'),
    'MWG.AuthenticationClearNTLMCache()',
    calls('AuthenticationCacheRemainingTime','AuthenticationIsLandingOnServer','AuthenticationIsServerRequest',
      'KerberosProtectionLevel','AuthenticationRawCredentials','IAMAuthErrorMessage'),
    'DEBUG(MWG.IAMAuthorized("demo-api")) DEBUG(MWG.IAMAuthorized("constructor"))',
  ].join('\n'), {...demo,cache:120,landing:true,kerberos:3,credentials:'fake',iamError:'mock'})
  assert.deepEqual(debug(result),['SWPS','120','0','TRUE','FALSE','3','fake','mock','read write','""'])
  assert.ok(result.logs.every(log => !log.message.includes('mock-2')))
})

test('SAML, MCP, domaines de messagerie et plages IPv4 ou IPv6', () => {
  const result = run([
    'DEBUG(Get(MWG.SAMLAttributes(),"department"))',
    'DEBUG(MWG.SAMLGetTenantByMailDomain("Alice@EXAMPLE.ORG"))',
    'DEBUG(MWG.SAMLGetTenantByMailDomain(MWG.SAMLDomainAuthentication,"example.org"))',
    'DEBUG(MWG.IPAuthGetTenant(MWG.IPRangeAuthentication, Net.ToIP("192.0.2.1")))',
    'DEBUG(MWG.IPAuthGetTenant(MWG.IPRangeAuthentication, Net.ToIP("2001:db8::1")))',
    'DEBUG(MWG.IPAuthGetTenant(MWG.IPRangeAuthentication, Net.ToIP("198.51.100.1")))',
    'DEBUG(JSON.GetAsString(MWG.SAMLGetProcessingOptions("demo","default"),"enabled"))',
    'DEBUG(MWG.SAMLCreateAuthnRequest(MWG.SAMLGetRequestSetting("demo","default"), "origin"))',
    'DEBUG(MWG.SAMLParseAuthnResponse(MWG.SAMLGetResponseSetting("demo","default"),"POST","demo","mock"))',
    'DEBUG(MCP.Authenticate(MCP.GetSetting("demo"),"company")) DEBUG(MCP.Authenticate(MWG.MCPSetting,"other"))',
    'DEBUG(MWG.GetSAMLConfiguration("Test"))',
    calls('SAMLIDPSSOEndpoint','SamlConfigByLocation','SAMLError'),
  ].join('\n'), {...demo,mcpCustomer:'company',samlAccepted:true,samlRequest:'sample',endpoint:'idp',samlLocation:'demo'})
  assert.deepEqual(debug(result),['Engineering','demo','demo','demo','demo','""','true','sample','TRUE','TRUE','FALSE','Test','idp','demo','""'])
  assert.deepEqual(debug(run('DEBUG(MWG.SAMLParseAuthnResponse(MWG.SamlAuthnResponseSetting,"POST","demo","mock"))')),['FALSE'])
})

test('Paramètres immuables et priorité des valeurs par arguments, configuration et transaction', () => {
  const result = run([
    'MWG.InternalParameterList key = MWG.CreateParams("demo.limit")',
    'MWG.InternalParameterList pair = key.Add(0)',
    'DEBUG(MWG.GetPropertyValue("demo.limit",key))',
    'DEBUG(MWG.GetPropertyValueWithConfig(MWG.InternalSetting,"demo.limit",pair))',
    'DEBUG(MWG.GetPropertyValueWithConfig(MWG.InternalSetting,"demo.limit"))',
    'DEBUG(MWG.GetStringProperty("demo.region")) DEBUG(MWG.GetBooleanProperty("demo.active"))',
    'DEBUG(ToStringVector(MWG.GetPropertyValue("demo.groups")).Join("|"))',
    'JSON data = {"flag":false,"empty":""}',
    'MWG.InternalParameterList more = MWG.CreateParams(data)',
    'DEBUG(MWG.GetPropertyValue("flag",more)) DEBUG(MWG.GetPropertyValue("empty",more))',
    'DEBUG(Valid(MWG.GetPropertyValue("absent", MWG.CreateParams())))',
    'MAP<STRING,STRING> m = ("mode","read") DEBUG(MWG.GetPropertyValue("mode",MWG.CreateParams(m)))',
    'MWG.InternalParameterList args = MWG.CreateParams("alice").Add("EU")',
    'DEBUG(MWG.GetPropertyValueWithConfig(MWG.InternalSetting,"demo.role",args))',
  ].join('\n'), {...demo,responses:JSON.stringify({'demo.role':[{config:'MWG.InternalSetting',args:['alice','EU'],value:'Writer'}]})})
  assert.deepEqual(debug(result),['25','0','50','EU','TRUE','IT|Support','FALSE','""','FALSE','read','Writer'])
})

test('Error.Throw interrompt la règle, conserve la transaction et évite la récursion', () => {
  const program = analyzeProject({
    entry: 'ROUTINE Entry ON ANY { MWG.SetErrorHandler("Fallback") MWG.SetPropertyLongValue("x", 3) Error.Throw(401,"Auth","Denied") MWG.Allow("never") }',
    fallback: 'ROUTINE Fallback ON (Error) {\nDEBUG(Error.Message()) DEBUG(Error.Severity()) DEBUG(MWG.GetErrorId()) DEBUG(MWG.PolicyExecutionError()) DEBUG(Trigger()) DEBUG(InitialTrigger()) DEBUG(MWG.GetNumberProperty("x")) MWG.Block("closed") }',
  }, 'entry')
  assert.deepEqual(program.issues,[])
  const session = createSimulation(program, { ...defaults, execution:{ severity:2 } })
  assert.equal(session.resume(new Map([['fallback', new Set([2])]])).decision, 'paused')
  const result = session.resume()
  assert.equal(result.decision,'blocked')
  assert.deepEqual(debug(result),['Denied','2','401','Denied','Error','Web.Request','3'])
  const nested = run('ROUTINE A ON ANY { MWG.SetErrorHandler("B") Error.Throw(1,"a","first") } ROUTINE B ON (Error) { Error.Throw(2,"b","again") }', {}, {}, 'unknown')
  assert.match(nested.reason,/again/)
  assert.match(run('DEBUG(Error.Message())', {}, {}, 'unknown').reason,/Error/)
  assert.deepEqual(debug(run('DEBUG(Error.Message()) DEBUG(Error.Severity())',{error:'mock',severity:4},{trigger:'Error'})),['mock','4'])
})

test('Contexte, requête, client et modifications en mémoire', () => {
  const result = run([
    calls('UUID','GetCustomer','PolicyExecutionDuration','ClientProcessName','ClientProcessExePath','IsUpload','CommandCategories'),
    'MWG.SetEnduserMessageLanguage("de") MWG.EnableAgentlessPopup(TRUE)',
    'MWG.EnableProgressPage(MWG.ProgressPageSetting) MWG.EnableDataTrickling(MWG.DataTricklingSetting)',
    calls('GetEnduserMessageLanguage','IsAgentlessPopupEnabled','ProgressPageEnabled','DataTricklingEnabled'),
    'DEBUG(JSON.GetAsString(MWG.TracingInformation(),"source"))',
    'DEBUG(JSON.GetAsString(MWG.GetCustomerResourceAsJSON("demo","config.json"),"enabled"))',
    'DEBUG(JSON.GetAsString(MWG.GetServiceAssignmentFromTenant("demo","Storage"),"enabled"))',
    'LogExecutionError("demo")',
  ].join('\n'), {...demo,uuid:'sample',customer:'demo',duration:19,commands:'a, b',upload:true},
  {scpClientInfo:'{"exeproductname":"browser","exefullpath":"demo.exe"}'})
  assert.deepEqual(debug(result),['sample','demo','19','browser','demo.exe','TRUE','["a","b"]','de','TRUE','TRUE','TRUE','local','true','true'])
  assert.ok(result.logs.some(log => log.message === 'LogExecutionError · demo'))
})

test('Validation des objets locaux et couverture des signatures exactes', () => {
  for (const bad of [{state:'test'}, {realm:false}, {duration:NaN}, {properties:'[]'}, {attributes:'{"name":1}'},
    {configured:'{"c":42}'},{responses:'{"a":[{}]}'},{ipTenants:'{"invalid":"t"}'}]) assert.throws(() => executionSettings(bad))
  const names = new Set([...Object.keys(executionAPI(defaults,{},()=>'',{})), 'MWG.Add','MWG.CreateParams',
    'MWG.GetPropertyValue','MWG.GetPropertyValueWithConfig','MWG.SetPropertyLongValue'])
  const selected = signatures.filter(s => names.has(s.name))
  assert.deepEqual(new Set(selected.map(s=>s.name)),names)
  assert.deepEqual(selected.filter(s => simulationStatus(s)==='unavailable'),[])
})
