import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { analyze, analyzeProject } from '../src/language.js'
import { simulate, createSimulation } from '../src/runtime.js'
import { singleCycle as defaults } from '../src/samples.js'
import { responseExamples, withExample, responseFormat, withFormat } from '../src/internet.js'

const demo = analyze(readFileSync(new URL('../exemples/Internet_Local.mwg', import.meta.url), 'utf8'))
const debug = result => result.logs.filter(l => l.type === 'debug').map(l => l.message.slice(8))
const api = withExample(defaults, responseExamples[1])
function run(code, fields = {}, decision = 'neutral') {
  const program = analyze(code)
  assert.deepEqual(program.issues, [])
  const result = simulate(program, { ...api, ...fields })
  assert.equal(result.decision, decision, result.reason)
  return result
}

test('Chaque exemple alimente une vraie routine Web.Response sans altérer la requête', () => {
  assert.deepEqual(demo.issues, [])
  for (const example of responseExamples) {
    const ctx = withExample(defaults, example)
    assert.equal(ctx.trigger, 'Web.Response')
    const result = simulate(demo, ctx)
    assert.equal(result.decision, Number(example.status) >= 400 ? 'blocked' : 'allowed', result.reason)
    assert.equal(result.http.status, Number(example.status))
    assert.equal(result.http.responseBody, example.responseBody)
    assert.ok(result.http.requestHeaders.includes('User-Agent: Mozilla'))
    assert.equal(debug(result)[0], example.status)
    if (example.status === '302') assert.ok(debug(result).includes('https://example.org/login'))
  }
  assert.equal(debug(simulate(demo,api)).at(-1), 'alice')
  assert.equal(defaults.trigger, 'Web.Request')
})

test('Un objet intégré retrouve la réponse, ses cookies et son type MIME', () => {
  const embedded = withExample({ ...defaults, trigger:'EmbeddedObject', initial:'Web.Response' }, responseExamples[1])
  const result = run([
    'DEBUG(Trigger()) DEBUG(InitialTrigger()) DEBUG(MWG.CycleName()) DEBUG(MWG.CycleTopName())',
    'MWG.HeaderMap h = MWG.Headers(MWG.CurrentRequestOrResponse())',
    'DEBUG(MWG.GetCookie(h, "session")) DEBUG(Size(MWG.GetAll(h, "SET-COOKIE")))',
    'DEBUG(MWG.StatusCode(MWG.Response())) DEBUG(MWG.StatusCode(MWG.Request()))',
    'DEBUG(MediaType.FromHeader()) DEBUG(MediaType.Ensured()) DEBUG(MWG.BodyMediaTypeFromHeader())',
    'DEBUG(MWG.BodyMimeHeaderParameterValue("content-type","charset"))',
  ].join('\n'), embedded)
  assert.deepEqual(debug(result), ['EmbeddedObject','Web.Response','EmbeddedObject','Response','demo','2','200','0',
    'application/json','["application/json"]','application/json','utf-8'])
  assert.deepEqual(debug(run('DEBUG(MediaType.Ensured())', {mediaTypes:[]})), ['[]'])
  assert.deepEqual(debug(run('DEBUG(MediaType.Ensured())', {mediaTypes:['image/png']})), ['["image/png"]'])
})

test('Modifications par CALL visibles dans INCLUDE et isolées entre exécutions', () => {
  const p = analyzeProject({
    entry: 'ROUTINE Entry ON (Web.Response) { CALL "Edit" INCLUDE "Check" }',
    edit: 'ROUTINE Edit ON () { MWG.SetHTTPStatusCode(202) MWG.BodyReplace(0,2,"A") MWG.Add(MWG.Headers(MWG.Response()),"X-Test","yes") }',
    check: 'ROUTINE Check ON ANY { DEBUG(MWG.Response.StatusCode) DEBUG(MWG.Get(MWG.Response.Headers,"X-Test")) DEBUG(MWG.BodyAsString(0,-1)) DEBUG(MWG.BytesRecvFromServer()) }',
  }, 'entry')
  assert.deepEqual(p.issues, [])
  const ctx = { ...api, responseBody:'été', responseHeaders:'Content-Type: text/plain' }
  for (let i=0; i<2; i++) {
    const result = simulate(p,ctx)
    assert.deepEqual(debug(result), ['202','yes','Até','5'])
    assert.match(result.http.responseHeaders, /Content-Length: 4/)
  }
  assert.equal(ctx.responseBody,'été')
  assert.deepEqual(debug(run('DEBUG(MWG.BytesRecvFromServer())',{network:{dns:[],BytesRecvFromServer:85}})),['85'])
})

test('Le débogueur conserve les réponses intermédiaires et la longueur UTF-8', () => {
  const p = analyze('MWG.SetHTTPStatusCode(201)\nMWG.RemoveBody()')
  const session = createSimulation(p, { ...api, responseBody: 'café' })
  const before = session.resume(new Map([[undefined,new Map([[2,'']])]]))
  assert.equal(before.decision,'paused')
  const after = session.resume()
  assert.equal(before.http.status,201)
  assert.equal(before.http.responseBody,'café')
  assert.match(before.http.responseHeaders,/Content-Length: 5/)
  assert.equal(after.http.responseBody,'')
  assert.match(after.http.responseHeaders,/Content-Length: 0/)
})

test('HTML local, extraction sans exécution, paramètres MIME et nom de fichier', () => {
  const r = run([
    'DEBUG(MWG.BodyExtractedText()) DEBUG(MWG.BodyWordCount("café")) DEBUG(MWG.BodyTextLanguage())',
    'DEBUG(MWG.BodyFullFileName()) DEBUG(MWG.BodyIsCompleteWithTimeout(500))',
    'DEBUG(MWG.BodyUncompressedSize() == MWG.BodySize())',
  ].join('\n'), {
    responseHeaders: "Content-Type: text/html\nContent-Language: fr-FR\nContent-Disposition: attachment; filename*=UTF-8''caf%C3%A9.html",
    responseBody: '<head><title>demo</title></head><style>p{}</style><p>café &amp; caf&#233;</p><script>hidden</script><!--IGNORE-->',
  })
  assert.deepEqual(debug(r),['café & café','2','fr','café.html','TRUE','TRUE'])
})

test('Statut, syntaxe des en-têtes, réponses sans contenu et corps incorrects', () => {
  for (const fields of [{status:'0'},{status:'600'},{status:'2e2'},{responseHeaders:'Bad Header: x'},{responseHeaders:'missing'}]) {
    const result = run('DEBUG(Trigger())',fields,'unknown')
    assert.match(result.reason,/Internet/)
    assert.deepEqual(debug(run('DEBUG(Trigger())',{...fields,trigger:'Web.Request'})),['Web.Request'])
  }
  for (const fields of [{status:'204'}, {status:'304'}, {method:'HEAD'}, {status:'101'}])
    assert.equal(run('DEBUG(MWG.BodySize())',fields).http.responseBody,'')
  assert.doesNotMatch(run('DEBUG(Trigger())',{responseHeaders:'Transfer-Encoding: chunked'}).http.responseHeaders,/Content-Length/)
  assert.deepEqual(debug(run('DEBUG(MWG.BodyAsString(0,-1))',{responseBody:'{bad'})),['{bad'])
  assert.deepEqual(debug(run('DEBUG(MWG.Get(MWG.Response.Headers,"content-length"))',{responseHeaders:'Content-Length: 22'})),['22'])
})

test('Format et Content-Type restent synchronisés sans écraser les autres en-têtes', () => {
  assert.equal(responseFormat('content-type: application/problem+json; charset=UTF-8'),'JSON')
  const headers = withFormat('X-Test: ok\r\nCONTENT-TYPE: text/html\r\nSet-Cookie: x=1','JSON')
  assert.equal(responseFormat(headers),'JSON')
  assert.equal(headers,'Content-Type: application/json; charset=utf-8\nX-Test: ok\nSet-Cookie: x=1')
  assert.equal(responseFormat(withFormat(headers,'HTML')),'HTML')
})

test('Réponse de proxy à CONNECT sans chemin URL de requête', () => {
  const result = run([
    'DEBUG(MWG.Response.StatusCode)',
    'DEBUG(MWG.Get(MWG.Response.Headers,"Proxy-Authenticate"))',
    'DEBUG(MediaType.FromHeader()) DEBUG(MWG.BodyAsString(0,-1))',
  ].join('\n'), {
    method:'CONNECT', status:'407', responseHeaders:'Proxy-Authenticate: Negotiate\nContent-Type: text/plain',
    responseBody:'Proxy authentication required',
  })
  assert.deepEqual(debug(result),['407','Negotiate','text/plain','Proxy authentication required'])
})
