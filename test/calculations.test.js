import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { analyze, analyzeProject } from '../src/language.js'
import { simulate, createSimulation } from '../src/runtime.js'
import { singleCycle, defaults } from '../src/samples.js'
import { dateAPI } from '../src/dateSimulation.js'
import { activeClock, stopwatchAPI } from '../src/timing.js'
import { calculationAPI } from '../src/calculations.js'

const debug = result => result.logs.filter(l => l.type === 'debug').map(l => l.message.slice(8))
function run(code, opts = {}) {
  const p = analyze(code)
  assert.deepEqual(p.issues, [])
  return simulate(p, { ...singleCycle, ...opts })
}

test('Exemple complet des douze signatures, avec date locale et heure GMT distinctes', () => {
  const code = readFileSync(new URL('../exemples/Calendrier.mwg', import.meta.url),'utf8')
  const ctx = { simulationTime:'2024-02-29T01:00', timezoneOffset:'+02:00', randomSeed:'demo' }
  const lines = debug(run(code, ctx))
  assert.deepEqual(lines.slice(0,6), ['Web.Request','TRUE','TRUE','TRUE','TRUE','2'])
  assert.equal(lines[6], debug(run(code,ctx))[6])
  assert.equal(lines[7], '[2,7,12]')
  assert.equal(Math.floor(Number(lines[8])/1000), Number(lines[9]))
})

test('Jours MWG indexés à partir de zéro, bornes incluses et années bissextiles', () => {
  const calendar = date => dateAPI({simulationTime:date+'T23:59:59.999',timezoneOffset:'-02:00'})
  const start = calendar('2023-01-01')
  assert.equal(start['MWG.DayOfMonthIsInRange']('1-3,29'),true)
  assert.equal(start['MWG.DayOfWeekIsInRange']('1-5'),false)
  assert.equal(start['MWG.DayOfWeekIsInRange']('0,3-4,6'),true)
  assert.equal(start['MWG.DayOfYearIsInRange']('0'),true)
  assert.equal(start['DateTime.DayOfWeek'](),7)
  assert.equal(calendar('2024-12-31')['MWG.DayOfYearIsInRange']('365'),true)
  assert.equal(calendar('2023-12-31')['MWG.DayOfYearIsInRange']('365'),false)
  for (const bad of ['','1-2,','1, 2','2-1','1,32','0'])
    assert.throws(() => start['MWG.DayOfMonthIsInRange'](bad))
  assert.throws(() => start['MWG.DayOfWeekIsInRange']('7'))
})

test('GMT accepte des heures de part et d’autre de minuit et des dates complètes', () => {
  const gmt = dateAPI({simulationTime:'2012-09-02T00:06:03.900',timezoneOffset:'+03:00'})['MWG.GMTTimeIsInRange']
  assert.equal(gmt('21:06','06:00'),true)
  assert.equal(gmt('20:00','21:06:02'),false)
  assert.equal(gmt('1 September 2012 09:06:03 PM','Sat, 1 September 2012 21:06:03 GMT'),true)
  assert.equal(gmt('1 Sep 2012 12:00 AM','1 Sep 2012 12:00 PM'),false)
  assert.throws(() => gmt('31 Sep 2012 12:00 AM','1 Oct 2012 12:00 PM'))
  assert.throws(() => gmt('25:00','21:06'))
  assert.throws(() => gmt('12:00','1 Sep 2012 12:00 PM'))
})

test('Reste signé, division par zéro, intervalles entiers et graine reproductible', () => {
  assert.deepEqual(debug(run('DEBUG(MWG.ModuloNumber(-10,3)) DEBUG(MWG.RandomNumber(4,4))')), ['-1','4'])
  assert.equal(run('DEBUG(MWG.ModuloNumber(9,0))').decision,'unknown')
  assert.equal(run('DEBUG(MWG.RandomNumber(8,3))').decision,'unknown')
  const seq = seed => {
    const draw = calculationAPI(seed)['MWG.RandomNumber']
    return Array.from({length:50}, () => draw(-2,2))
  }
  assert.deepEqual(seq('abc'),seq('abc'))
  assert.notDeepEqual(seq('abc'),seq('def'))
  assert.deepEqual(new Set(seq('abc')),new Set([-2,-1,0,1,2]))
})

test('Tri JSON croissant, valeurs répétées, objets et erreurs', () => {
  const sort = array => run('STRING items = MWG.SortJSONArray(' + JSON.stringify(array) + ') DEBUG(items)')
  assert.deepEqual(debug(sort('[12,2,-1,2]')), ['[-1,2,2,12]'])
  assert.deepEqual(debug(sort('[{"name":"Zoé"},{"name":"Anna"}]')), ['[{"name":"Anna"},{"name":"Zoé"}]'])
  assert.deepEqual(debug(sort('[]')), ['[]'])
  assert.equal(sort('{}').decision,'unknown')
  assert.equal(sort('[1,').decision,'unknown')
})

test('Deux chronomètres indépendants, lecture en marche, arrêt, reprise et remise à zéro', () => {
  let t = 0
  const clock = activeClock(() => t)
  const sw = stopwatchAPI(clock.now)
  clock.resume()
  sw['StopWatch.Start']('A')
  t = 2.5
  sw['StopWatch.Start']('B')
  sw['StopWatch.Start']('A')
  clock.pause()
  t += 9000
  clock.resume()
  t += 1
  assert.equal(sw['StopWatch.GetUS']('A'),3500)
  sw['StopWatch.Stop']('A')
  t += 5
  assert.equal(sw['StopWatch.GetMS']('A'),3)
  assert.equal(sw['StopWatch.GetUS']('B'),6000)
  sw['StopWatch.Start']('A')
  t += 2
  assert.equal(sw['StopWatch.GetUS']('A'),5500)
  sw['StopWatch.Reset']('B')
  assert.equal(sw['StopWatch.GetMS']('B'),0)
  assert.equal(run('DEBUG(StopWatch.GetMS("A"))').decision,'unknown')
})

test('La résolution décimale du navigateur conserve les microsecondes à la borne', () => {
  let time = 0.2
  const sw = stopwatchAPI(() => time)
  sw['StopWatch.Start']('A')
  time = 0.3
  assert.equal(sw['StopWatch.GetUS']('A'),100)
  time = 1.2
  assert.equal(sw['StopWatch.GetMS']('A'),1)
})

const files = {
  "Main.mwg": "ROUTINE Main ON ANY {\n    StopWatch.Start(\"total\")\n    CALL \"Part\"\n    StopWatch.Stop(\"total\")\n    DEBUG(StopWatch.GetUS(\"total\"))\n    INCLUDE \"Last\"\n}",
  "Part.mwg": "ROUTINE Part ON ANY {\n    DEBUG(StopWatch.GetUS(\"total\"))\n}",
  "Last.mwg": "ROUTINE Last ON ANY {\n    DEBUG(Trigger())\n}"
}
test('Les durées CALL et INCLUDE excluent les pauses, y compris pour les parents et les chronomètres', () => {
  const p = analyzeProject(files,'Main.mwg')
  const runWithPause = wait => {
    let time = 0
    const session = createSimulation(p,defaults,() => ++time)
    const paused = session.resume(new Map([['Part.mwg',new Set([2])]]))
    assert.equal(paused.decision,'paused')
    const frozen = structuredClone(paused.flow)
    time += wait
    const r = session.resume()
    assert.deepEqual(paused.flow,frozen)
    assert.deepEqual(r.flow.nodes.map(n => n.name), ['Main','Part','Last','Main','Part','Last'])
    for (const i of [0,3]) {
      const [parent,call,include] = r.flow.nodes.slice(i,i+3)
      assert.equal(parent.elapsedMs, parent.selfMs + call.elapsedMs + include.elapsedMs)
      assert.ok(parent.selfMs > 0)
      assert.equal(parent.trigger, i ? 'Web.Response' : 'Web.Request')
    }
    return [r.flow.nodes,debug(r)]
  }
  assert.deepEqual(runWithPause(90000),runWithPause(0))
})

test('Les routines ignorées restent sans durée. Un blocage clôt toutes les durées actives', () => {
  const p = analyzeProject({...files,'Part.mwg':'ROUTINE Part ON ANY { MWG.Block("Test") }'},'Main.mwg')
  const r = simulate(p,defaults)
  assert.equal(r.decision,'blocked')
  assert.equal(r.flow.nodes.length,2)
  assert.ok(r.flow.nodes.every(n => n.elapsedMs >= n.selfMs && n.selfMs >= 0))
  const skipped = run('ROUTINE Skip ON (Web.Response) { DEBUG(1) }')
  assert.equal(skipped.flow.nodes[0].elapsedMs,undefined)
})
