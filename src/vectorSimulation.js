// Opérations communes aux vecteurs typés et aux listes de motifs.
export const vectorOperations = {
  'VectorUtils.EqualsIgnoreOrder': (values, other) => {
    if (values.length !== other.length) return false
    const ordered = [...other].sort()
    return [...values].sort().every((value, i) => value === ordered[i])
  },
  GetRange: (values, start, end) => values.slice(start, end),
  Insert: (values, item, index) => [...values.slice(0, index), item, ...values.slice(index)],
  IsDisjoined: (values, other) => {
    const set = new Set(other)
    return !values.some(value => set.has(value))
  },
  IsSubSet: (values, other) => {
    const set = new Set(other)
    return values.every(value => set.has(value))
  },
  Remove: (values, target, end) => {
    if (Array.isArray(target)) {
      const set = new Set(target)
      return values.filter(value => !set.has(value))
    }
    return values.filter((_, i) => i < target || i > (end ?? target))
  },
  Reverse: values => [...values].reverse(),
}
