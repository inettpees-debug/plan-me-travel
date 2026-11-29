import { describe, expect, it } from 'vitest'
import { classifyDay, weatherPenalty, isOutdoor } from './weather'
import { crowdLevel, isNightCategory } from './crowds'

describe('classifyDay', () => {
  it('marks dry days as nice', () => {
    expect(classifyDay(10, 0)).toBe('nice')
  })
  it('marks 60% precipitation probability as rainy', () => {
    expect(classifyDay(60, 1)).toBe('rainy')
  })
  it('marks heavy drizzle as rainy even with lower probability', () => {
    expect(classifyDay(40, 3)).toBe('rainy')
  })
  it('treats 30% as cloudy', () => {
    expect(classifyDay(30, 0.2)).toBe('cloudy')
  })
})

describe('weatherPenalty', () => {
  it('heavily penalises parks in the rain', () => {
    expect(weatherPenalty('park', 'rainy')).toBeGreaterThanOrEqual(100)
  })
  it('keeps museums weather-neutral', () => {
    expect(weatherPenalty('museum', 'rainy')).toBe(0)
  })
  it('unknown weather is neutral for everything', () => {
    expect(weatherPenalty('park', 'unknown')).toBe(0)
  })
  it('outdoor categories are park, viewpoint, sightseeing', () => {
    expect(isOutdoor('park')).toBe(true)
    expect(isOutdoor('viewpoint')).toBe(true)
    expect(isOutdoor('sightseeing')).toBe(true)
    expect(isOutdoor('museum')).toBe(false)
  })
})

describe('crowdLevel', () => {
  it('museums peak on Sunday afternoon', () => {
    expect(crowdLevel('museum', 0, 14)).toBeGreaterThan(crowdLevel('museum', 0, 10))
  })
  it('museums are quiet on weekday mornings', () => {
    expect(crowdLevel('museum', 2, 10)).toBeLessThan(0.4)
  })
  it('landmarks are busy around midday', () => {
    expect(crowdLevel('sightseeing', 3, 12)).toBeGreaterThan(crowdLevel('sightseeing', 3, 19))
  })
  it('parks are quiet early morning', () => {
    expect(crowdLevel('park', 4, 8)).toBeLessThanOrEqual(0.15)
  })
  it('nightlife is only a night category', () => {
    expect(isNightCategory('nightlife')).toBe(true)
    expect(isNightCategory('museum')).toBe(false)
  })
})
