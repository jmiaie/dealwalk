/**
 * src/domain/types.ts
 *
 * Core domain models for DealWalk, following .kiro/specs/dealwalk/design.md
 * "Data models", with one correction: design.md declares
 * InferenceSource = "ON_DEVICE" | "IN_CLOUD", but Firebase AI JS 13.4
 * actually returns lowercase 'on_device' | 'in_cloud' from
 * response.inferenceSource. The runtime truth wins here.
 */

/**
 * Where a model result ran. Values match the Firebase AI JS SDK runtime:
 * InferenceSource.ON_DEVICE = "on_device", InferenceSource.IN_CLOUD = "in_cloud".
 * Displayed as "On device" / "Cloud" by InferenceBadge.
 */
export type InferenceSource = 'on_device' | 'in_cloud'

export interface Property {
  id: string
  ownerUid: string
  displayName: string
  /** Optional and SENSITIVE: never log it; never require it to start a walk. */
  address?: string
  /** Optional free-form notes. Kept out of any logging. */
  notes?: string
  /** Most recent rehab memo, persisted on the property document. */
  memo?: RehabMemo
  createdAt: number
  updatedAt: number
}

export type PunchCategory = 'cosmetic' | 'structural' | 'uncertain' | 'other'

export interface PunchItem {
  title: string
  detail?: string
  category: PunchCategory
}

export type OverallCategory = 'cosmetic' | 'structural' | 'uncertain' | 'mixed'

export interface RoomAnalysis {
  conditionScore: 1 | 2 | 3 | 4 | 5
  overallCategory: OverallCategory
  defects: string[]
  punchItems: PunchItem[]
  summary: string
  inferenceSource: InferenceSource
  modelId?: string
}

export interface Room {
  id: string
  propertyId: string
  name: string
  note?: string
  /** Firebase Storage path or data URL for demo-scale photos. */
  photoPath?: string
  analysis?: RoomAnalysis
}

export interface RehabMemo {
  /** Rough range — always label as an estimate, never a bid. */
  budgetRangeLowUsd?: number
  budgetRangeHighUsd?: number
  memoMarkdown: string
  usedPdf: boolean
  redacted: boolean
  inferenceSource: InferenceSource
  createdAt: number
}
