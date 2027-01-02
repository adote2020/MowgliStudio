import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { analyze } from '../src/language.js'
import { simulate, simulationStatus, createSimulation } from '../src/runtime.js'
import { singleCycle as defaults } from '../src/samples.js'
import { signatures } from '../src/catalog.js'

const clock = { ...defaults, simulationTime: '2024-02-29T00:15:05.123', timezoneOffset: '+05:30' }
const covered = new Set()
function parse(code) {
  const p = analyze(Array.isArray(code) ? code.join('\n') : code)
  assert.deepEqual(p.issues, [], JSON.stringify(p.issues))
  for (const call of p.calls) covered.add(call.name + '(' + call.args.map(a => a.type).join(',') + ')')
  return p
}
function run(code, ctx = {}, decision = 'neutral') {
  const r = simulate(parse(code), { ...clock, ...ctx })
  assert.equal(r.decision, decision, r.reason)
  return r
}
const logs = r => r.logs.filter(l => l.type === 'debug').map(l => l.message.slice(8))
const debug = (code,ctx) => logs(run(code,ctx))

test('L’horloge locale conserve les millisecondes et le jour bissextile', () => {
  assert.deepEqual(debug([
    'DEBUG(DateTime.Year) DEBUG(DateTime.YearTwoDigits()) DEBUG(DateTime.MonthNumber())',
    'DEBUG(DateTime.DayOfMonth()) DEBUG(DateTime.DayOfYear()) DEBUG(DateTime.DayOfWeek())',
    'DEBUG(DateTime.Hour()) DEBUG(DateTime.Minute()) DEBUG(DateTime.Second())',
    'DEBUG(DateTime.GetLocalTimezoneOffset()) DEBUG(DateTime.ToWebReporterString())',
    'DEBUG(DateTime.DateToString("dd/MM/yyyy")) DEBUG(DateTime.TimeToString("HH:mm:ss.fff"))',
    'DEBUG(DateTime.ToString("yyyy-MM-dd HH:mm:ss XXX"))',
    'DEBUG(DateTime.ToString("%Y-%m-%d %H:%M:%S %z"))',
  ]),['2024','24','2','29','60','4','0','15','5','19800','29/Feb/2024:00:15:05 +0530',
    '29/02/2024','00:15:05.123','2024-02-29 00:15:05 +05:30','2024-02-29 00:15:05 +0530'])
})

test('Conversion GMT et horodatages Unix, y compris avant 1970', () => {
  assert.deepEqual(debug([
    'DEBUG(DateTime.ToISOString()) DEBUG(DateTime.ToISOStringWithMs()) DEBUG(DateTime.ToGMTString())',
    'DEBUG(DateTime.ToNumber()) DEBUG(DateTime.TimestampToGMTString(0))',
    'DEBUG(DateTime.TimestampToISOString(-1))',
  ]), ['2024-02-28 18:45:05','2024-02-28 18:45:05.123','Wed, 28 February 2024 18:45:05 GMT',
    String(Date.parse('2024-02-28T18:45:05Z') / 1000),'Thu, 1 January 1970 00:00:00 GMT','1969-12-31 23:59:59'])
  assert.deepEqual(debug([
    'DEBUG(DateTime.DayOfWeek()) DEBUG(DateTime.DayOfYear()) DEBUG(DateTime.ToISOString())',
    'DEBUG(DateTime.GetLocalTimezoneOffset()) DEBUG(DateTime.YearTwoDigits())',
  ],{simulationTime:'2006-12-31T23:59',timezoneOffset:'-03:30'}),['7','365','2007-01-01 03:29:00','-12600','06'])
})

test('Plages UTC et dates ISO avec et sans fuseau, bornes inclusives', () => {
  assert.deepEqual(debug([
    'DEBUG(DateTime.TimeIsInRange("18:45-18:45"))',
    'DEBUG(DateTime.TimeIsInRange("00:00-17:59"))',
    'DEBUG(DateTime.TimeIsInRange("18:45:05-02:00:00"))',
    'DEBUG(DateTime.IsInRangeISO("2024-02-29","2024-02-29"))',
    'DEBUG(DateTime.IsInRangeISO("2024-02-28T18:45:05.123Z","2024-02-29T00:15:05.123+05:30"))',
    'DEBUG(DateTime.IsInRangeISO("2024-02-29T00:00:00Z","2024-03-01T00:00:00Z"))',
  ]),['TRUE','FALSE','TRUE','TRUE','TRUE','FALSE'])
  assert.deepEqual(debug('DEBUG(DateTime.TimeIsInRange("22:00-02:00"))',
    {simulationTime:'2026-01-01T00:30', timezoneOffset:'+00:00'}),['TRUE'])
})

test('Échec explicite des dates et des plages impossibles', () => {
  for (const code of [
    'DEBUG(DateTime.TimeIsInRange("24:01-25:00"))',
    'DEBUG(DateTime.IsInRangeISO("2023-02-29","2023-03-01"))',
    'DEBUG(DateTime.TimestampToISOString(99999999999999))',
  ]) assert.match(run(code,{},'unknown').reason,/UTC|ISO|Unix/)
})

test('Une pause ne modifie pas l’horloge et la simulation suivante reprend le temps courant', t => {
  t.mock.method(Date,'now',() => 1000)
  const session = createSimulation(parse('DEBUG(DateTime.ToNumber())\nDEBUG(DateTime.ToNumber())'), defaults)
  const pause = session.resume(new Map([[undefined,new Map([[2,'DateTime.ToNumber() == 1']])]]))
  assert.equal(pause.decision,'paused')
  Date.now.mock.mockImplementation(() => 3000)
  assert.deepEqual(logs(session.resume()),['1','1'])
  assert.deepEqual(debug('DEBUG(DateTime.ToNumber())',defaults),['3'])
})

test('UTF-8, Base64 standard et URL, hexadécimal et URL', () => {
  assert.deepEqual(debug([
    'STRING s = "café ☕"',
    'DEBUG(Encoding.Base64Encode(s)) DEBUG(Encoding.Base64Decode(Encoding.Base64Encode(s)))',
    'DEBUG(Encoding.Base64URLEncode("Hello, World!")) DEBUG(Encoding.Base64URLDecode("YQ"))',
    'DEBUG(Encoding.HexEncode(s)) DEBUG(Encoding.HexDecode("636166C3A9"))',
    'DEBUG(Encoding.URLDecode(Encoding.URLEncode("a +/b"))) DEBUG(ToDataRef(s).ToString())',
  ]),['Y2Fmw6kg4piV','café ☕','SGVsbG8sIFdvcmxkIQ==','a','636166c3a920e29895','café','a +/b','café ☕'])
})

test('Aller-retour des octets non UTF-8 entre DATAREF et le corps HTTP', () => {
  assert.deepEqual(debug([
    'DATAREF raw = Encoding.DataRefHexDecode("fbff0001")',
    'DEBUG(Encoding.Base64Encode(raw)) DEBUG(Encoding.Base64URLEncode(raw))',
    'DEBUG(Encoding.HexEncode(Encoding.DataRefBase64URLDecode("-_8AAQ==")))',
    'MWG.SetBody(MWG.Request(),Encoding.DataRefBase64Decode("+/8AAQ=="))',
    'DEBUG(MWG.BodySize()) DEBUG(Encoding.HexEncode(MWG.BodyData(MWG.Request())))',
    'DEBUG(Valid(Encoding.DataRefHexDecode("")))',
  ]),['+/8AAQ==','-_8AAQ==','fbff0001','4','fbff0001','FALSE'])
})

test('Les décodeurs réagissent aux données mal formées selon leur type de retour', () => {
  const result = run('DEBUG(Encoding.HexEncode(Encoding.DataRefBase64Decode("!!!")))')
  assert.deepEqual(logs(result),['""'])
  assert.ok(result.logs.some(l => l.type === 'warn' && l.message.includes('Base64')))
  for (const code of ['Encoding.Base64Decode("!")','Encoding.HexDecode("f")','Encoding.HexDecode("ff")'])
    assert.match(run('DEBUG(' + code + ')',{},'unknown').reason,/Base64|hexadécimal|UTF-8/)
})

test('Mathématiques, division tronquée et demi-entiers négatifs', () => {
  assert.deepEqual(debug([
    'DEBUG(Math.Round(-2.5)) DEBUG(Math.Round(2.5)) DEBUG(Math.Div(-17,5)) DEBUG(Math.Modulus(-17,5))',
    'DEBUG(Math.Sgn(-1)) DEBUG(Math.Sgn(0)) DEBUG(Math.Sgn(4))',
    'DEBUG(Math.Abs(-5)) DEBUG(Math.Pow(2,3)) DEBUG(Math.Sqrt(81))',
    'DEBUG(Math.Ceil(3.1)) DEBUG(Math.Floor(-3.1)) DEBUG(Math.Min(1,2)) DEBUG(Math.Max(1,2))',
    'DEBUG(Math.Pi()) DEBUG(Math.E()) DEBUG(Math.Random(7,7))',
  ]),['-3','3','-3','-2','-1','0','1','5','8','9','4','-4','1','2',String(Math.PI),String(Math.E),'7'])
  const r = run('DEBUG(Math.Div(4,0)) DEBUG(Math.Modulus(4,0)) DEBUG(Valid(Math.Sqrt(-1)))')
  assert.deepEqual(logs(r),['Infinity','NaN','FALSE'])
  assert.ok(r.logs.some(l => l.type === 'warn' && l.message.includes('Math.Sqrt')))
})

test('Exemple complet partagé avec le guide', () => {
  const code = readFileSync(new URL('../exemples/DateTime_Encoding_Math.mwg',import.meta.url),'utf8')
  assert.deepEqual(debug(code,{simulationTime:'2026-03-16T10:15',timezoneOffset:'+02:00'}),
    ['2026-03-16 10:15:00','16/Mar/2026:10:15:00 +0200','TRUE','1','Y2Fmw6k=','café','636166c3a9','3','2','-3'])
})

test('Les trois familles ont une implémentation et des essais pour chaque surcharge', () => {
  const entries = signatures.filter(s => /^(DateTime|Encoding|Math)\./.test(s.name))
  assert.equal(entries.length,50)
  assert.deepEqual(entries.filter(s => simulationStatus(s) === 'unavailable').map(s => s.label),[])
  assert.deepEqual(entries.filter(s => !covered.has(s.name + '(' + s.args.join(',') + ')')).map(s => s.label),[])
})
