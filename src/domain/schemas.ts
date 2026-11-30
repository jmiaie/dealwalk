/**
 * src/domain/schemas.ts
 *
 * Structured-output schema for on-device room analysis, plus the TypeScript
 * type that matches it and a strict parser into the domain RoomAnalysis.
 *
 * The schema is defined ONCE here. src/firebase/ai.ts imports it for both the
 * cloud responseSchema and the on-device responseConstraint, so the working
 * task 2 spike is unchanged in shape — punchItems was added as an OPTIONAL
 * property so the model may omit it and the spike keeps running.
 */

import { Schema } from 'firebase/ai'
import type {
  OverallCategory,
  PunchCategory,
  PunchItem,
  RoomAnalysis,
} from './types'

// ── Firebase AI Logic schema ─────────────────────────────────────────────────
// Works for both on-device (responseConstraint) and cloud (responseSchema).
export const roomConditionSchema = Schema.object({
  properties: {
    conditionScore: Schema.integer(),
    overallCategory: Schema.enumString({
      enum: ['cosmetic', 'structural', 'uncertain', 'mixed'],
    }),
    defects: Schema.array({ items: Schema.string() }),
    punchItems: Schema.array({
      items: Schema.object({
        properties: {
          title: Schema.string(),
          detail: Schema.string(),
          category: Schema.enumString({
            enum: ['cosmetic', 'structural', 'uncertain', 'other'],
          }),
        },
        optionalProperties: ['detail'],
      }),
    }),
    summary: Schema.string(),
  },
  optionalProperties: ['punchItems'],
})

// ── TypeScript shape of the raw JSON the schema produces ────────────────────
export interface RoomConditionOutput {
  conditionScore: number
  overallCategory: OverallCategory
  defects: string[]
  punchItems?: Array<{
    title: string
    detail?: string
    category: PunchCategory
  }>
  summary: string
}

// ── Parser: raw model text → domain RoomAnalysis ─────────────────────────────
// Strict by design: if anything required is missing or out of range, throw.
// Callers show an error state; we never invent punch items (Requirement 3.3/3.4).

const OVERALL: readonly OverallCategory[] = ['cosmetic', 'structural', 'uncertain', 'mixed']
const CATEGORY: readonly PunchCategory[] = ['cosmetic', 'structural', 'uncertain', 'other']

export class RoomAnalysisParseError extends Error {
  constructor(reason: string) {
    super(`Could not read that analysis: ${reason}`)
    this.name = 'RoomAnalysisParseError'
  }
}

export function parseRoomAnalysis(
  raw: string,
  inferenceSource: RoomAnalysis['inferenceSource'],
  modelId?: string,
): RoomAnalysis {
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    throw new RoomAnalysisParseError('the model did not return valid JSON')
  }

  if (typeof parsed !== 'object' || parsed === null) {
    throw new RoomAnalysisParseError('the model did not return an object')
  }

  const o = parsed as Partial<RoomConditionOutput>

  const score = o.conditionScore
  if (typeof score !== 'number' || !Number.isInteger(score) || score < 1 || score > 5) {
    throw new RoomAnalysisParseError('conditionScore must be an integer 1–5')
  }

  if (typeof o.overallCategory !== 'string' || !OVERALL.includes(o.overallCategory)) {
    throw new RoomAnalysisParseError('overallCategory is missing or invalid')
  }

  if (!Array.isArray(o.defects) || o.defects.some((d) => typeof d !== 'string')) {
    throw new RoomAnalysisParseError('defects must be a list of strings')
  }

  if (typeof o.summary !== 'string') {
    throw new RoomAnalysisParseError('summary is missing')
  }

  const punchItems: PunchItem[] = []
  if (o.punchItems !== undefined) {
    if (!Array.isArray(o.punchItems)) {
      throw new RoomAnalysisParseError('punchItems must be a list when present')
    }
    for (const item of o.punchItems) {
      if (typeof item?.title !== 'string' || item.title.length === 0) {
        throw new RoomAnalysisParseError('every punch item needs a title')
      }
      if (typeof item?.category !== 'string' || !CATEGORY.includes(item.category)) {
        throw new RoomAnalysisParseError(`punch item "${item.title}" has an invalid category`)
      }
      punchItems.push({
        title: item.title,
        detail: typeof item.detail === 'string' ? item.detail : undefined,
        category: item.category,
      })
    }
  }

  return {
    conditionScore: score as RoomAnalysis['conditionScore'],
    overallCategory: o.overallCategory,
    defects: o.defects,
    punchItems,
    summary: o.summary,
    inferenceSource,
    modelId,
  }
}
