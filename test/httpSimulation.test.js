import test from 'node:test'
import assert from 'node:assert/strict'
import { analyze } from '../src/language.js'
import { createSimulation, simulate, simulationStatus } from '../src/runtime.js'
import { signatures } from '../src/catalog.js'
import { singleCycle as defaults } from '../src/samples.js'

const context = { ...defaults, url: 'https://shop.example.co.uk:8443/path/file.txt?q=a+b&q=x&lang=fr' }
function parse(lines) {
  const program = analyze(lines.join('\n'))
  assert.deepEqual(program.issues, [], lines.join('\n') + '\n' + JSON.stringify(program.issues))
  return program
}
function run(lines, ctx = {}, decision = 'neutral') {
  const result = simulate(parse(lines), { ...context, ...ctx })
  assert.equal(result.decision, decision, result.reason)
  return result
}
const debug = result => result.logs.filter(l => l.type === 'debug').map(l => l.message.slice(8))

test('URL, paramètres répétés, encodage, suffixes publics et adresses IP', () => {
  const r = run([
    'MWG.URL u = MWG.Url()',
    'DEBUG(MWG.Domain(u)) DEBUG(MWG.DomainSuffix(u))',
    'DEBUG(MWG.Domain("sub.example.org")) DEBUG(MWG.DomainSuffix("sub.example.org"))',
    'DEBUG(MWG.HostIsIP(u)) DEBUG(MWG.Parameters(u)) DEBUG(MWG.ParameterString(u))',
    'DEBUG(MWG.Parameter(u,"q")) DEBUG(MWG.Port(u)) DEBUG(MWG.FileExtension(u))',
    'DEBUG(Encoding.URLEncode("é +/")) DEBUG(Encoding.URLDecode("%C3%A9%20%2B%2F"))',
    'MWG.Set(u,"http://127.0.0.1/") DEBUG(MWG.HostIsIP(u))',
    'MWG.SetHost(u,"[::1]") DEBUG(MWG.HostIsIP(u))',
  ])
  assert.deepEqual(debug(r), ['example.co.uk','co.uk','example.org','org','FALSE',
    '["q=a b","q=x","lang=fr"]','?q=a+b&q=x&lang=fr','a b','8443','txt','%C3%A9%20%2B%2F','é +/','TRUE','TRUE'])
})

test('Un alias conserve les mutations, une URL indépendante ne modifie pas la cible', () => {
  const r = run([
    'MWG.URL u = MWG.Url() MWG.URL alias = u MWG.URL other',
    'MWG.SetRaw(other,"https://DEMO.example.org/a/../b")',
    'DEBUG(MWG.Raw(other)) DEBUG(MWG.Path(other)) DEBUG(MWG.Host(u))',
    'MWG.SetHost(alias,"api.example.org:8080")',
    'MWG.SetParameter(other,"q","a & b")',
    'DEBUG(MWG.Host(u)) DEBUG(MWG.Get(MWG.Headers(MWG.Request()),"HOST"))',
    'DEBUG(MWG.Parameter(MWG.Url(),"q")) DEBUG(MWG.InternalOriginalURL())',
  ])
  assert.deepEqual(debug(r), ['https://DEMO.example.org/a/../b','/b','shop.example.co.uk',
    'api.example.org','api.example.org:8080','a & b',context.url])
  assert.equal(r.http.url,'https://api.example.org:8080/path/file.txt?q=a+%26+b&lang=fr')
  assert.equal(context.url, r.http.originalUrl)
})

test('Les trois signatures de redirection terminent la transaction dans la règle enfant', () => {
  for (const [args,path] of [['"/new","move"','new'],['"move","a","b"','original'],['"/new","move","a","b"','new']]) {
    const r = run([
      'ROUTINE Child ON () { MWG.Redirect(' + args + ',"Move","Web") DEBUG("after") }',
      'ROUTINE Parent ON ANY { MWG.SetOriginalInternalUrl("/original") CALL "Child" MWG.Block("after") }',
    ], {}, 'redirected')
    const destination = 'https://shop.example.co.uk:8443/' + path
    assert.deepEqual(r.http.redirect, { destination, reason:'move', rule:'Move', ruleset:'Web' })
    assert.equal(r.http.status,302)
    assert.ok(r.http.responseHeaders.includes('Location: ' + destination))
    assert.deepEqual(debug(r),[])
    assert.equal(r.flow.nodes.at(-1).status,'redirected')
  }
})

test('Réponse locale générée, code hérité ignoré et longueur UTF-8', () => {
  for (const arg of ['','404,']) {
    const r = run(['MWG.GenerateResponse(' + arg + '"café") MWG.Block("after")'],{},'responded')
    assert.equal(r.http.status,200)
    assert.equal(r.http.responseBody,'café')
    assert.equal(r.http.responseHeaders,'Content-Length: 5')
  }
})

test('En-têtes multiples et cookies de requête et de réponse, sans les attributs', () => {
  const r = run([
    'MWG.HeaderMap h = MWG.Headers(MWG.Request())',
    'DEBUG(MWG.GetCookie(h,"sid")) DEBUG(MWG.GetCookie(h,"missing"))',
    'MWG.Add(h,"Cookie","mode=dark") DEBUG(Get(MWG.GetAllCookies(h),"mode"))',
    'VECTOR<STRING> items = "first","second" MWG.Add(h,"X-Test",items) DEBUG(MWG.GetAll(h,"x-test"))',
    'MWG.RemoveAllStartWith(h,"x-") DEBUG(MWG.Keys(h))',
    'MWG.Remove(h,"COOKIE") DEBUG(MWG.HasHeader(h,"cookie"))',
    'DEBUG(MWG.GetHTTPOriginalHeaders(h))',
    'MWG.HeaderMap outHeaders = MWG.Headers(MWG.CurrentRequestOrResponse())',
    'DEBUG(MWG.GetCookie(outHeaders,"a")) DEBUG(MWG.GetCookie(outHeaders,"b"))',
    'DEBUG(MWG.GetCookie(outHeaders,"Path")) MWG.RemoveAll(outHeaders)',
    'MWG.Add(MWG.BlockHeaders(),"X-Reason","test")',
  ], { trigger:'Web.Response', headers:'Cookie: sid=abc==; lang=fr',
    responseHeaders:'Set-Cookie: a=1; Path=/; Secure\nset-cookie: b=2; HttpOnly' })
  assert.deepEqual(debug(r),['abc==','""','dark','["first","second"]','["Cookie","Host"]',
    'FALSE','Cookie: sid=abc==; lang=fr','1','2','""'])
  assert.equal(r.http.responseHeaders,'')
  assert.equal(r.http.blockHeaders,'X-Reason: test')
})

test('Commande, protocole, formulaire URL et support WebSocket simulés', () => {
  const r = run([
    'MWG.SetCommandName("POST") DEBUG(MWG.CommandName()) DEBUG(MWG.RequestFirstLine())',
    'DEBUG(MWG.ProtocolAndVersion(MWG.Request())) DEBUG(MWG.ConnectionProtocol())',
    'DEBUG(MWG.GetPOSTFormElement("query")) DEBUG(MWG.ProtocolIsWebSocket())',
    'MWG.EnableWebSocketSupport() MWG.EnableHTTPTunnel() DEBUG(MWG.HTTPTunnelEnabled())',
  ], { headers:'Content-Type: application/x-www-form-urlencoded\nUpgrade: websocket',
    requestBody:'query=caf%C3%A9+au+lait', httpVersion:'HTTP/2' })
  assert.deepEqual(debug(r),['POST','POST /path/file.txt?q=a+b&q=x&lang=fr HTTP/2',
    'HTTP/2','HTTPS','café au lait','TRUE','TRUE'])
  assert.ok(r.http.webSocketSupport && r.http.tunnel)
  assert.deepEqual(debug(run(['DEBUG(MWG.GetPOSTFormElement("q"))'], {
    method:'POST', headers:'Content-Type: multipart/form-data; boundary="field"',
    requestBody:'--field\r\nContent-Disposition: form-data; name="q"\r\n\r\nx+y\r\n--field--\r\n',
  })),['x+y'])
})

test('Lecture et modification de la réponse par octets, en-têtes MIME, EmbeddedObject', () => {
  const r = run([
    'DEBUG(MWG.BodySize()) DEBUG(MWG.BodyAsNumber(0,2,FALSE)) DEBUG(MWG.BodyAsNumber(0,2,TRUE))',
    'DEBUG(MWG.BodyAsString(2,2)) DEBUG(MWG.BodyPositionOfPattern("!",1,4))',
    'DEBUG(MWG.BodyEqualsPattern(2,"é")) DEBUG(MWG.BodyIsModified())',
    'DEBUG(MWG.BodyFileName()) DEBUG(MWG.BodyMimeHeaderParameterValue("Content-Type","charset"))',
    'MWG.BodyReplace(2,2,"C") MWG.BodyInsert(3,"D") MWG.BodyRemove(4,1)',
    'DEBUG(MWG.BodyIsModified()) DEBUG(ToString(MWG.BodyData(MWG.Response())))',
    'MWG.SetHTTPStatusCode(202) DEBUG(MWG.StatusCode(MWG.Response()))',
  ], {trigger:'EmbeddedObject',initial:'Web.Response',responseBody:'ABé!',
    responseHeaders:'Content-Length: 5\nContent-Disposition: attachment; filename="d.txt"\nContent-Type: text/plain; charset=utf-8'})
  assert.deepEqual(debug(r),['5','16706','16961','é','4','TRUE','FALSE','d.txt','utf-8','TRUE','ABCD','202'])
  assert.equal(r.http.responseBody,'ABCD')
  assert.match(r.http.responseHeaders,/Content-Length: 4/)
  assert.equal(r.http.status,202)
})

test('Les pauses et les exécutions successives ont des instantanés HTTP indépendants', () => {
  const program = parse(['MWG.SetBody(MWG.Request(),ToDataRef("one"))','MWG.RemoveBody()'])
  const session = createSimulation(program,context)
  const pause = session.resume(new Map([[undefined,new Map([[2,'']])]]))
  assert.equal(pause.decision,'paused')
  assert.equal(session.resume().http.requestBody,'')
  assert.equal(pause.http.requestBody,'one')
  assert.equal(simulate(parse(['DEBUG(MWG.BodySize())']),context).http.requestBody,'')
})

test('Les entrées invalides restent indéterminées et ne produisent pas de redirection', () => {
  for (const line of ['MWG.SetRaw(MWG.Url(),"bad")','MWG.Redirect("file:///test","r","a","b")',
    'DEBUG(Encoding.URLDecode("%GG"))','MWG.BodyRemove(0,1)','DEBUG(MWG.Response())']) {
    const result = run([line],{},'unknown')
    assert.equal(result.http.redirect,undefined)
    assert.equal(result.http.url,context.url)
  }
})

test('Identifiant stable par requête, IP temporaire et paramètres du proxy HTTP', () => {
  const r = run([
    'DEBUG(MWG.RequestID()) MWG.SetClientIP(Net.ToIP("192.0.2.1")) DEBUG(MWG.ClientIP())',
    'DEBUG(MWG.ProxyPort()) DEBUG(MWG.EndUserURL()) DEBUG(MWG.EndUserURLGlobalResource())',
    'DEBUG(MWG.ProtocolFailureDescription()) DEBUG(MWG.RequestID())',
  ],{ proxyPort:'3128', endUserUrl:'https://example.org/a', globalResourceUrl:'https://example.org/b', protocolFailure:'demo' })
  const [id] = debug(r)
  assert.ok(id)
  assert.deepEqual(debug(r),[id,'192.0.2.1','3128','https://example.org/a','https://example.org/b','demo',id])
  const next = run(['DEBUG(MWG.RequestID())'])
  assert.notEqual(debug(next)[0],id)
  assert.equal(next.http.clientIp,defaults.ip)
})

test('Indicateurs HTTP de la référence par surcharge', () => {
  const statuses = n => signatures.filter(s => s.name === n).map(simulationStatus)
  assert.deepEqual(statuses('MWG.Redirect'),['available','available','available'])
  assert.deepEqual(statuses('MWG.GetCookie'),['configurable'])
  assert.deepEqual(statuses('MWG.GetPOSTFormElement'),['partial'])
  assert.ok(statuses('MWG.UrlGeolocation').every(s => s === 'configurable'))
  assert.ok(statuses('MWG.URLReputation').every(s => s === 'configurable'))
})
