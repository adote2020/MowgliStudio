import test from 'node:test'
import assert from 'node:assert/strict'
import { analyze } from '../src/language.js'
import { simulate, simulationStatus, createSimulation } from '../src/runtime.js'
import { singleCycle as defaults } from '../src/samples.js'
import { signatures } from '../src/catalog.js'
import { makeList } from '../src/lists.js'

function parse(lines, lists = []) {
  const program = analyze(lines.join('\n'), lists)
  assert.deepEqual(program.issues, [], lines.join('\n') + '\n' + JSON.stringify(program.issues))
  return program
}
function run(lines, ctx = {}, lists) {
  const result = simulate(parse(lines, lists), { ...defaults, ...ctx })
  assert.equal(result.decision, 'neutral', result.reason)
  return result
}
function debug(lines, ctx, lists) {
  return run(lines, ctx, lists).logs.filter(l => l.type === 'debug').map(l => l.message.slice(8))
}

test('Extraction, insertion et remplacement par position et longueur', () => {
  assert.deepEqual(debug([
    'STRING s = "abc123def"',
    'DEBUG(Slice(s,3))', 'DEBUG(s.Slice(3,2))', 'DEBUG(s.Slice(3,0))',
    'DEBUG(SubstringBetween(s,"bc","de"))', 'DEBUG(s.SubstringBetween("z","1"))',
    'DEBUG(Insert(s,3,"+"))', 'DEBUG(s.Replace(3,"X"))', 'DEBUG(Replace(s,3,3,"X"))',
    'DEBUG(Erase(s,3,-1))', 'DEBUG(s.Erase(-1,1))', 'DEBUG(EraseAll("ababa","ab"))',
    'DEBUG(ReplaceAll("a.a.","." ,"$1"))', 'DEBUG(ReplaceFirst("a.a.",".","$&"))',
    'DEBUG(ReplaceAll("abc","","x"))', 'DEBUG(s)',
  ]), ['123def','12','""','123','""','abc+123def','abcX','abcXdef','abc','abc123def','a','a$1a$1','a$&a.','abc','abc123def'])
})

test('Recherche, offsets et nettoyage des extrémités', () => {
  assert.deepEqual(debug([
    'STRING s = "a-b:c-b"',
    'DEBUG(s.FindFirstOf(":-"))', 'DEBUG(FindFirstOf(s,":-",2))',
    'DEBUG(FindLastOf(s,"-:"))', 'DEBUG(s.FindLastOf("-:",4))',
    'DEBUG(s.FindLast("-b"))', 'DEBUG(FindLast(s,"-b",3))',
    'DEBUG(ReverseFind(s,3,"-b"))', 'DEBUG(s.ReverseFind("z"))',
    'DEBUG(TrimLeft("  abc "))', 'DEBUG(TrimRight("  abc "))',
    'DEBUG(TrimLeft("-+a+","+--"))','DEBUG(TrimRight("-a+-","+-"))',
    'DEBUG(Trim("..aa.-","-."))', 'DEBUG("  x".Trim(""))',
  ]), ['1','3','5','3','5','1','1','-1','abc ','  abc','a+','-a','aa','  x'])
})

test('Valeurs de repli, types, échappements et séparateurs', () => {
  assert.deepEqual(debug([
    'MWG.SetUserDefinedVar("n",0)',
    'DEBUG(ReplaceIfEmpty(MWG.UserDefinedVar("missing"),"none"))',
    'DEBUG(MWG.UserDefinedVar("n").ReplaceIfEmpty("none"))',
    'DEBUG(ReplaceIfEquals(MWG.UserDefinedVar("n"),"0","zero"))',
    'DEBUG("".ReplaceIfEmpty("empty"))','DEBUG(ReplaceIfEquals("B","A","C"))',
    'DEBUG(EscapeHTML("<a&>"))', 'DEBUG(EscapeJSON("x\\n\\"z"))',
    'DEBUG(ToString(12.345,2))', 'DEBUG(ToString(12,2))',
    'DEBUG(ToVolumeString(1048576))', 'DEBUG(ToDataRef("é").ToString())',
    'DEBUG(MWG.CRLFString().Length())', 'DEBUG(MWG.LFString().Length())',
    'DEBUG(TextLanguage("Bonjour le monde"))', 'DEBUG(TextLanguage("Hello world"))',
  ]), ['none','0','zero','empty','B','&lt;a&amp;&gt;','x\\n\\"z','12.35','12.00','1 MB','é','2','1','fr','en'])
})

test('Vecteurs de chaînes, casse et recherche par motif', () => {
  assert.deepEqual(debug([
    'VECTOR<STRING> v = "User","Team-A","Team-B"',
    'VECTOR<STRING> w = "user"',
    'DEBUG(FindWildCardMatch(v,"Team-?"))','DEBUG(Find(v,ToRegExJSi("Team-.*")))',
    'DEBUG(Find(v,"Team-.*"))', 'DEBUG(v.Find(ToRegExJSi("am-A")))', 'DEBUG(OverlapsCaseInsensitive(v,w))',
    'DEBUG(IsSubSetCaseInsensitive(w,v))', 'DEBUG(IsDisjoinedCaseInsensitive(v,w))',
    'DEBUG(Reverse(v.GetRange(1,3)))', 'DEBUG(v.Insert("New",1).Remove(2,3))',
    'DEBUG(Remove(v,v))','DEBUG(v.IsSubSet(v))','DEBUG(v.IsDisjoined(w))',
  ]), ['1','1','-1','1','TRUE','TRUE','FALSE','["Team-B","Team-A"]','["User","New"]','[]','TRUE','TRUE'])
})

test('RE2 distingue chaîne complète, recherche, correspondances et groupes capturés', () => {
  assert.deepEqual(debug([
    'RegExJSi p = ToRegExJSi("([a-z])([0-9])")',
    'STRING s = "a1 b2"',
    'DEBUG(p.Matches(s))', 'DEBUG(p.Search(s))', 'DEBUG(RegExJSi.SearchAllMatches(p,s))',
    'DEBUG(p.FindAll(s))', 'DEBUG(p.WildcardMatch(s))',
    'DEBUG(RegExJSi.FindAll(ToRegExJSi("[0-9]"),s))',
    'DEBUG(p.FindAll("none"))', 'DEBUG(p.WildcardMatch("none"))',
    'DEBUG(RegExJSi.SearchAllMatches(ToRegExJSi("^|$"),"x"))',
    'DEBUG(RegExJSi.FindAll(ToRegExJSi("(a)?(b)"),"b"))',
  ]), ['FALSE','TRUE','["a1","b2"]','["a","1","b","2"]','["a","1"]','["1","2"]','[]','[]','["",""]','["","b"]'])
})

test('Remplacements RE2 avec groupes, dollar et antislash, premier ou tous', () => {
  assert.deepEqual(debug([
    'RegExJSi p = ToRegExJSi("([a-z])([0-9])")',
    'DEBUG(p.ReplaceAllMatches("a1 b2","\\\\2-\\\\1"))',
    'DEBUG(RegExJSi.ReplaceFirstMatch(p,"a1 b2","$2$1"))',
    'DEBUG(RegExJSi.ReplaceAllMatches("a","aba","x"))',
    'DEBUG(RegExJSi.ReplaceFirstMatch("a","aba","x"))',
    'DEBUG(RegExJSi.ReplaceAllMatches("^|$","test","!"))',
    'DEBUG(RegExJSi.ReplaceAllMatches("x","abc","z"))',
  ]), ['1-a 2-b','1a b2','xbx','xba','!test!','abc'])
})

test('Glob, nom commun et liste convertie de valeurs littérales', () => {
  assert.deepEqual(debug([
    'RegExJSi p = RegExJSi.GlobToRegExJSi("a?.txt",TRUE)',
    'DEBUG(p.Search("xa1.txt"))', 'DEBUG(p.Matches("a1.txt"))', 'DEBUG(p.Matches("a1xtxt"))',
    'DEBUG(RegExJSi.GlobToRegExJSi("a?.txt",FALSE).Search("xa1.txt"))',
    'DEBUG(RegExJSi.Matches(MWG.GlobOrRegExToRegEx("*.test"),"a.test"))',
    'DEBUG(RegExJSi.Matches(MWG.GlobOrRegExToRegEx("reg(abc.*)"),"abc123"))',
    'DEBUG(MWG.X509CommonNameToRegEx("*.example.org").Matches("X.example.org"))',
    'VECTOR<STRING> names = "a.b","test+"',
    'RegExJSi.List list = ToRegExJSiList(names)',
    'MWG.SetUserDefinedVar("patterns",names)',
    'DEBUG(MWG.UserDefinedVar("patterns").ToRegExJSiList().Matches("test+"))',
    'DEBUG(list.Matches("a.b"))', 'DEBUG(list.Matches("axb"))', 'DEBUG(list.Matches("test+"))',
    'DEBUG(MWG.X509CommonNamesToRegExList(names).Size())',
  ]), ['FALSE','TRUE','FALSE','TRUE','TRUE','TRUE','TRUE','TRUE','TRUE','FALSE','TRUE','2'])
})

test('Append copie, Add modifie la liste en mémoire et les instantanés restent indépendants', () => {
  const list = makeList({name:'Patterns', kind:'REGEX', content:'a'}, [])
  const result = run([
    'RegExJSi.List first = list_Patterns',
    'RegExJSi.List second = first.Append("b")',
    'RegExJSi.Add(first,ToRegExJSi("c"))',
    'first.Add("d")',
    'RegExJSi.List empty = RegExJSi.List()',
    'DEBUG(first.ToString("|"))','DEBUG(RegExJSiList.ToString(second,","))',
    'DEBUG(RegExJSiListPtr.ToString(empty,","))',
    'DEBUG(second.Append(ToRegExJSi("e")).Reverse().GetRange(0,2))',
    'DEBUG(Insert(first,ToRegExJSi("x"),1).Remove(0,1))',
    'DEBUG(Remove(first,second))','DEBUG(first.Overlaps(second))',
    'DEBUG(IsDisjoined(empty,first))','DEBUG(IsSubSet(empty,second))',
  ], {}, [list])
  assert.equal(result.history.find(s=>s.changed==='first').vars.find(v=>v.name==='first').value,'["a"]')
  assert.deepEqual(list.values,['a'])
  assert.deepEqual(result.logs.filter(l=>l.type==='debug').map(l=>l.message.slice(8)),
    ['a|c|d','a,b','""','["e","b"]','["c","d"]','["c","d"]','TRUE','TRUE','TRUE'])
})

test('Filtrer puis supprimer les valeurs répétées des en-têtes', () => {
  assert.deepEqual(debug([
    'MWG.HeaderMap h = MWG.Request.Headers',
    'RegExJSi p = ToRegExJSi("a.*")',
    'DEBUG(MWG.GetAllMatching(h,"X-Test",p))','DEBUG(h.GetAnyMatching("x-test",p))',
    'MWG.RemoveAllMatching(h,"X-Test",p)','DEBUG(h.GetAll("x-test"))',
    'DEBUG(h.HasMatchingHeader("x-other",p))','MWG.RemoveAllMatching(h,p)',
    'DEBUG(h.HasHeader("x-other"))',
  ], { headers: 'X-Test: ab\nX-Test: zz\nX-Test: ac\nX-Other: ad' }),
  ['["ab","ac"]','ab','["zz"]','TRUE','FALSE'])
})

test('Motif invalide, bornes du résultat et point d’arrêt conditionnel', () => {
  for (const bad of ['RegExJSi.Matches("[","a")', 'ToString(1,101)',
    'ReplaceAll("'+'a'.repeat(500)+'","a","'+'b'.repeat(500)+'")',
    'RegExJSi.ReplaceAllMatches("a","'+'a'.repeat(500)+'","'+'b'.repeat(500)+'")']) {
    const r = simulate(parse(['DEBUG('+bad+')']), defaults)
    assert.equal(r.decision,'unknown')
    assert.match(r.reason,/invalide|décimales|volumineuse/)
  }
  const session = createSimulation(parse(['STRING s = "abc123"','DEBUG(s)']),defaults)
  assert.equal(session.resume(new Map([[undefined,new Map([[2,'ToRegExJSi("[0-9]").Search(s)']])]])).decision,'paused')
  assert.equal(session.resume().decision,'neutral')
})

test('Référence · état par signature, variantes et cas configurables', () => {
  const status = name => signatures.filter(s=>s.name===name).map(simulationStatus)
  assert.deepEqual(status('MWG.CloudServiceID'),['configurable'])
  assert.deepEqual(status('MWG.SetRaw'),['partial'])
  assert.deepEqual(status('MWG.Enable'),['partial','unavailable'])
  assert.deepEqual(status('MWG.GetPropertyValue'),['available','partial'])
  assert.deepEqual(status('RegExJSi.Add'),['available','available'])
  assert.deepEqual(status('RegExJSi.Search'),['available'])
  assert.deepEqual(status('TextLanguage'),['partial'])
  assert.ok(signatures.filter(s=>s.name.startsWith('RegExJSi')).every(s=>simulationStatus(s)==='available'))
  assert.ok(signatures.filter(s=>s.args.includes('RegExJSi')).every(s=>simulationStatus(s)!=='unavailable'))
  assert.deepEqual(new Set(signatures.map(simulationStatus)),new Set(['available','partial','configurable','unavailable']))
})
