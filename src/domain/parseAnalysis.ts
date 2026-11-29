import type {
  InferenceSource,
  OverallCategory,
  PunchCategory,
  PunchItem,
  RehabMemo,
  RoomAnalysis,
} from "./types.ts";

const OVERALL = new Set<OverallCategory>(["cosmetic", "structural", "uncertain", "mixed"]);
const PUNCH = new Set<PunchCategory>(["cosmetic", "structural", "uncertain", "other"]);

export interface ParseFailure {
  ok: false;
  message: string;
}

export interface ParsedAnalysis {
  ok: true;
  analysis: RoomAnalysis;
}

export function extractJsonObject(raw: string): unknown {
  const trimmed = raw.trim();
  const fenced = /^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(trimmed);
  const body = fenced?.[1] ?? trimmed;
  return JSON.parse(body);
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }
  return value as Record<string, unknown>;
}

function stringList(value: unknown): string[] | null {
  if (!Array.isArray(value)) {
    return null;
  }
  const items: string[] = [];
  for (const entry of value) {
    if (typeof entry !== "string") {
      return null;
    }
    const text = entry.trim();
    if (text) {
      items.push(text);
    }
  }
  return items;
}

function punchItems(value: unknown): PunchItem[] | null {
  if (!Array.isArray(value)) {
    return null;
  }
  const items: PunchItem[] = [];
  for (const entry of value) {
    const record = asRecord(entry);
    if (!record || typeof record.title !== "string" || !record.title.trim()) {
      return null;
    }
    if (typeof record.category !== "string" || !PUNCH.has(record.category as PunchCategory)) {
      return null;
    }
    const item: PunchItem = {
      title: record.title.trim(),
      category: record.category as PunchCategory,
    };
    if (record.detail !== undefined) {
      if (typeof record.detail !== "string") {
        return null;
      }
      const detail = record.detail.trim();
      if (detail) {
        item.detail = detail;
      }
    }
    items.push(item);
  }
  return items;
}

export function parseRoomAnalysis(
  raw: string,
  inferenceSource: InferenceSource,
  modelId?: string,
): ParsedAnalysis | ParseFailure {
  let parsed: unknown;
  try {
    parsed = extractJsonObject(raw);
  } catch {
    return {
      ok: false,
      message: "Couldn't read that analysis. The model did not return valid JSON. Try again.",
    };
  }

  const record = asRecord(parsed);
  if (!record) {
    return {
      ok: false,
      message: "Couldn't read that analysis. The model did not return a JSON object. Try again.",
    };
  }

  const score = record.conditionScore;
  const conditionScore =
    typeof score === "number" && Number.isInteger(score) && score >= 1 && score <= 5
      ? (score as 1 | 2 | 3 | 4 | 5)
      : null;
  if (!conditionScore) {
    return {
      ok: false,
      message: "Couldn't read that analysis. The condition score must be a whole number from 1 to 5.",
    };
  }

  if (typeof record.overallCategory !== "string" || !OVERALL.has(record.overallCategory as OverallCategory)) {
    return {
      ok: false,
      message: "Couldn't read that analysis. The category was missing. Try again.",
    };
  }

  const defects = stringList(record.defects);
  const items = punchItems(record.punchItems);
  if (!defects || !items || typeof record.summary !== "string" || !record.summary.trim()) {
    return {
      ok: false,
      message: "Couldn't read that analysis. Required fields were missing. Nothing was added to the punch list.",
    };
  }

  const analysis: RoomAnalysis = {
    conditionScore,
    overallCategory: record.overallCategory as OverallCategory,
    defects,
    punchItems: items,
    summary: record.summary.trim(),
    inferenceSource,
  };
  if (modelId) {
    analysis.modelId = modelId;
  }
  return { ok: true, analysis };
}

export function parseRehabMemo(
  raw: string,
  inferenceSource: InferenceSource,
  meta: { usedPdf: boolean; redacted: boolean; createdAt: number },
): { ok: true; memo: RehabMemo } | ParseFailure {
  let parsed: unknown;
  try {
    parsed = extractJsonObject(raw);
  } catch {
    return {
      ok: false,
      message: "Couldn't read that memo. The cloud model did not return valid JSON. Your previous memo was left unchanged.",
    };
  }
  const record = asRecord(parsed);
  if (!record || typeof record.memoMarkdown !== "string" || !record.memoMarkdown.trim()) {
    return {
      ok: false,
      message: "Couldn't read that memo. The write-up was empty. Your previous memo was left unchanged.",
    };
  }

  const memo: RehabMemo = {
    memoMarkdown: record.memoMarkdown.trim(),
    usedPdf: meta.usedPdf,
    redacted: meta.redacted,
    inferenceSource,
    createdAt: meta.createdAt,
  };

  const low = record.budgetRangeLowUsd;
  const high = record.budgetRangeHighUsd;
  const lowOk = typeof low === "number" && Number.isFinite(low) && low >= 0;
  const highOk = typeof high === "number" && Number.isFinite(high) && high >= 0;
  if (lowOk && highOk && low <= high) {
    memo.budgetRangeLowUsd = Math.round(low);
    memo.budgetRangeHighUsd = Math.round(high);
  }

  return { ok: true, memo };
}
