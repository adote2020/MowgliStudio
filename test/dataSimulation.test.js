import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { analyze } from '../src/language.js'
import { simulate, simulationStatus, createSimulation } from '../src/runtime.js'
import { singleCycle as defaults } from '../src/samples.js'
import { signatures } from '../src/catalog.js'
import { categoryMapping } from '../src/dataSimulation.js'
import { formatChanges } from '../src/format.js'

function parse(code) {
  const p = analyze(Array.isArray(code) ? code.join('\n') : code)
  assert.deepEqual(p.issues, [], JSON.stringify(p.issues))
  return p
}
function run(code, ctx = {}, decision = 'neutral') {
  const result = simulate(parse(code), { ...defaults, ...ctx })
  assert.equal(result.decision, decision, result.reason)
  return result
}
function debug(code, ctx) {
  return run(code, ctx).logs.filter(log => log.type === 'debug').map(log => log.message.slice(8))
}

test('Objets et tableaux JSON littéraux avant et après formatage', () => {
  const code = [
    'JSON item={"values":[-1,2.5e-2,null], "note":"}]", "n":-2}',
    'DEBUG(item.SubNode("values[1]").AsDouble()) DEBUG(item.GetAsNumber("n"))',
    'item = [{"id":1,"valid":true}]',
    'DEBUG(item.At(0).GetAsBool("valid"))',
  ].join('\n')
  let formatted = code
  for (const {from,to,insert} of formatChanges(parse(code)).reverse())
    formatted = formatted.slice(0,from) + insert + formatted.slice(to)
  assert.deepEqual(debug(formatted), ['0.025','-2','TRUE'])
  assert.deepEqual(debug(code), debug(formatted))
  assert.equal(analyze('JSON item = {"x":}').valid,false)
  assert.equal(analyze('JSON item = [1,2').valid,false)
})

test('Exemple complet des collections et du formulaire de simulation', () => {
  const source = readFileSync(new URL('../exemples/JSON_Collections.mwg', import.meta.url), 'utf8')
  const [groups, obj] = debug(source, { groups:'Support, IT' })
  assert.equal(groups,'Support | IT')
  assert.deepEqual(JSON.parse(obj), { name:'Alice',groups:['Support','IT'] })
})

test('Chemins JSON, tableaux imbriqués, valeurs nulles et recherche typée', () => {
  const info = { items:[{id:1,name:'A'}, {id:2,name:'B'}], check:false, n:null, 'a/b':{ '~':17 } }
  assert.deepEqual(debug([
    'JSON j = MWG.ClientSystemInfo()',
    'DEBUG(JSON.SubNode(j, "items[1].name").AsString())',
    'DEBUG(JSON.SubNode(j,"/a~1b/~0").AsNumber())',
    'DEBUG(JSON.ElementMatching(j,"items.id",1).GetAsString("name"))',
    'DEBUG(JSON.ElementMatching(j.Get("items"),"name","B").GetAsNumber("id"))',
    'DEBUG(Valid(JSON.ElementMatching(j,"items.id","1")))',
    'DEBUG(j.GetAsBool("check")) DEBUG(j.Get("check").IsBool())',
    'DEBUG(JSON.IsNull(j.Get("n"))) DEBUG(Valid(j.Get("n"))) DEBUG(Valid(j.Get("absent")))',
    'DEBUG(j.HasMember("constructor")) DEBUG(Valid(JSON.SubNode(j,"__proto__.value")))',
    'DEBUG(GetType(j)) DEBUG(JSON.IsObject(j)) DEBUG(JSON.IsString(j.Get("items").At(0).Get("name")))',
  ], { scpClientInfo:JSON.stringify(info) }),
  ['B','17','A','2','FALSE','FALSE','TRUE','TRUE','TRUE','FALSE','FALSE','FALSE','object','TRUE','TRUE'])
})

test('Opérations JSON sur les tableaux, sans perte des doublons ni modification de la source', () => {
  assert.deepEqual(debug([
    'VECTOR<NUMBER> numbers = 1,3',
    'JSON a = JSON.FromNumberVector(numbers)',
    'JSON b = JSON.ArrayInsertAt(a,1,JSON.FromNumber(2))',
    'JSON c = b.ArrayReplaceAt(0,JSON.FromBool(FALSE)).ArrayRemove(2)',
    'DEBUG(a) DEBUG(b) DEBUG(c) DEBUG(c.At(0).AsBool())',
    'DEBUG(JSON.UnionArrays(a,b)) DEBUG(ArrayAppend(a,c))',
    'DEBUG(JSON.ToStringVector(c)) DEBUG(Valid(JSON.At(a,7)))',
    'VECTOR<STRING> tags = "blue","red"',
    'DEBUG(JSON.FromStringVector(tags).ArrayAppend(TRUE).ArrayAppend(2).ArrayAppend("end"))',
    'DEBUG(JSON.IsArray(a)) DEBUG(a.Size())',
  ]),['[1,3]','[1,2,3]','[false,2]','FALSE','[1,3,1,2,3]','[1,3,[false,2]]',
    '["false","2"]','FALSE','["blue","red",true,2,"end"]','TRUE','2'])
  assert.match(run('DEBUG(JSON.ArrayRemove(JSON.CreateEmptyArray(),0))',{},'unknown').reason,/JSON/)
})

test('Objets, égalité structurelle, clés spéciales, noeuds vides et analyse de texte invalide', () => {
  assert.deepEqual(debug([
    'JSON a = JSON.Set(JSON.CreateEmptyObject(),"x",TRUE).Set("y",2)',
    'JSON b = JSON.CreateEmptyObject().Set("y",2).Set("x",TRUE)',
    'DEBUG(a.Equals(b)) DEBUG(JSON.Remove(a,"x").Keys()) DEBUG(JSON.Keys(a))',
    'DEBUG(JSON.Set(a,"__proto__","test").GetAsString("__proto__"))',
    'DEBUG(JSON.Empty(JSON.CreateNull())) DEBUG(JSON.Empty(JSON.CreateEmptyObject()))',
    'DEBUG(JSON.Empty(JSON.CreateEmptyArray())) DEBUG(JSON.Empty(JSON.FromBool(FALSE)))',
    'DEBUG(JSON.IsValid("null")) DEBUG(Valid(JSON.FromString("bad")))',
    'DEBUG(JSON.IsNull(JSON.FromStringIgnoreErrors("bad")))',
    'DEBUG(JSON.Size(JSON.CreateNull())) DEBUG(JSON.Size(JSON.FromNumber(2)))',
    'DEBUG(JSON.ToFormattedString(a,"  "))',
  ]),['TRUE','["y"]','["x","y"]','test','TRUE','TRUE','TRUE','FALSE','TRUE','FALSE','TRUE','0','0',
    '{\n  "x": true,\n  "y": 2\n}'])
})

test('Conversions numériques JSON et formats de JSON.Set', () => {
  assert.deepEqual(debug([
    'JSON n = JSON.CreateEmptyObject().Set("i",2.5,"int64").Set("d",2,"double")',
    'DEBUG(n.Get("i").IsInt64()) DEBUG(n.Get("d").IsDouble()) DEBUG(n.Get("d").IsNumber())',
    'DEBUG(n.Get("d").IsInt64()) DEBUG(JSON.GetAsNumber(n,"d"))',
    'DEBUG(JSON.FromNumber(2.5).AsDouble()) DEBUG(JSON.FromNumber(2.5).AsInt64())',
    'DEBUG(JSON.FromString("2.0").IsDouble()) DEBUG(JSON.FromString("2").IsInt64())',
    'DEBUG(JSON.Set(n,"u",42,"uint32").GetAsNumber("u"))',
    'DEBUG(JSON.Set(n,"u",42,"uint64").GetAsNumber("u"))',
    'DEBUG(JSON.Set(n,"i",-5,"int32").GetAsNumber("i"))',
  ]), ['TRUE','TRUE','TRUE','FALSE','2','2.5','2','TRUE','TRUE','42','42','-5'])
  const r = run('JSON bad = JSON.Set(JSON.CreateEmptyObject(),"n",1,"unknown")')
  assert.equal(r.vars[0].value,'{}')
  assert.ok(r.logs.some(l => l.type === 'warn'))
  assert.match(run('DEBUG(JSON.Set(JSON.CreateEmptyObject(),"n",-1,"uint32"))',{},'unknown').reason,/plage/)
})

test('Vecteurs de nombres, indices et opérations ensemblistes', () => {
  assert.deepEqual(debug([
    'VECTOR<NUMBER> v = 1,2,3,4,2',
    'VECTOR<NUMBER> w = 2,3',
    'DEBUG(v.GetRange(1,3)) DEBUG(v.Remove(1,3)) DEBUG(v.Remove(w))',
    'DEBUG(v.Insert(7,1)) DEBUG(v.Reverse()) DEBUG(v)',
    'DEBUG(w.IsSubSet(v)) DEBUG(v.IsDisjoined(w)) DEBUG(v.Overlaps(w))',
    'VECTOR<NUMBER> ordered = SetSorted(v,TRUE)',
    'DEBUG(IsSorted(ordered)) DEBUG(ordered.Add(0)) DEBUG(ordered.Set(0,9))',
  ]),['[2,3]','[1,2]','[1,4]','[1,7,2,3,4,2]','[2,4,3,2,1]','[1,2,3,4,2]',
    'TRUE','FALSE','TRUE','TRUE','[0,1,2,2,3,4]','[2,2,3,4,9]'])
})

test('MAP génériques, clés numériques et valeurs composées', () => {
  assert.deepEqual(debug([
    'MAP<STRING,STRING> m = CreateMapStringToString()',
    'MAP<STRING,STRING> a = m.Set("key","old")',
    'MAP<STRING,STRING> b = a.Set("key","new")',
    'DEBUG(m.IsEmpty()) DEBUG(a.Get("key")) DEBUG(b.Get("key")) DEBUG(b.Size())',
    'DEBUG(b.Remove("key").HasKey("key")) DEBUG(b.GetKeys())',
    'VECTOR<NUMBER> ns = 3,7',
    'MAP<NUMBER,VECTOR<NUMBER>> table = (1,ns)',
    'DEBUG(Get(table,1).Get(1)) DEBUG(Set(table,2,ns).GetKeys())',
    'VECTOR<MAP<STRING,STRING>> maps = a,b',
    'DEBUG(Get(Get(maps,1),"key"))',
  ]),['TRUE','old','new','1','FALSE','["key"]','7','[1,2]','new'])
  assert.equal(analyze('MAP<STRING,NUMBER> t DEBUG(Set(t,"bad","value"))').valid,false)
})

test('Conversions MAP et JSON par InternalVariant sans exposer les détails internes', () => {
  assert.deepEqual(debug([
    'JSON obj = JSON.CreateEmptyObject().Set("ok",TRUE).Set("n",3)',
    'MWG.SetUserDefinedVar("obj",obj)',
    'MAP<STRING,MWG.InternalVariant> fields = ToMap(MWG.UserDefinedVar("obj"))',
    'DEBUG(ToBoolean(Get(fields,"ok"))) DEBUG(ToNumber(Get(fields,"n")))',
    'DEBUG(JSON.Set(JSON.CreateEmptyObject(),"obj",fields))',
    'MWG.SetUserDefinedVar("fields",fields)',
    'DEBUG(ToJSON(MWG.UserDefinedVar("fields")).Equals(obj))',
    'DEBUG(ToStringToStringMap(MWG.UserDefinedVar("fields")).Get("n"))',
    'MWG.SetUserDefinedVar("numbers", JSON.FromString("[1,2]"))',
    'DEBUG(ToNumberVector(MWG.UserDefinedVar("numbers")))',
    'DEBUG(ToStringVector(MWG.UserDefinedVar("numbers")))',
    'DEBUG(ToBoolVector(MWG.UserDefinedVar("numbers")))',
    'DEBUG(Valid(ToNumber("abc"))) DEBUG(ToNumber("42"))',
  ]),['TRUE','3','{"obj":{"ok":true,"n":3}}','TRUE','3','[1,2]','["1","2"]','[true,false]','FALSE','42'])
})

test('Plages et vecteurs IP, IPv4 et IPv6, bornes et nombre d’éléments Net.Get', () => {
  assert.deepEqual(debug([
    'VECTOR<STRING> nets = "192.0.2.0/24","2001:db8::/126"',
    'VECTOR<STRING> hosts = "192.0.2.1","2001:db8::3","203.0.113.1"',
    'VECTOR<Net.IP> ips = Net.ToIPList(hosts)',
    'VECTOR<Net.IPRange> ranges = Net.ToIPRange(nets)',
    'DEBUG(Contains(ranges,ips)) DEBUG(ContainsAll(ranges,ips)) DEBUG(ContainsNone(ranges,ips))',
    'DEBUG(ContainsAll(ranges,Net.Get(ips,0,2))) DEBUG(ContainsNone(ranges,Net.Get(ips,2,1)))',
    'DEBUG(Net.Begin(Get(ranges,0))) DEBUG(Net.End(Get(ranges,1)))',
    'DEBUG(Net.Overlaps(Get(ranges,0),Net.ToIPRange("192.0.2.127-192.0.3.2")))',
    'DEBUG(Net.IsIPv4(Get(ips,0))) DEBUG(Net.IsIPv6(Get(ips,1)))',
    'DEBUG(VectorUtils.EqualsIgnoreOrder(ips,Reverse(ips)))',
    'DEBUG(Net.Insert(ips,Net.ToIP("192.0.2.9"),1).Get(1))',
  ]),['TRUE','FALSE','FALSE','TRUE','TRUE','192.0.2.0','2001:db8::3','TRUE','TRUE','TRUE','TRUE','192.0.2.9'])
})

test('Conversions de catégories GTI, DLP et vidéo avec identifiants fictifs', () => {
  assert.deepEqual(debug([
    'VECTOR<NUMBER> ids = 12345,67890',
    'VECTOR<MWG.UrlCategory> cats = ToWebUrlCategoryList(ids)',
    'DEBUG(ToIDString(ToWebUrlCategory(12345))) DEBUG(ToShortString(cats))',
    'DEBUG(VectorUtils.EqualsIgnoreOrder(cats, Reverse(cats)))',
    'DEBUG(ToIDString(ToWebUrlCategory(50)))',
    'DEBUG(ToDLPClassification("demo")) DEBUG(ToString(ToYouTubeVideoCategory("123")))',
  ],{gtiMapping:'{"12345":"Games","67890":"Travel"}'}),['12345','Games, Travel','TRUE','50','demo','123'])
  assert.throws(() => categoryMapping('{"1":"Games","2":"Games"}'))
  assert.throws(() => categoryMapping('{"no":"Games"}'))
})

test('Pause conditionnelle JSON puis modification sans réécriture de l’historique', () => {
  const session = createSimulation(parse([
    'JSON j = JSON.CreateEmptyObject().Set("n",1)',
    'j = JSON.Set(j,"n",2)',
  ]),defaults)
  const pause = session.resume(new Map([[undefined,new Map([[2,'JSON.GetAsNumber(j,"n") == 1']])]]))
  assert.equal(pause.decision,'paused')
  assert.equal(session.resume().vars[0].value,'{"n":2}')
  assert.equal(pause.vars[0].value,'{"n":1}')
})

test('Toutes les signatures JSON et les conversions du catalogue ont un statut local', () => {
  const selected = signatures.filter(s => /^(JSON\.|VectorUtils\.|Net\.|To[A-Z]|ArrayAppend$|GetType$|CreateMapStringToString$)/.test(s.name))
  assert.deepEqual(selected.filter(s => simulationStatus(s) === 'unavailable').map(s => s.label),[])
})
