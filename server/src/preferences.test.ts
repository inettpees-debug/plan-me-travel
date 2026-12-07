import { describe, expect, it } from 'vitest'
import { computePreferences } from './preferences'

const trip = (pois: Array<{ category: string; priority: string }>, budgetEur?: number) => ({
  pois: pois.map((p, i) => ({ id: `p${i}`, ...p })),
  ...(budgetEur != null ? { budgetEur } : {}),
})

describe('computePreferences', () => {
  it('empty history → empty profile, no budget guess', () => {
    expect(computePreferences([])).toEqual({ categories: {}, typicalBudgetEur: null })
  })

  it('garbage rows are skipped, never crash', () => {
    expect(computePreferences([null, 42, 'x', { pois: 'nope' }])).toEqual({
      categories: {},
      typicalBudgetEur: null,
    })
  })

  it('weights categories by priority (must > nice > optional) and normalizes', () => {
    const prefs = computePreferences([
      trip([
        { category: 'museum', priority: 'must' }, // 3
        { category: 'park', priority: 'optional' }, // 1
      ]),
    ])
    expect(prefs.categories.museum).toBe(0.75)
    expect(prefs.categories.park).toBe(0.25)
  })

  it('sums across trips and rounds to 3 decimals', () => {
    const prefs = computePreferences([
      trip([{ category: 'food', priority: 'nice' }]), // 2
      trip([{ category: 'food', priority: 'must' }]), // 3
      trip([{ category: 'viewpoint', priority: 'optional' }]), // 1
    ])
    expect(prefs.categories.food).toBe(0.833)
    expect(prefs.categories.viewpoint).toBe(0.167)
  })

  it('ignores unknown categories and priorities', () => {
    const prefs = computePreferences([
      trip([
        { category: 'volcano', priority: 'must' },
        { category: 'museum', priority: 'urgent' },
        { category: 'museum', priority: 'nice' },
      ]),
    ])
    expect(prefs.categories).toEqual({ museum: 1 })
  })

  it('typical budget = median of positive budgets only, rounded', () => {
    const prefs = computePreferences([
      trip([], 100),
      trip([], 1000),
      trip([], 200),
      trip([], 0), // unlimited ≠ budget
      trip([]),
    ])
    expect(prefs.typicalBudgetEur).toBe(200)
  })

  it('even count averages the two middle budgets', () => {
    const prefs = computePreferences([trip([], 100), trip([], 300)])
    expect(prefs.typicalBudgetEur).toBe(200)
  })
})
