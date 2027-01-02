import { tr } from './i18n.js'
import { checkLength } from './textSimulation.js'

// Un texte facultatif permet de rejouer la même séquence de test.
// Le débogueur peut consulter le prochain tirage sans le consommer.
export function calculationAPI(seed, probing = () => false) {
  let state = 0
  if (seed) for (const ch of seed) state = (Math.imul(state, 31) + ch.codePointAt(0)) >>> 0
  function draw() {
    if (!seed) return Math.random()
    const next = (Math.imul(1664525, state) + 1013904223) >>> 0
    if (!probing()) state = next
    return next / 4294967296
  }
  return {
    'MWG.ModuloNumber': (a,b) => {
      if (b === 0) throw Error(tr('Division par zéro.'))
      return a % b
    },
    'MWG.RandomNumber': (min,max) => {
      const size = max - min + 1
      if (size <= 0 || ![min,max,size].every(Number.isSafeInteger))
        throw Error(tr('Bornes entières invalides pour MWG.RandomNumber.'))
      return min + Math.floor(draw() * size)
    },
  }
}
