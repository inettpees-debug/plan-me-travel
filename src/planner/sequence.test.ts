import { describe, expect, it } from 'vitest'
import { nearestNeighbour, routeMinutes, twoOpt } from './sequence'

describe('nearestNeighbour', () => {
  it('visits all stops and starts at the given index', () => {
    const d = [
      [0, 10, 20],
      [10, 0, 15],
      [20, 15, 0],
    ]
    const order = nearestNeighbour(3, 0, (i, j) => d[i][j])
    expect(order[0]).toBe(0)
    expect(order).toHaveLength(3)
    expect(new Set(order)).toEqual(new Set([0, 1, 2]))
  })

  it('follows the closest chain', () => {
    const d = [
      [0, 10, 20],
      [10, 0, 15],
      [20, 15, 0],
    ]
    const order = nearestNeighbour(3, 0, (i, j) => d[i][j])
    expect(order).toEqual([0, 1, 2])
  })
})

describe('twoOpt', () => {
  it('fixes a crossing route on a line', () => {
    const pts = [
      [0, 0],
      [0, 10],
      [0, 20],
      [0, 30],
    ]
    const dist = (i: number, j: number) => Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1])
    const bad = [0, 2, 1, 3]
    const fixed = twoOpt(bad, dist)
    expect(routeMinutes(fixed, dist)).toBe(30)
  })

  it('never worsens the route', () => {
    const d = [
      [0, 5, 14, 12],
      [5, 0, 7, 9],
      [14, 7, 0, 4],
      [12, 9, 4, 0],
    ]
    const order = [0, 2, 1, 3]
    const improved = twoOpt(order, (i, j) => d[i][j])
    expect(routeMinutes(improved, (i, j) => d[i][j])).toBeLessThanOrEqual(
      routeMinutes(order, (i, j) => d[i][j]),
    )
  })
})
