export type InferenceSource = "ON_DEVICE" | "IN_CLOUD";

export type PunchCategory = "cosmetic" | "structural" | "uncertain" | "other";

export type OverallCategory = "cosmetic" | "structural" | "uncertain" | "mixed";

export interface PunchItem {
  title: string;
  detail?: string;
  category: PunchCategory;
}

export interface RoomAnalysis {
  conditionScore: 1 | 2 | 3 | 4 | 5;
  overallCategory: OverallCategory;
  defects: string[];
  punchItems: PunchItem[];
  summary: string;
  inferenceSource: InferenceSource;
  modelId?: string;
}

export interface Room {
  id: string;
  propertyId: string;
  name: string;
  note?: string;
  photoPath?: string;
  createdAt?: number;
  analysis?: RoomAnalysis;
}

export interface RehabMemo {
  budgetRangeLowUsd?: number;
  budgetRangeHighUsd?: number;
  memoMarkdown: string;
  usedPdf: boolean;
  redacted: boolean;
  inferenceSource: InferenceSource;
  createdAt: number;
}

export interface Property {
  id: string;
  ownerUid: string;
  displayName: string;
  address?: string;
  notes?: string;
  createdAt: number;
  updatedAt: number;
  memo?: RehabMemo;
}

export interface PropertyDraft {
  displayName: string;
  address?: string;
  notes?: string;
}

export interface RoomDraft {
  id?: string;
  name: string;
  note?: string;
  photoPath?: string;
  clearAnalysis?: boolean;
}

export interface PromptSettings {
  roomAnalysisPrompt: string;
  memoPrompt: string;
  cloudAfterRoomCount: number;
  cloudAfterNoteChars: number;
  usingDefaults: boolean;
}

export interface RedactionPreview {
  displayName: string;
  address: string;
  propertyNotes: string;
  rooms: Array<{
    name: string;
    note: string;
    summary: string;
    defects: string[];
  }>;
  redactedCount: number;
  modelAssisted: boolean;
  inferenceSource?: InferenceSource;
  modelUnavailable: boolean;
}
