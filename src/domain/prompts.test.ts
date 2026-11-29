import { describe, expect, it } from "vitest";
import { DEFAULT_PROMPT_SETTINGS, fillTemplate, shouldAnalyzeRoomInCloud, shouldNudgeCloudMemo } from "./prompts.ts";

describe("prompts", () => {
  it("fills known placeholders and leaves unknown ones empty", () => {
    expect(fillTemplate("Room {{roomName}} / {{missing}}", { roomName: "Kitchen" })).toBe("Room Kitchen / ");
  });

  it("sends a long note to the cloud and nudges a memo after enough rooms", () => {
    expect(shouldAnalyzeRoomInCloud("a".repeat(DEFAULT_PROMPT_SETTINGS.cloudAfterNoteChars + 1), DEFAULT_PROMPT_SETTINGS)).toBe(true);
    expect(shouldAnalyzeRoomInCloud("short note", DEFAULT_PROMPT_SETTINGS)).toBe(false);
    expect(shouldNudgeCloudMemo(DEFAULT_PROMPT_SETTINGS.cloudAfterRoomCount, DEFAULT_PROMPT_SETTINGS)).toBe(true);
    expect(shouldNudgeCloudMemo(1, DEFAULT_PROMPT_SETTINGS)).toBe(false);
  });
});
