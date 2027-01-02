import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { singleCycle as defaults } from '../src/samples.js'
import { signatures } from '../src/catalog.js'
import { analyze } from '../src/language.js'
import { simulate, simulationStatus } from '../src/runtime.js'
import { validateNetwork, networkFunctions, metrics, dnsIndex } from '../src/networkSimulation.js'

const network = {
  dns: [
    { host: 'Shop.Example.', addresses: ['192.0.2.3', '2001:0db8::3', '2001:db8::3'], source: 'reverse', location: 'BE', ms: 14 },
    { host: 'cache.example', addresses: ['2001:db8::3'], source: 'forward', location: 'FR', ms: 7 },
  ],
}
function run(code, settings = network, url = 'https://shop.example/path') {
  const program = analyze(code)
  assert.deepEqual(program.issues, [])
  const result = simulate(program, { ...defaults, network: settings, url })
  assert.equal(result.decision, 'neutral', result.reason)
  return { ...result, debug: result.logs.filter(l => l.type === 'debug').map(l => l.message.slice(8)) }
}

test('Exemple DNS exécutable avec le projet par défaut', () => {
  const code = readFileSync(new URL('../exemples/DNS_Local.mwg', import.meta.url), 'utf8')
  const result = run(code, null, defaults.url)
  assert.deepEqual(result.debug, ['["192.0.2.10","2001:db8::10"]', '["example.org","www.example.org"]', '8', '192.0.2.20', 'US'])
})

test('DNS direct et inverse, types, adresses partagées et ordre stable', () => {
  const result = run('VECTOR<Net.IP> ips = MWG.DNSLookupHost("SHOP.Example.")\n' +
    'VECTOR<STRING> names = MWG.DNSLookupHostReverse(ips.Get(1)) DEBUG(ips) DEBUG(names) DEBUG(Net.IsIPv6(ips.Get(1)))')
  assert.deepEqual(result.debug, ['["192.0.2.3","2001:db8::3"]', '["shop.example","cache.example"]', 'TRUE'])
  assert.equal(network.dns[0].addresses.length, 3)
})

test('Un hôte absent ne déclenche aucune résolution de secours', () => {
  const result = run('DEBUG(MWG.DNSLookupHost("example.org")) DEBUG(MWG.DNSLookupHostReverse(Net.ToIP("192.0.2.10"))) ' +
    'DEBUG(Valid(MWG.DestinationIP())) DEBUG(MWG.ResolveHostViaDNS())', { dns: [] }, 'https://example.org')
  assert.deepEqual(result.debug, ['[]', '[]', 'FALSE', '0'])
  assert.equal(result.logs.filter(l => l.type === 'warn').length, 2)
  assert.deepEqual(run('DEBUG(MWG.DestinationIP())', { dns: [] }, 'https://[2001:db8::2]:443').debug, ['2001:db8::2'])
})

test('Changement de destination, temps et origine de la catégorisation par URL', () => {
  const result = run([
    'DEBUG(MWG.ResolveHostViaDNS) DEBUG(MWG.UrlGeolocation(MWG.InternalSetting))',
    'DEBUG(MWG.UrlCategorizedByReverseDNS(MWG.UrlCategorizationSetting))',
    'MWG.SetHost(MWG.Url(), "cache.example")',
    'DEBUG(MWG.OriginalDestinationIP()) DEBUG(MWG.DestinationIP()) DEBUG(MWG.ResolveHostViaDNS())',
    'DEBUG(MWG.UrlGeolocation()) DEBUG(MWG.UrlGeolocation("https://SHOP.example:8443/path"))',
    'DEBUG(MWG.UrlGeolocation(MWG.UrlCategorizationSetting, "https://shop.example/"))',
    'DEBUG(MWG.UrlCategorizedByForwardDNS(MWG.InternalSetting))',
    'DEBUG(MWG.UrlCategorizedByReverseDNS(MWG.InternalSetting))',
  ].join('\n'))
  assert.deepEqual(result.debug, ['14','BE','TRUE','192.0.2.3','2001:db8::3','7','FR','BE','BE','TRUE','FALSE'])
  assert.equal(result.http.network.destination, '2001:db8::3')
  assert.equal(result.http.network.original, '192.0.2.3')
})

test('Connexion et mesures fixes configurables, identifiant stable pour chaque simulation', () => {
  const settings = { ...network, OriginalDestinationIP: '192.0.2.7', ClientEGressIP: '192.0.2.1', ClientEGressPort: 50123,
    ClientLocation: 'Paris', ClientLocationID: 'id-2', OutboundIPFromPool: ['2001:db8::9'], OutboundPort: 50124,
    ConnectionTracingID: 'trace-1', ConnectionProtocolIsIM: true, DiscardedHost: 'proxy.example',
    ...Object.fromEntries(Object.keys(metrics).map((key,i) => [key, i+1])) }
  const result = run([
    'MWG.SetClientIP(Net.ToIP("192.0.2.9")) DEBUG(MWG.ClientEGressIP()) DEBUG(MWG.ClientEGressPort())',
    'DEBUG(MWG.ClientLocation()) DEBUG(MWG.ClientLocationID()) DEBUG(MWG.ClientLocationDetected())',
    'DEBUG(MWG.OutboundIPFromPool(0)) DEBUG(Valid(MWG.OutboundIPFromPool(1))) DEBUG(MWG.OutboundPort())',
    'DEBUG(MWG.OriginalDestinationIP()) DEBUG(MWG.ConnectionID() == MWG.ConnectionID())',
    'DEBUG(MWG.ConnectionTracingID()) DEBUG(MWG.ConnectionProtocolIsIM()) DEBUG(MWG.DiscardedHost())',
    ...Object.keys(metrics).map(key => 'DEBUG(MWG.' + key + '())'),
  ].join('\n'), settings)
  assert.deepEqual(result.debug, ['192.0.2.1','50123','Paris','id-2','TRUE','2001:db8::9','FALSE','50124',
    '192.0.2.7','TRUE','trace-1','TRUE','proxy.example', ...Object.keys(metrics).map((_,i) => String(i+1))])
})

test('Configuration des relais sans contact avec un proxy', () => {
  const code = 'MWG.SetNextHopProxy(MWG.NextHopProxySetting) MWG.ProxyControl(MWG.ProxyControlSetting) ' +
    'MWG.SetNextHopAddresses(JSON.FromString("[{\\"host\\":\\"proxy.example\\"},{\\"host\\":\\"192.0.2.1\\",\\"port\\":8443}]"), '
  for (const secure of [true,false]) {
    const result = run(code + (secure ? 'TRUE)' : 'FALSE)'))
    assert.deepEqual(result.http.network.nextHops.map(item => item.port), [secure ? 8081 : 8080,8443])
  }
  assert.equal(run('DEBUG(MWG.DestinationIP())').http.network.nextHops, undefined)
})

test('Validation du réseau, noms internationalisés et aperçu dans les deux sens', () => {
  const row = { host: 'café.example', addresses: ['2001:db8::a'] }
  const db = dnsIndex(validateNetwork({dns: [row]}).dns)
  assert.deepEqual(db.preview('CAFÉ.example.'), ['2001:db8::a'])
  assert.deepEqual(db.preview('2001:0db8::a'), ['xn--caf-dma.example'])
  for (const host of ['', 'a:b', 'example.org/path', 'a b', 'a..b', '127.0.0.1', 'user@host', 'https://host'])
    assert.throws(() => validateNetwork({dns: [{ ...row, host }]}))
  for (const record of [{ addresses: [] }, { addresses: ['999.0.0.1'] }, { ms: -1 }, { source: 'other' }])
    assert.throws(() => validateNetwork({dns: [{ ...row, ...record }]}))
  assert.throws(() => validateNetwork({dns: [row, {...row, host: 'xn--caf-dma.example.'}]}))
  for (const bad of [{ OutboundPort: 65536 }, { ClientEGressIP: 'abc' }, { BytesRecvFromServer: -1 }])
    assert.throws(() => validateNetwork({ ...network, ...bad }))
})

test('Les anciennes réponses du projet restent actives jusqu’à la configuration du réseau', () => {
  const program = analyze('DEBUG(MWG.UrlGeolocation())')
  const ctx = { ...defaults, fixtures: '{"MWG.UrlGeolocation":"DE"}' }
  assert.equal(simulate(program, ctx).logs.at(-1).message, 'DEBUG · DE')
  assert.equal(simulate(program, { ...ctx, network, url: 'https://shop.example/' }).logs.at(-1).message, 'DEBUG · BE')
})

test('La référence indique la couverture des signatures réseau du catalogue', () => {
  for (const name of networkFunctions) {
    const candidates = signatures.filter(s => s.name === name)
    assert.ok(candidates.length && candidates.every(s => simulationStatus(s) === 'configurable'), name)
  }
  for (const name of ['MWG.SetNextHopAddresses', 'MWG.SetNextHopProxy', 'MWG.ProxyControl'])
    assert.equal(simulationStatus(signatures.find(s => s.name === name)), 'partial')
})
