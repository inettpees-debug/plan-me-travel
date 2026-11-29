// Day sequencing: nearest neighbour from a start index + 2-opt improvement.
// Pure function over a symmetric minutes matrix, so it is unit-testable.

export function nearestNeighbour(
  n: number,
  start: number,
  minutes: (i: number, j: number) => number,
): number[] {
  const order: number[] = [start]
  const remaining = new Set<number>()
  for (let i = 0; i < n; i++) if (i !== start) remaining.add(i)
  while (remaining.size > 0) {
    const last = order[order.length - 1]
    let best = -1
    let bestMin = Infinity
    for (const r of remaining) {
      const m = minutes(last, r)
      if (m < bestMin) {
        bestMin = m
        best = r
      }
    }
    order.push(best)
    remaining.delete(best)
  }
  return order
}

export function routeMinutes(
  order: number[],
  minutes: (i: number, j: number) => number,
): number {
  let total = 0
  for (let i = 1; i < order.length; i++) total += minutes(order[i - 1], order[i])
  return total
}

/**
 * 2-opt: reverse segments while that shortens the route. Small day sizes
 * (typically 2–8 stops) make this effectively free.
 */
export function twoOpt(
  order: number[],
  minutes: (i: number, j: number) => number,
): number[] {
  const best = [...order]
  let improved = true
  let guard = 0
  while (improved && guard++ < 50) {
    improved = false
    for (let i = 1; i < best.length - 1; i++) {
      for (let k = i + 1; k < best.length; k++) {
        const candidate = [
          ...best.slice(0, i),
          ...best.slice(i, k + 1).reverse(),
          ...best.slice(k + 1),
        ]
        if (routeMinutes(candidate, minutes) < routeMinutes(best, minutes) - 0.001) {
          best.splice(0, best.length, ...candidate)
          improved = true
        }
      }
    }
  }
  return best
}

/** Order the day's stops, keeping night stops at the very end. */
export function sequenceDay(
  stopIdxs: number[],
  nightIdxs: Set<number>,
  minutes: (i: number, j: number) => number,
  centerMinutes: (i: number) => number,
): number[] {
  const day = stopIdxs.filter((i) => !nightIdxs.has(i))
  const night = stopIdxs.filter((i) => nightIdxs.has(i))
  if (day.length === 0) return night
  if (day.length === 1) return [...day, ...night]
  // start at the stop closest to the trip centre
  let start = 0
  let bestC = Infinity
  day.forEach((idx, i) => {
    const c = centerMinutes(idx)
    if (c < bestC) {
      bestC = c
      start = i
    }
  })
  const ordered = twoOpt(nearestNeighbour(day.length, start, (i, j) => minutes(day[i], day[j])), (i, j) => minutes(day[i], day[j])).map((i) => day[i])
  return [...ordered, ...night]
}
