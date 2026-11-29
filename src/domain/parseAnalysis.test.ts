import { describe, expect, it } from "vitest";
import { parseRehabMemo, parseRoomAnalysis } from "./parseAnalysis.ts";

const valid = {
  conditionScore: 2,
  overallCategory: "mixed",
  defects: ["Water stain under the sink"],
  punchItems: [{ title: "Replace stained cabinet", detail: "Under the sink", category: "cosmetic" }],
  summary: "The note supports a water stain. Nothing structural is confirmed.",
  extraField: "ignored",
};

describe("parseRoomAnalysis", () => {
  it("accepts a valid payload and ignores extra fields", () => {
    const parsed = parseRoomAnalysis(JSON.stringify(valid), "ON_DEVICE", "gemini-nano");
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.analysis.conditionScore).toBe(2);
      expect(parsed.analysis.defects).toEqual(["Water stain under the sink"]);
      expect(parsed.analysis.inferenceSource).toBe("ON_DEVICE");
      expect(parsed.analysis.modelId).toBe("gemini-nano");
      expect("extraField" in parsed.analysis).toBe(false);
    }
  });

  it("accepts an empty defect list", () => {
    const parsed = parseRoomAnalysis(
      JSON.stringify({ ...valid, defects: [], punchItems: [], overallCategory: "uncertain" }),
      "IN_CLOUD",
    );
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.analysis.defects).toEqual([]);
      expect(parsed.analysis.punchItems).toEqual([]);
    }
  });

  it("rejects invalid JSON without inventing punch items", () => {
    const parsed = parseRoomAnalysis("not json", "ON_DEVICE");
    expect(parsed.ok).toBe(false);
    if (!parsed.ok) {
      expect(parsed.message).toMatch(/Couldn't read that analysis/);
    }
  });

  it("rejects a missing category", () => {
    const rest: Record<string, unknown> = { ...valid };
    delete rest.overallCategory;
    const parsed = parseRoomAnalysis(JSON.stringify(rest), "IN_CLOUD");
    expect(parsed.ok).toBe(false);
  });

  it("rejects a score outside 1 to 5", () => {
    const parsed = parseRoomAnalysis(JSON.stringify({ ...valid, conditionScore: 3.5 }), "ON_DEVICE");
    expect(parsed.ok).toBe(false);
  });

  it("strips markdown fences", () => {
    const parsed = parseRoomAnalysis("```json\n" + JSON.stringify(valid) + "\n```", "ON_DEVICE");
    expect(parsed.ok).toBe(true);
  });
});

describe("parseRehabMemo", () => {
  it("keeps a rough range when the numbers make sense", () => {
    const parsed = parseRehabMemo(
      JSON.stringify({
        budgetRangeLowUsd: 8000,
        budgetRangeHighUsd: 14000,
        memoMarkdown: "# Offer\nRough range only.",
      }),
      "IN_CLOUD",
      { usedPdf: true, redacted: true, createdAt: 10 },
    );
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.memo.budgetRangeLowUsd).toBe(8000);
      expect(parsed.memo.budgetRangeHighUsd).toBe(14000);
      expect(parsed.memo.inferenceSource).toBe("IN_CLOUD");
      expect(parsed.memo.usedPdf).toBe(true);
    }
  });

  it("drops an inverted range instead of inventing numbers", () => {
    const parsed = parseRehabMemo(
      JSON.stringify({
        budgetRangeLowUsd: 20,
        budgetRangeHighUsd: 10,
        memoMarkdown: "Memo text",
      }),
      "IN_CLOUD",
      { usedPdf: false, redacted: false, createdAt: 11 },
    );
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.memo.budgetRangeLowUsd).toBeUndefined();
      expect(parsed.memo.memoMarkdown).toBe("Memo text");
    }
  });
});
