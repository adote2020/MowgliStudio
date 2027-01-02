import test from 'node:test'
import assert from 'node:assert/strict'
import { analyze, ROOT_POLICY } from '../src/language.js'
import { simulate, createSimulation } from '../src/runtime.js'
import { singleCycle as defaults } from '../src/samples.js'
import { mediaGroups, mediaLabel, mediaSelection } from '../src/mediaCatalog.js'
import { signatures } from '../src/catalog.js'
import { makeList } from '../src/lists.js'
import { exportProject, importProject } from '../src/project.js'

const pdf = 'application/pdf', png = 'image/png'
const confirmed = { mediaTypes: [pdf, png], notEnsuredMediaTypes: ['text/plain'] }
function run(source, ctx = {}, lists = []) {
  const p = analyze(source, lists)
  assert.deepEqual(p.issues, [])
  const result = simulate(p, { ...defaults, ...ctx })
  assert.notEqual(result.decision, 'unknown', result.reason)
  return result
}
function debug(source, ctx) {
  return run(source, ctx).logs.filter(log => log.type === 'debug').map(log => log.message.slice('DEBUG · '.length))
}

test('Chaque signature MediaType du catalogue est reconnue en simulation', () => {
  const code = signatures.filter(s => s.name.startsWith('MediaType.')).map(s => {
    const params = s.name === 'MediaType.FindMatch' ? 'MediaType.Ensured(), "*/*"' :
      s.name === 'MediaType.NormalizedName' ? '"IMAGE/PNG"' : ''
    const call = s.name + '(' + params + ')'
    return s.result === 'VOID' ? call : 'DEBUG(' + call + ')'
  })
  assert.equal(code.length, 17)
  assert.equal(debug(code.join('\n'), { ...confirmed, trigger: 'Web.Response' }).length, 16)
})

test('Sélections indépendantes, ordre de sélection, listes SSE et vecteurs vides', () => {
  const list = makeList({ name: 'Documents', kind: 'MediaType', content: pdf }, [])
  const result = run('VECTOR<MediaType> current_mediatype = MediaType.Ensured()\n' +
    'IF Overlaps(current_mediatype, list_Documents) AND Contains(MWG.MediaTypeListByName("Documents"), current_mediatype.Get(0)) THEN MWG.Block("PDF")', confirmed, [list])
  assert.equal(result.decision, 'blocked')
  assert.equal(result.vars[0].value, JSON.stringify([pdf, png]))
  assert.deepEqual(debug('DEBUG(MediaType.NotEnsured()) DEBUG(MediaType.IsText())', confirmed), ['["text/plain"]', 'FALSE'])
  assert.deepEqual(debug('DEBUG(MediaType.Ensured()) DEBUG(MediaType.NotEnsured()) DEBUG(MediaType.IsMagicBytesMismatch())'),
    ['[]', '[]', 'FALSE'])
})

test('Groupes Skyhigh, y compris les types appartenant à plusieurs groupes et les objets composites', () => {
  for (const [type, group] of [[pdf, 'Document'], [png, 'Image'], ['audio/mpeg', 'Audio'],
    ['video/mp4', 'Video'], ['application/x-sqlite-db', 'Database'], ['text/plain', 'Text'],
    ['application/zip', 'Archive'], ['application/executable', 'Executable']]) {
    const code = 'DEBUG(MediaType.Is' + group + '())'
    assert.deepEqual(debug(code, { mediaTypes: [type] }), ['TRUE'])
    assert.deepEqual(debug(code, { notEnsuredMediaTypes: [type] }), ['FALSE'])
  }
  assert.deepEqual(debug('DEBUG(MediaType.IsAudio) DEBUG(MediaType.IsVideo)', { mediaTypes: ['video/webm'] }), ['TRUE', 'TRUE'])
  for (const [type, override, expected] of [['multipart/mixed', undefined, 'TRUE'], ['application/zip', false, 'FALSE'], [pdf, true, 'TRUE']])
    assert.deepEqual(debug('DEBUG(MediaType.IsCompositeobject())', { mediaTypes: [type], compositeObject: override }), [expected])
})

test('FindMatch traite les jokers, renvoie le premier indice ou -1 et respecte les caractères littéraux', () => {
  const code = 'VECTOR<MediaType> types = ["application/json", "image/png", "image/svg+xml"]\n' +
    ['image/*', 'IMAGE/P?G', 'image/svg+xml', 'image/p.g', 'video/*', '*'].map(pattern =>
      'DEBUG(MediaType.FindMatch(types, "' + pattern + '"))').join('\n')
  assert.deepEqual(debug(code), ['1', '1', '2', '-1', '-1', '0'])
  assert.deepEqual(debug('DEBUG(MediaType.NormalizedName(" IMAGE/JPEG ; charset=UTF-8")) DEBUG(ToMediaType("TEXT/PLAIN"))'),
    ['image/jpeg', 'text/plain'])
})

test('Extensions courantes, inconnues, URL encodée et Content-Disposition prioritaire', () => {
  for (const [path, expected] of [['fichier%2EPDF?download=zip', [pdf]], ['sans-extension', []],
    ['doc.xyzabc', []], ['fichier.EXE', ['application/executable', 'application/x-msdownload']]]) {
    assert.deepEqual(debug('DEBUG(MediaType.FromExtension())', { url: 'https://exemple.test/' + path }), [JSON.stringify(expected)])
  }
  const responseHeaders = 'Content-Disposition: attachment; filename="a.txt"; filename*=UTF-8\'\'test%20image.PNG'
  assert.deepEqual(debug('DEBUG(MediaType.FromExtension())', { responseHeaders, trigger: 'Web.Response' }), ['["image/png"]'])
})

test('Correction dans la réponse simulée, sans modifier la requête ni les paramètres', () => {
  const ctx = { ...confirmed, trigger: 'EmbeddedObject', initial: 'Web.Response',
    headers: 'Content-Type: image/png', responseHeaders: 'Content-Type: TEXT/HTML; charset=utf-8' }
  const code = 'DEBUG(MediaType.FromHeader()) DEBUG(MediaType.IsMagicBytesMismatch())\n' +
    'MediaType.FixContentType()\nDEBUG(MWG.BodyMediaTypeFromHeader()) DEBUG(MediaType.IsMagicBytesMismatch())\n' +
    'DEBUG(MWG.Get(MWG.Headers(MWG.Response()), "Content-Type")) DEBUG(MWG.Get(MWG.Headers(MWG.Request()), "Content-Type"))'
  assert.deepEqual(debug(code, ctx), ['text/html', 'TRUE', pdf, 'FALSE', pdf, png])
  assert.deepEqual(debug('DEBUG(MediaType.FromHeader())', ctx), ['text/html'])
  assert.deepEqual(debug('MediaType.FixContentType() DEBUG(MediaType.FromHeader())', { ...ctx, trigger: 'Web.Request' }), [png])
  assert.deepEqual(debug('MediaType.FixContentType() DEBUG(MediaType.FromHeader())', { ...ctx, responseHeaders: 'Content-Type: image/png' }), [png])
})

test('Manipulations des vecteurs sans modifier la sélection et point d’arrêt conditionnel', t => {
  t.mock.method(performance, 'now', () => 0) // Comparer les deux exécutions à horloge constante.
  const code = 'VECTOR<MediaType> v = MediaType.Ensured()\n' +
    'DEBUG(Reverse(v).ToString()) DEBUG(GetRange(v,0,1).ToString()) DEBUG(Remove(v,0,0).ToString())\n' +
    'DEBUG(VectorUtils.EqualsIgnoreOrder(v,Reverse(v))) DEBUG(IsDisjoined(v,MediaType.NotEnsured()))\n' +
    'DEBUG(IsSubSet(v,Join(v,v))) DEBUG(Insert(v,ToMediaType("text/html"),1).Get(1)) DEBUG(Size(Remove(v,v)))\n' +
    'DEBUG(MediaType.Ensured().ToString("|"))'
  assert.deepEqual(debug(code, confirmed), ['image/png, application/pdf', pdf, png, 'TRUE','TRUE','TRUE','text/html','0',pdf+'|'+png])
  const p = analyze(code)
  const session = createSimulation(p, { ...defaults, ...confirmed })
  assert.equal(session.resume(new Map([[undefined, new Map([[2, 'MediaType.IsImage()']])]])).decision, 'paused')
  assert.deepEqual(session.resume(), simulate(p, { ...defaults, ...confirmed }))
})

test('Projet complet, doublons de catalogue, deux niveaux de confiance et catégories URL', () => {
  const file = 'Test.mwg'
  const keys = mediaGroups.flatMap(([, ids]) => ids).reverse()
  const ctx = { ...defaults, urlCategories: ['Games'], urlCategory: 'Games', compositeObject: false,
    mediaTypes: keys.map(mediaLabel), mediaKeys: keys, notEnsuredMediaTypes: [], notEnsuredMediaKeys: [] }
  const save = () => exportProject({ file, files: { [ROOT_POLICY]: '', [file]: 'DEBUG(1)' }, tabs: [file],
    settings: { theme: 'Clair', size: 14, wrap: false }, lists: [], configs: [], ctx })
  assert.deepEqual(importProject(save()).ctx, ctx)
  assert.deepEqual(debug('DEBUG(Size(MediaType.Ensured()))', ctx), ['824'])
  Object.assign(ctx, confirmed, { mediaKeys: mediaSelection(confirmed.mediaTypes), notEnsuredMediaKeys: mediaSelection(confirmed.notEnsuredMediaTypes) })
  assert.deepEqual(importProject(save()).ctx, ctx)
  for (const invalid of [{ mediaTypes: 'text/html' }, { mediaKeys: [-1] }, { mediaTypes: ['bad'], mediaKeys: undefined },
    { compositeObject: 1 }, { notEnsuredMediaTypes: [pdf], notEnsuredMediaKeys: undefined }]) {
    const raw = JSON.parse(save())
    Object.assign(raw.simulation, invalid)
    assert.throws(() => importProject(JSON.stringify(raw)), /MediaType/)
  }
})
