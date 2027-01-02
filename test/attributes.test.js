import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { analyze, analyzeProject } from '../src/language.js'
import { simulate } from '../src/runtime.js'
import { singleCycle as defaults } from '../src/samples.js'

const example = readFileSync(new URL('../exemples/attributs-routine.mwg', import.meta.url), 'utf8')
function debug(program, trigger) {
  return simulate(program, { ...defaults, trigger })
    .logs.filter((l) => l.type === 'debug')
    .map((l) => l.message)
}

test('Attributs de verif_category avec enabled et trois déclencheurs', () => {
  const p = analyze(example)
  assert.deepEqual(p.issues, [])
  assert.deepEqual(p.roots[0].attributes, {
    enabled: 'true',
    displayName: 'verif category',
    prerun: 'false',
  })
  for (const trigger of ['Web.Request', 'Web.Response', 'EmbeddedObject']) {
    assert.deepEqual(debug(p, trigger), ['DEBUG · bonjour'])
  }
  assert.deepEqual(debug(p, 'Error'), [])
})

test('Seul enabled est accepté, avec une correction ciblée pour enable', () => {
  const p = analyze(example.replace('enabled=', 'enable='))
  assert.equal(p.valid, false)
  assert.equal(p.issues.length, 1)
  assert.match(p.issues[0].message, /Utilisez « enabled »/)
  assert.equal(p.source.slice(p.issues[0].from, p.issues[0].to), 'enable')
})

test('Attributs multilignes, nom affiché échappé et CALL par le nom de routine', () => {
  const p = analyzeProject(
    {
      'main.mwg': 'ROUTINE main ON ANY [prerun="false"] { CALL "verif" }',
      'verif.mwg':
        'ROUTINE verif ON () [\n displayName="Vérif, [a] \\"test\\"", // commentaire\n enabled="true"\n] {\nSTRING displayName = "ok"\nDEBUG(displayName)\n}',
    },
    'main.mwg',
  )
  assert.deepEqual(p.issues, [])
  assert.deepEqual(debug(p, 'Web.Request'), ['DEBUG · ok'])
})

test('Complétion limitée aux attributs restants de la routine en cours', () => {
  const start = 'ROUTINE test ON ANY ['
  assert.deepEqual(analyze(start).attributeHints, ['enabled', 'displayName', 'prerun'])
  assert.deepEqual(analyze(start + 'enabled="true", dis').attributeHints, ['displayName', 'prerun'])
  assert.equal(analyze('VECTOR<MWG.UrlCategory> cats = [').attributeHints, undefined)
})

test('Diagnostic des attributs inconnus, dupliqués ou mal formés', () => {
  for (const tags of [
    '[inconnu="test"]',
    '[enabled="true", enabled="true"]',
    '[prerun="oui"]',
    '[displayName "nom"]',
    '[enabled="true"',
    '[displayName=]',
  ]) {
    assert.equal(analyze('ROUTINE test ON ANY ' + tags + ' { DEBUG("ok") }').valid, false, tags)
  }
})
