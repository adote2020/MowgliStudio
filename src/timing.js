import { tr } from './i18n.js'

// Horloge monotone commune aux routines et aux chronomètres MOWGLI.
// Seul le temps passé dans l’interpréteur est compté, même en pas à pas.
export function activeClock(read = () => performance.now()) {
  let total = 0, start
  const now = () => total + (start === undefined ? 0 : Math.max(0, read() - start))
  return {
    now,
    resume() { start = read() },
    pause() { total = now(); start = undefined },
  }
}

export function stopwatchAPI(now) {
  const timers = new Map()
  const elapsed = timer => timer.total + (timer.start === undefined ? 0 : now() - timer.start)
  function readNanoseconds(name) {
    const timer = timers.get(name)
    if (!timer) throw Error(tr('Chronomètre inconnu') + ' · ' + name)
    // Arrondir à la nanoseconde avant troncature (0,3 − 0,2 ms doit donner 100 µs).
    return Math.round(elapsed(timer) * 1e6)
  }
  return {
    'StopWatch.Start': name => {
      const timer = timers.get(name)
      if (timer?.start === undefined) timers.set(name, { total:timer?.total ?? 0, start:now() })
    },
    'StopWatch.Stop': name => {
      const total = readNanoseconds(name) / 1e6
      timers.set(name, { total })
    },
    'StopWatch.Reset': name => { timers.set(name, { total:0 }) },
    'StopWatch.GetMS': name => Math.floor(readNanoseconds(name) / 1e6),
    'StopWatch.GetUS': name => Math.floor(readNanoseconds(name) / 1000),
  }
}
