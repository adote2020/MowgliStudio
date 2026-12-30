import { ChangeSet, Text } from '@codemirror/state'

export function restoreBreakpoints(saved, files) {
  const points = new Map()
  for (const [file, numbers] of Object.entries(saved ?? {})) {
    if (!Object.hasOwn(files, file) || !Array.isArray(numbers)) continue
    const count = files[file].split('\n').length
    const lines = new Map()
    for (const point of numbers) {
      const line = point?.line ?? point
      if (!Number.isInteger(line) || line < 1 || line > count) continue
      if (typeof point === 'number') lines.set(line, '')
      else if (typeof point.condition === 'string' && point.condition.trim()) lines.set(line, point.condition)
    }
    if (lines.size) points.set(file, compact(lines))
  }
  return points
}

// Les anciens points simples restent des Set. Les points conditionnels portent leur expression.
function compact(lines) {
  return [...lines.values()].some(Boolean) ? lines : new Set(lines.keys())
}

export function serializeBreakpoints(points) {
  return Object.fromEntries([...points].map(([file, lines]) => [
    file, [...lines.keys()].map(line => {
      const condition = lines.get?.(line)
      return condition ? { line, condition } : line
    }),
  ]))
}

export function togglePoint(points, file, line, condition) {
  const next = new Map(points)
  const prev = next.get(file)
  const lines = prev instanceof Map ? new Map(prev) : new Map([...(prev ?? [])].map(n => [n, '']))
  if (condition !== undefined) lines.set(line, condition.trim())
  else if (!lines.delete(line)) lines.set(line, '')
  if (lines.size) next.set(file, compact(lines))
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
    const moved = new Map()
    for (const n of lines.keys()) {
      const line = before.line(n)
      let removed = false
      changes.iterChangedRanges((from, to, start, end) => {
        if (from <= line.from && to >= line.to && to > from &&
            (start === end || from < line.from || to > line.to)) removed = true
      })
      if (!removed) {
        const target = after.lineAt(changes.mapPos(line.from, 1)).number
        moved.set(target, lines.get?.(n) || moved.get(target) || '')
      }
    }
    if (moved.size) next.set(file, compact(moved))
  }
  return next
}
