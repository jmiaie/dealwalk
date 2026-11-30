import { describe, expect, it } from 'vitest'
import { parseBudgetRange } from './budget'

describe('parseBudgetRange', () => {
  it('reads an en-dash range with thousands separators', () => {
    expect(parseBudgetRange('Estimated rehab range: $12,000–$18,000 (rough estimate, not a bid).'))
      .toEqual({ low: 12000, high: 18000 })
  })

  it('reads a hyphen range and a "to" range', () => {
    expect(parseBudgetRange('$5000-$9000')).toEqual({ low: 5000, high: 9000 })
    expect(parseBudgetRange('$5,000 to $9,000')).toEqual({ low: 5000, high: 9000 })
  })

  it('returns nothing when there is no range, so none is invented', () => {
    expect(parseBudgetRange('Budget depends on scope.')).toEqual({})
    expect(parseBudgetRange('About $9,000 total.')).toEqual({})
  })
})
