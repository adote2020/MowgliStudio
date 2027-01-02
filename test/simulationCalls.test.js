import test from 'node:test'
import assert from 'node:assert/strict'
import { index } from '../src/catalog.js'
import { simulationStatus } from '../src/runtime.js'
import { executionDefaults } from '../src/executionSettings.js'
import { cloudDefaults, urlRisks, sources, bodyRatings } from '../src/cloudSimulation.js'
import { engineFields } from '../src/engineSettings.js'
import { networkFunctions } from '../src/networkSimulation.js'
import { simulationCalls, executionCalls, cloudCalls, engineCalls, callHints } from '../src/simulationCalls.js'

test('Les champs du simulateur renvoient à des appels du catalogue simulés', () => {
  const calls = [simulationCalls, executionCalls, cloudCalls, ...Object.values(engineCalls)]
    .flatMap(group => Object.values(group))
    .flatMap(item => typeof item === 'string' ? [item] : Object.values(item))
  for (const names of [...calls, ...networkFunctions]) {
    const hints = callHints(names)
    names.split(' ').forEach((name, i) => {
      const overloads = index.get(name)
      assert.ok(overloads.some(s => simulationStatus(s) !== 'unavailable'), name)
      assert.equal(hints[i].title, overloads.map(s => s.label).join('\n'))
    })
  }
})

test('Couverture des réglages par moteur, contexte et choix de réputation', () => {
  for (const [engine,fields] of Object.entries(engineFields))
    for (const [key] of fields) assert.ok(engineCalls[engine][key], engine + '.' + key)
  for (const key of Object.keys(executionDefaults)) assert.ok(executionCalls[key], key)
  for (const key of Object.keys(cloudDefaults)) assert.ok(cloudCalls[key], key)
  for (const [key, values] of Object.entries({urlRisk:urlRisks,source:sources,body:bodyRatings}))
    for (const value of values) assert.ok(cloudCalls[key][value], value)
})

test('Le libellé conserve la casse et signale les arguments nécessaires', () => {
  assert.deepEqual(callHints(simulationCalls.user).map(h => h.text), ['MWG.Username()', 'MWG.SetUserName(…)'])
  assert.deepEqual(callHints(simulationCalls.groups).map(h => h.text), ['MWG.UserGroups()', 'MWG.SetUserGroups(…)'])
  assert.equal(callHints(simulationCalls.clientHostname)[0].text, 'MWG.HostName()')
  assert.equal(callHints(simulationCalls.urlCategories)[0].text, 'MWG.UrlCategories()')
  assert.equal(callHints(simulationCalls.status)[0].text, 'MWG.StatusCode(…)')
})
