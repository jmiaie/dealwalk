import { describe, expect, it } from 'vitest'
import { parseRoomAnalysis, RoomAnalysisParseError } from './schemas'

const base = {
  conditionScore: 3,
  overallCategory: 'cosmetic',
  defects: ['peeling paint'],
  summary: 'Needs paint.',
}

const parse = (o: unknown) => parseRoomAnalysis(JSON.stringify(o), 'in_cloud')

describe('parseRoomAnalysis', () => {
  it('accepts a valid analysis and keeps the source', () => {
    const a = parseRoomAnalysis(
      JSON.stringify({
        ...base,
        punchItems: [{ title: 'Repaint walls', category: 'cosmetic' }],
      }),
      'on_device',
    )
    expect(a.conditionScore).toBe(3)
    expect(a.inferenceSource).toBe('on_device')
    expect(a.punchItems).toEqual([
      { title: 'Repaint walls', detail: undefined, category: 'cosmetic' },
    ])
  })

  it.each([1, 2, 3, 4, 5])('accepts integer score %i', (score) => {
    expect(parse({ ...base, conditionScore: score }).conditionScore).toBe(score)
  })

  it.each([2.5, 0, 6, -1, '3', null])('rejects score %s', (score) => {
    expect(() => parse({ ...base, conditionScore: score })).toThrow(RoomAnalysisParseError)
  })

  it('does not invent punch items when none are returned', () => {
    expect(parse(base).punchItems).toEqual([])
  })

  it('allows an uncertain result with empty defects and punch items', () => {
    const a = parse({ ...base, overallCategory: 'uncertain', defects: [], punchItems: [] })
    expect(a.overallCategory).toBe('uncertain')
    expect(a.defects).toEqual([])
    expect(a.punchItems).toEqual([])
  })

  it('rejects invalid JSON, a missing summary, and a bad category', () => {
    expect(() => parseRoomAnalysis('not json', 'in_cloud')).toThrow(RoomAnalysisParseError)
    expect(() => parse({ ...base, summary: undefined })).toThrow(RoomAnalysisParseError)
    expect(() => parse({ ...base, overallCategory: 'catastrophic' })).toThrow(RoomAnalysisParseError)
  })
})
