import type { PromptSettings } from "./types.ts";

export const DEFAULT_ROOM_ANALYSIS_PROMPT = `You are inspecting one room for a real-estate wholesaler.
Use only what is visible in the attached photo and what the note states.
If the photo and note do not support a defect, return an empty defects list, an empty punchItems list, overallCategory "uncertain", and a summary that says the evidence is insufficient.
Do not invent damage, moisture, code violations, permits, or contractor prices.
conditionScore is an integer from 1 (poor) to 5 (sound).
overallCategory is cosmetic, structural, uncertain, or mixed.
Each punch item category is cosmetic, structural, uncertain, or other.

Room: {{roomName}}
Note: {{note}}`;

export const DEFAULT_MEMO_PROMPT = `Write a one-page offer memo for a wholesaler from the walk notes below.
Include a rough rehab budget range in US dollars. Label every dollar figure as a rough range, not a bid and not a legal conclusion.
Do not invent defects that are not in the room summaries. Do not state permit status or exact contractor quotes.
Use plain English. Start the memo with a heading.

Property nickname: {{displayName}}
Address field: {{address}}
Property notes: {{propertyNotes}}
Inspection PDF attached: {{usedPdf}}

Walk:
{{rooms}}`;

export const DEFAULT_CLOUD_AFTER_ROOM_COUNT = 6;
export const DEFAULT_CLOUD_AFTER_NOTE_CHARS = 1200;

export const DEFAULT_PROMPT_SETTINGS: PromptSettings = {
  roomAnalysisPrompt: DEFAULT_ROOM_ANALYSIS_PROMPT,
  memoPrompt: DEFAULT_MEMO_PROMPT,
  cloudAfterRoomCount: DEFAULT_CLOUD_AFTER_ROOM_COUNT,
  cloudAfterNoteChars: DEFAULT_CLOUD_AFTER_NOTE_CHARS,
  usingDefaults: true,
};

export function fillTemplate(template: string, values: Record<string, string>): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_match, key: string) => values[key] ?? "");
}

export function positiveInt(value: number, fallback: number): number {
  if (!Number.isFinite(value) || value < 1) {
    return fallback;
  }
  return Math.floor(value);
}

export function shouldAnalyzeRoomInCloud(note: string | undefined, settings: PromptSettings): boolean {
  return (note ?? "").trim().length > settings.cloudAfterNoteChars;
}

export function shouldNudgeCloudMemo(analyzedRoomCount: number, settings: PromptSettings): boolean {
  return analyzedRoomCount >= settings.cloudAfterRoomCount;
}
