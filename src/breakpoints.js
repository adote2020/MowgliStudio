import { ChangeSet, Text } from '@codemirror/state'

export function restoreBreakpoints(saved, files) {
  const points = new Map()
  for (const [file, numbers] of Object.entries(saved ?? {})) {
    if (!Object.hasOwn(files, file) || !Array.isArray(numbers)) continue
    const count = files[file].split('\n').length
    const lines = new Set(numbers.filter((n) => Number.isInteger(n) && n > 0 && n <= count))
    if (lines.size) points.set(file, lines)
  }
  return points
}

export function togglePoint(points, file, line) {
  const next = new Map(points)
  const lines = new Set(next.get(file))
  if (!lines.delete(line)) lines.add(line)
  if (lines.size) next.set(file, lines)
  else next.delete(file)
  return next
}

export function documentChange(before, source) {
  let from = 0,
    end = 0
  while (from < before.length && before[from] === source[from]) from++
  while (end < Math.min(before.length, source.length) - from && before.at(-end - 1) === source.at(-end - 1))
    end++
  return { from, to: before.length - end, insert: source.slice(from, source.length - end) }
}

// Suivre les lignes originales, y compris dans les documents modifiés par l’explorateur.
export function movePoints(points, files, nextFiles, update) {
  const next = new Map(points)
  for (const [file, lines] of points) {
    if (files[file] === nextFiles[file]) continue
    next.delete(file)
    if (!Object.hasOwn(nextFiles, file)) continue
    const before = update?.startState.doc ?? Text.of(files[file].split(/\r?\n/))
    const after = update?.state.doc ?? Text.of(nextFiles[file].split(/\r?\n/))
    const changes = update?.changes ?? ChangeSet.of(documentChange(before.toString(), after.toString()), before.length)
    const moved = new Set()
    for (const n of lines) {
      const line = before.line(n)
      let removed = false
      changes.iterChangedRanges((from, to, start, end) => {
        if (from <= line.from && to >= line.to && to > from &&
            (start === end || from < line.from || to > line.to)) removed = true
      })
      if (!removed) moved.add(after.lineAt(changes.mapPos(line.from, 1)).number)
    }
    if (moved.size) next.set(file, moved)
  }
  return next
}
