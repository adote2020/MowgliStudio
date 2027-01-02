import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { analyze, analyzePolicy, analyzeProject, analyzeStandalone, ROOT_POLICY } from '../src/language.js'
import { simulate, createSimulation } from '../src/runtime.js'
import { defaults } from '../src/samples.js'
import { responseExamples, withExample } from '../src/internet.js'
import { skippedTransaction } from '../src/ruleSettings.js'
import { setLanguage } from '../src/i18n.js'

const demo = analyze(readFileSync(new URL('../exemples/Aller_Retour.mwg', import.meta.url), 'utf8'))
const debug = result => result.logs.filter(l => l.type === 'debug').map(l => l.message.slice(8))
const request = 'Web.Request', response = 'Web.Response'
function run(program, fields = {}, decision = 'neutral') {
  const p = typeof program === 'string' ? analyze(program) : program
  assert.deepEqual(p.issues, [])
  const result = simulate(p, { ...defaults, ...fields })
  assert.equal(result.decision, decision, result.reason)
  return result
}

test('Par défaut Internet répond une fois, même après une autorisation de la requête', () => {
  const ctx = withExample(defaults, responseExamples[1])
  assert.equal(ctx.trigger, request)
  const result = run(demo, ctx, 'allowed')
  assert.deepEqual(debug(result), [request,response,'www.skyhighsecurity.com','Studio','200'])
  assert.equal(result.reason,'Response allowed')
  assert.equal(result.http.responseBody,ctx.responseBody)
  assert.equal(result.trigger,response)
  assert.equal(ctx.trigger,request)
  assert.deepEqual(result.flow.nodes.map(n => [n.trigger,n.parent,n.status]),[
    [request,undefined,'allowed'],[response,undefined,'allowed']])
  const first = result.flow.nodes[0]
  assert.equal(result.history[first.stopStep].title, 'Request allowed')
  const denied = run(demo, { status:'403' }, 'blocked')
  assert.equal(denied.reason,'HTTP 403')
})

test('La console marque le passage de la requête en vert, indépendamment du verdict final', () => {
  const success = r => r.logs.filter(l => l.type === 'good').map(l => l.message)
  assert.deepEqual(success(run('DEBUG(Trigger())')), ['Web.Request · Autorisé'])
  assert.equal(run('DEBUG(Trigger())', {autoResponse:false}).requestMessage, 'Web.Request · Autorisé')
  assert.deepEqual(success(run('MWG.Block("stop")', {}, 'blocked')), [])
  assert.equal(run('MWG.Block("stop")', {autoResponse:false}, 'blocked').requestMessage, undefined)
  assert.deepEqual(success(run('DEBUG(1/0)', {}, 'unknown')), [])
  try {
    setLanguage('en')
    const r = run('IF Trigger() == "Web.Request" THEN MWG.Allow("Authenticated") ELSE MWG.Block("Denied")', {}, 'blocked')
    assert.deepEqual(success(r), ['Web.Request · Allowed · Authenticated'])
    assert.equal(r.reason, 'Denied')
    assert.equal(r.requestMessage, undefined)
    assert.equal(r.history[r.logs.find(l => l.type === 'good').step].trigger, request)
  } finally {
    setLanguage('fr')
  }
})

test('Un blocage n’accède jamais à Internet, même depuis un enfant ou un appel', () => {
  const invalid = { status:'bad', responseHeaders:'??' }
  assert.deepEqual(debug(run(demo, { ...invalid, url:'https://blocked.example/' }, 'blocked')), [request])
  for (const command of ['CALL','INCLUDE']) {
    const p = analyzeProject({
      main: 'ROUTINE Main ON ANY { DEBUG(Trigger()) ' + command + ' "Filter" }',
      filter: 'ROUTINE Filter ON ANY { MWG.Block("no") }',
    }, 'main')
    const r = run(p, invalid, 'blocked')
    assert.equal(r.http.status, undefined)
    assert.deepEqual(debug(r), [request])
    assert.equal(r.trigger, request)
  }
  assert.match(run('DEBUG(Trigger())',invalid,'unknown').reason, /Internet/)
})

test('Le déclencheur et le corps changent sans perdre l’identité, les mémoires ni la requête', () => {
  const p = analyzeProject({
    [ROOT_POLICY]: 'STRING cycleName = Trigger()',
    main: [
      'ROUTINE Both ON ANY { DEBUG(cycleName) DEBUG(InitialTrigger()) DEBUG(MWG.CycleName()) DEBUG(MWG.CycleTopName())',
      'DEBUG(MWG.RequestID()) DEBUG(MWG.BodyAsString(0,-1)) DEBUG(MediaType.FromHeader())',
      'IF cycleName == "Web.Request" THEN {',
      '  MWG.SetUserName("alice") VECTOR<STRING> roles = "Readers" MWG.SetUserGroups(roles) MWG.SetUserDefinedVar("n",17)',
      '  MWG.SetPropertyValue("x","active") MWG.SetHost(MWG.Url(),"new.example")',
      '  MWG.SetBody(MWG.Request(),ToDataRef("changed"))',
      '} ELSE {',
      '  DEBUG(MWG.Username()) DEBUG(MWG.UserGroups()) DEBUG(MWG.UserDefinedVar("n").ToString)',
      '  DEBUG(MWG.GetStringProperty("x")) DEBUG(MWG.Host(MWG.Url())) DEBUG(ToString(MWG.BodyData(MWG.Request())))',
      '  DEBUG(MWG.BytesRecvFromServer()) DEBUG(MWG.CurrentRequestOrResponse.StatusCode)',
      '} }',
    ].join('\n'),
  },'main')
  const r = run(p, { headers:'Content-Type: text/plain', requestBody:'hello',
    responseHeaders:'Content-Type: application/json', responseBody:'{}',status:'201' })
  const id = debug(r)[4]
  assert.ok(id)
  assert.deepEqual(debug(r),[request,request,'Request','Request',id,'hello','text/plain',
    response,response,'Response','Response',id,'{}','application/json','alice','["Readers"]','17','active','new.example','changed','2','201'])
  assert.equal(r.http.requestBody,'changed')
  assert.equal(r.http.responseBody,'{}')
})

test('La réponse reprend les racines après END, EXIT ou MWG.Exit, sans rejouer la pile interrompue', () => {
  for (const exit of ['END','EXIT','MWG.Exit("end")','MWG.Allow("ok")']) {
    const p = analyzeProject({
      main: 'ROUTINE Main ON ANY { DEBUG(Trigger()) IF Trigger() == "Web.Request" THEN { CALL "X" } ELSE { MWG.Block("response") } }',
      child: 'ROUTINE X ON () { ' + exit + ' }',
    },'main')
    const r = run(p,{},'blocked')
    assert.deepEqual(debug(r),[request,response])
    assert.equal(r.history.at(-1).routine,'Main')
  }
})

test('Cas sans réponse distante, requête seule et déclencheurs explicites', () => {
  for (const [code,decision] of [['MWG.GenerateResponse("local")','responded'],
    ['MWG.Redirect("/login","r","a","b")','redirected'], ['DEBUG(1/0)','unknown']]) {
    const r = run('DEBUG(Trigger()) ' + code, {status:'bad'}, decision)
    assert.deepEqual(debug(r),[request])
    assert.equal(r.trigger,request)
  }
  for (const trigger of [response,'EmbeddedObject','Error'])
    assert.deepEqual(debug(run('DEBUG(Trigger())',{trigger})),[trigger])
  const single = run('DEBUG(Trigger())',{autoResponse:false,status:'bad'})
  assert.deepEqual(debug(single),[request])
  assert.equal(single.http.status,undefined)
  assert.equal(run('ROUTINE A ON (Web.Request) { MWG.Allow("yes") }',{},'allowed').reason,'yes')
})

test('Ruleset actif uniquement en réponse et séquence de règles autonomes', () => {
  const files = {
    a:'ROUTINE A ON (Web.Request) { DEBUG("a") }',
    b:'ROUTINE B ON (Web.Response) { DEBUG("b") INCLUDE "C" }',
    c:'ROUTINE C ON (Web.Response) { DEBUG("c") }',
  }
  const group = {name:'Demo',enabled:true,events:[response],members:['a','b']}
  const policy = analyzePolicy(files,[],new Map(),undefined,group)
  assert.equal(skippedTransaction(policy,defaults),undefined)
  assert.deepEqual(debug(run(policy)),['b','c'])
  assert.deepEqual(debug(run(policy,{ autoResponse:false })),[])
  const standalone = analyzeStandalone(files,[{file:'a'},{file:'b'}])
  assert.deepEqual(debug(run(standalone)),['a','b','c'])
  const disabled = analyzePolicy(files,[],new Map(),undefined,{...group, enabled:false})
  assert.deepEqual(debug(run(disabled)),[])
})

test('Points d’arrêt sur les deux passages, sans répétition des effets et avec instantanés distincts', () => {
  const p = analyze('ROUTINE Check ON ANY {\nDEBUG(Trigger())\n}')
  const runner = createSimulation(p,defaults)
  const points = new Map([[undefined,new Map([[2,'']])]])
  const a = runner.resume(points)
  const b = runner.resume(points)
  const end = runner.resume(points)
  assert.deepEqual([a.decision,b.decision,end.decision],['paused','paused','neutral'])
  assert.deepEqual([a.trigger,b.trigger],[request,response])
  assert.equal(a.http.status,undefined)
  assert.equal(b.http.status,200)
  assert.deepEqual(debug(b),[request])
  assert.deepEqual(debug(end),[request,response])
  assert.equal(runner.resume(),end)
  const conditional = createSimulation(p, defaults).resume(new Map([[undefined,new Map([[2,'Trigger() == "Web.Response"']])]]))
  assert.equal(conditional.decision, 'paused')
  assert.equal(conditional.trigger, response)
})
