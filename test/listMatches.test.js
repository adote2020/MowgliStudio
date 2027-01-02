import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { analyze, analyzeProject } from '../src/language.js'
import { createSimulation, simulate, simulationStatus } from '../src/runtime.js'
import { singleCycle } from '../src/samples.js'
import { configUses, makeConfig } from '../src/configuration.js'
import { transferType, exampleTransfers } from '../src/fileTransfers.js'
import { signatures } from '../src/catalog.js'
import { makeList } from '../src/lists.js'
import { importProject } from '../src/project.js'

const transfers = entries => makeConfig({
  id: 'FileTransfers', type: transferType, description: '', transfers: entries,
}, [])
const config = transfers(exampleTransfers)
const debug = result => result.logs.filter(l => l.type === 'debug').map(l => l.message.slice(8))
function run(src, ctx = {}, lists = []) {
  const p = analyze(src, lists, [], [config])
  assert.deepEqual(p.issues, [])
  const result = simulate(p, { ...singleCycle, ...ctx })
  assert.notEqual(result.decision, 'unknown', result.reason)
  return result
}

test('Exemple complet des listes et MAP, enregistrement par règle et historique', () => {
  const r = run(readFileSync(new URL('../exemples/Listes_MAP.mwg', import.meta.url), 'utf8'))
  assert.deepEqual(debug(r), ['Documents','files.example.org','TRUE','files.example.org/*.pdf','TRUE'])
  const [stored] = r.listMatches.stored
  assert.equal(stored.rule, 'Listes_MAP')
  assert.equal(stored.entries[0].list, 'Documents PDF')
  assert.equal(stored.entries[0].mapped, 'Documents')
  assert.equal(r.history.find(step => step.listMatch)?.listMatch.last.element, 'files.example.org')
})

test('MAP par index, doublons, clé absente, valeur vide et vecteur plus court', () => {
  const r = run([
    'VECTOR<STRING> keys = "one","one","two","three"',
    'VECTOR<STRING> values = "first","second",""',
    'DEBUG(MWG.ListLastMatches())',
    'DEBUG(MWG.MapInList(keys,values,"one"))',
    'DEBUG(MWG.MapInList(keys,values,"two"))',
    'DEBUG(MWG.ListLastMatches())',
    'DEBUG(MWG.MapInList(keys,values,"three"))',
    'DEBUG(MWG.MapInList(keys,values,"ONE"))',
    'DEBUG(MWG.ListLastMatches())',
  ].join('\n'))
  assert.deepEqual(debug(r), ['""','first','""','two','""','""','""'])
  assert.equal(r.listMatches.last.matched, false)
})

test('MAP par motif complet, priorité de la première ligne et caractères littéraux', () => {
  const r = run([
    'VECTOR<STRING> keys = "a+.?/file.*","a*","*"',
    'VECTOR<STRING> vals = "exact","prefix","fallback"',
    'DEBUG(MWG.MapMatchInList(keys,vals,"a+.x/file.pdf"))',
    'DEBUG(MWG.MapMatchInList(keys,vals,"aZZx/file.pdf"))',
    'DEBUG(MWG.MapMatchInList(keys,vals,"ba+.x/file.pdf"))',
  ].join('\n'))
  assert.deepEqual(debug(r), ['exact','prefix','fallback'])
})

test('SmartMatch valide et évalue ses deux branches avec les priorités logiques', () => {
  const patterns = ['finance* OR payroll*','(finance* OR payroll*) AND NOT *.test','', 'a OR', 'AND a',
    'a OR (b AND)', '(a', 'a)', 'a AND AND b', 'NOT', '""', '"test', '('.repeat(200) + 'x' + ')'.repeat(200)]
  const r = run(patterns.map(p => 'DEBUG(MWG.IsSmartMatchStringValid(' + JSON.stringify(p) + '))').join('\n') +
    '\nDEBUG(MWG.SmartMatch(MWG.Url(), "(finance* OR payroll*) AND NOT *.test"))' +
    '\nDEBUG(MWG.SmartMatch(MWG.Url(), "finance* OR payroll* AND NOT *.test"))',
  { url: 'https://finance.test/' })
  assert.deepEqual(debug(r), ['TRUE','TRUE',...patterns.slice(2).map(() => 'FALSE'),'FALSE','TRUE'])
})

test('Les recherches conservent la casse trouvée et les clés MAP, même si la valeur est vide', () => {
  const map = makeList({ name: 'Labels', kind: 'MAP', pairs: [['Blue','']] }, [])
  const r = run([
    'VECTOR<STRING> colors = "Red","Blue"',
    'DEBUG(ContainsCaseInsensitive(colors,"blue"))',
    'DEBUG(MWG.ListLastMatches())',
    'DEBUG(ContainsMatch(colors, ToRegExJSi("^Re")))',
    'DEBUG(MWG.ListLastMatches())',
    'DEBUG(Get(list_Labels,"Blue"))',
    'DEBUG(MWG.ListLastMatches())',
    'DEBUG(HasKey(list_Labels,"Yellow"))',
    'DEBUG(MWG.ListLastMatches())',
  ].join('\n'), {}, [map])
  assert.deepEqual(debug(r), ['TRUE','Blue','TRUE','Red','""','Blue','FALSE','""'])
})

test('Cache par liste partagé dans CALL, résultat FALSE et isolation entre simulations', () => {
  const p = analyzeProject({
    'main.mwg': 'VECTOR<STRING> v="A","B"\nDEBUG(MWG.CacheListMatchInfo(Contains(v,"A"),"first"))\nCALL "Child"',
    'child.mwg': 'ROUTINE Child ON ANY { DEBUG(MWG.ListLastMatches())\nDEBUG(MWG.CacheListMatchInfo(FALSE,"second"))\nMWG.StoreListMatchInfo(RoutineName()) }',
  }, 'main.mwg')
  assert.deepEqual(p.issues, [])
  const r = simulate(p, singleCycle)
  assert.deepEqual(debug(r), ['TRUE','A','FALSE'])
  assert.equal(r.listMatches.stored[0].rule, 'Child')
  assert.deepEqual(r.listMatches.stored[0].entries.map(x => [x.list,x.matched,x.element]),
    [['first',true,'A'],['second',false,'']])
  assert.deepEqual(run('DEBUG(MWG.ListLastMatches())').listMatches.stored, [])
})

test('Une condition de pause ne remplace ni la dernière recherche ni le cache', () => {
  const p = analyzeProject({'demo.mwg':'VECTOR<STRING> v="A","B"\nDEBUG(Contains(v,"A"))\nDEBUG(MWG.ListLastMatches())'}, 'demo.mwg')
  const session = createSimulation(p, singleCycle)
  const pause = session.resume(new Map([['demo.mwg',new Map([[3,'MWG.CacheListMatchInfo(Contains(v,"B"),"probe")']])]]))
  assert.equal(pause.decision, 'paused', pause.reason)
  assert.equal(pause.listMatches.last.element, 'A')
  assert.equal(pause.listMatches.cached.length, 0)
  assert.deepEqual(debug(session.resume()), ['TRUE','A'])
})

test('Transferts, domaine et type sur la même ligne, sous-domaines stricts et liste vide', () => {
  const r = run(['FILES.EXAMPLE.ORG.','other.example.org','example.org','notexample.org','files.example.org.bad']
    .map(domain => 'DEBUG(Contains(MWG.FileTransfers, "' + domain + '", MediaType.Ensured()))').join('\n') +
    '\nDEBUG(Contains(MWG.FileTransfers, "other.example.org", ToMediaType("application/zip")))' +
    '\nDEBUG(Contains(MWG.FileTransfers, "example.org", ToMediaType("application/zip")))',
  {mediaTypes:['image/png','application/pdf']})
  assert.deepEqual(debug(r), ['TRUE','FALSE','FALSE','FALSE','FALSE','TRUE','FALSE'])
  assert.deepEqual(debug(run('DEBUG(Contains(MWG.FileTransfers,"files.example.org",MediaType.Ensured()))',
    {mediaTypes:[]})), ['FALSE'])
  assert.deepEqual(transfers(undefined).transfers, [])
})

test('Les deux appels insérables lisent la réponse Internet du projet', () => {
  const code = configUses(config).filter(s => s.name === 'Contains').map(s => 'DEBUG(' + s.code + ')').join('\n')
  const result = run(code, { autoResponse:true, url:'https://files.example.org/guide.pdf',
    mediaTypes:undefined, responseHeaders:'Content-Type: application/pdf; charset=utf-8' })
  assert.deepEqual(debug(result), ['FALSE','FALSE','TRUE','TRUE'])
  assert.equal(result.listMatches.last.element,'files.example.org · application/pdf')
})

test('Refus des transferts mal formés, inconnus et en double', () => {
  for (const domain of ['https://example.org','*example.org','.example.org','ex..org','-demo.org',''])
    assert.throws(() => transfers([{domain,mediaType:'image/png'}]), /Domaine/)
  assert.throws(() => transfers([{domain:'*',mediaType:'unknown/test'}]), /catalogue/)
  assert.throws(() => transfers([...exampleTransfers,{domain:'Files.example.org.',mediaType:'application/PDF'}]), /déjà/)
  assert.throws(() => transfers({}), /invalide/)
})

test('Le projet de démonstration autorise le PDF et bloque un type absent', () => {
  const project = importProject(readFileSync(new URL('../exemples/transferts.mowgli.json', import.meta.url), 'utf8'))
  const code = analyzeProject(project.files, project.file, project.lists, new Map(), project.configs)
  assert.deepEqual(code.issues, [])
  assert.equal(simulate(code, project.ctx).decision, 'allowed')
  assert.equal(simulate(code, { ...project.ctx, responseHeaders: 'Content-Type: image/png' }).decision, 'blocked')
})

test('La référence signale les huit nouvelles signatures', () => {
  const items = signatures.filter(s => s.name === 'Contains' && s.args[0] === transferType ||
    /^MWG\.(?:MapInList|MapMatchInList|IsSmartMatchStringValid|ListLastMatches|CacheListMatchInfo|StoreListMatchInfo)$/.test(s.name))
  assert.equal(items.length, 8)
  for (const item of items) assert.notEqual(simulationStatus(item), 'unavailable', item.label)
})
