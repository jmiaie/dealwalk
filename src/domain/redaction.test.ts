import { describe, expect, it } from 'vitest'
import { containsPII, looksLikeStreetAddress, maskPII } from './redaction'

describe('maskPII', () => {
  it('masks a street name with a suffix and no house number', () => {
    const out = maskPII('Note: Walnut St needs a new curb')
    expect(out).toContain('[ADDRESS]')
    expect(out).not.toContain('Walnut')
  })

  it('masks a house number plus street name without a suffix', () => {
    const out = maskPII('Note: 1122 Oak has a leak')
    expect(out).toContain('[ADDRESS]')
    expect(out).not.toContain('1122')
  })

  it('masks a phone number and an email', () => {
    const out = maskPII('Call 555-123-4567 or jane@example.com')
    expect(out).toContain('[PHONE]')
    expect(out).toContain('[EMAIL]')
    expect(out).not.toContain('555-123-4567')
    expect(out).not.toContain('jane@example.com')
  })

  it('leaves ordinary words and numbers alone', () => {
    const text = 'The street is quiet. Replace 12 windows, 2 coats of paint. $1200 Total, 2024 Inspection.'
    expect(maskPII(text)).toBe(text)
  })
})

describe('looksLikeStreetAddress', () => {
  it.each(['Walnut St', 'Maple Court', '1122 Oak', '1122 Oak St walk'])('treats "%s" as street-like', (s) => {
    expect(looksLikeStreetAddress(s)).toBe(true)
  })

  it.each(['Oak Flip', 'Smith Duplex'])('keeps "%s" as an ordinary name', (s) => {
    expect(looksLikeStreetAddress(s)).toBe(false)
  })
})

describe('containsPII', () => {
  it('gives the same answer on repeated calls', () => {
    const results = [1, 2, 3, 4].map(() => containsPII('Walnut St'))
    expect(results).toEqual([true, true, true, true])
  })
})
