import { describe, expect, it } from 'vitest'
import { resolveDraft } from './NumberField'

describe('resolveDraft — number fields commit only when editing ends', () => {
  it('keeps the floor for values typed below it', () => {
    expect(resolveDraft('9', { min: 15, previous: 60 })).toBe(15)
  })
  it('accepts a full overwrite of an existing value', () => {
    expect(resolveDraft('90', { min: 15, previous: 60 })).toBe(90)
  })
  it('commits the empty value when the field is cleared', () => {
    expect(resolveDraft('', { min: 0, emptyValue: 0, previous: 45 })).toBe(0)
  })
  it('stays undefined when an optional field is cleared', () => {
    expect(resolveDraft('', { min: 0, previous: 30 })).toBeUndefined()
  })
  it('reverts to the previous value when the draft is not a number', () => {
    expect(resolveDraft('abc', { min: 0, previous: 42 })).toBe(42)
  })
  it('understands the German decimal comma', () => {
    expect(resolveDraft('3,50', { min: 0 })).toBe(3.5)
  })
  it('accepts decimals without rounding', () => {
    expect(resolveDraft('12.99', { min: 0 })).toBe(12.99)
  })
})
