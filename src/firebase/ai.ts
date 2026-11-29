import {
  getAI,
  getGenerativeModel,
  GoogleAIBackend,
  InferenceMode,
  type AI,
  type GenerativeModel,
  type Part,
  type TypedSchema,
} from "firebase/ai";
import { normalizeInferenceSource } from "../domain/badge.ts";
import { errorMessage, isRetryableModelError } from "../domain/errors.ts";
import { parseRehabMemo, parseRoomAnalysis } from "../domain/parseAnalysis.ts";
import { fillTemplate } from "../domain/prompts.ts";
import {
  containsSensitiveFragment,
  redactAddressField,
  redactText,
} from "../domain/redaction.ts";
import {
  hybridCheckSchema,
  memoSchema,
  redactionSchema,
  roomAnalysisSchema,
} from "../domain/schemas.ts";
import type {
  InferenceSource,
  PromptSettings,
  RedactionPreview,
  RehabMemo,
  Room,
  RoomAnalysis,
} from "../domain/types.ts";
import { firebaseApp } from "./app.ts";

export const CLOUD_MODEL = "gemini-3.5-flash-lite";
const ON_DEVICE_MODEL_ID = "gemini-nano";

type ProgressListener = (fraction: number | null) => void;

const progressListeners = new Set<ProgressListener>();
const deviceInits = new Map<string, Promise<void>>();

export function subscribeDeviceProgress(listener: ProgressListener): () => void {
  progressListeners.add(listener);
  return () => {
    progressListeners.delete(listener);
  };
}

function emitProgress(fraction: number | null): void {
  for (const listener of progressListeners) {
    listener(fraction);
  }
}

function requireAi(): AI {
  if (!firebaseApp) {
    throw new Error("Add the Firebase web config in .env before running analysis.");
  }
  return getAI(firebaseApp, { backend: new GoogleAIBackend() });
}

function cloudGeneration(schema: TypedSchema) {
  return {
    model: CLOUD_MODEL,
    generationConfig: {
      responseMimeType: "application/json",
      responseSchema: schema,
      maxOutputTokens: 2048,
    },
  };
}

let roomOnDevice: GenerativeModel | null = null;
let roomInCloud: GenerativeModel | null = null;
let redactionModel: GenerativeModel | null = null;
let memoModel: GenerativeModel | null = null;
let checkOnDevice: GenerativeModel | null = null;
let checkInCloud: GenerativeModel | null = null;

function roomPreferOnDevice(): GenerativeModel {
  if (!roomOnDevice) {
    roomOnDevice = getGenerativeModel(requireAi(), {
      mode: InferenceMode.PREFER_ON_DEVICE,
      inCloudParams: cloudGeneration(roomAnalysisSchema),
      onDeviceParams: {
        promptOptions: { responseConstraint: roomAnalysisSchema },
        createOptions: {
          expectedInputs: [
            { type: "text", languages: ["en"] },
            { type: "image" },
          ],
          expectedOutputs: [{ type: "text", languages: ["en"] }],
        },
      },
    });
  }
  return roomOnDevice;
}

function roomOnlyCloud(): GenerativeModel {
  if (!roomInCloud) {
    roomInCloud = getGenerativeModel(requireAi(), {
      mode: InferenceMode.ONLY_IN_CLOUD,
      inCloudParams: cloudGeneration(roomAnalysisSchema),
    });
  }
  return roomInCloud;
}

function redactOnlyOnDevice(): GenerativeModel {
  if (!redactionModel) {
    redactionModel = getGenerativeModel(requireAi(), {
      mode: InferenceMode.ONLY_ON_DEVICE,
      onDeviceParams: {
        promptOptions: { responseConstraint: redactionSchema },
        createOptions: {
          expectedInputs: [{ type: "text", languages: ["en"] }],
          expectedOutputs: [{ type: "text", languages: ["en"] }],
        },
      },
    });
  }
  return redactionModel;
}

function memoOnlyCloud(): GenerativeModel {
  if (!memoModel) {
    memoModel = getGenerativeModel(requireAi(), {
      mode: InferenceMode.ONLY_IN_CLOUD,
      inCloudParams: cloudGeneration(memoSchema),
    });
  }
  return memoModel;
}

function checkPreferOnDevice(): GenerativeModel {
  if (!checkOnDevice) {
    checkOnDevice = getGenerativeModel(requireAi(), {
      mode: InferenceMode.PREFER_ON_DEVICE,
      inCloudParams: cloudGeneration(hybridCheckSchema),
      onDeviceParams: {
        promptOptions: { responseConstraint: hybridCheckSchema },
      },
    });
  }
  return checkOnDevice;
}

function checkOnlyCloud(): GenerativeModel {
  if (!checkInCloud) {
    checkInCloud = getGenerativeModel(requireAi(), {
      mode: InferenceMode.ONLY_IN_CLOUD,
      inCloudParams: {
        model: CLOUD_MODEL,
        generationConfig: { maxOutputTokens: 128 },
      },
    });
  }
  return checkInCloud;
}

export type DeviceModelKind = "room" | "redaction" | "check";

function modelForKind(kind: DeviceModelKind): GenerativeModel {
  if (kind === "room") {
    return roomPreferOnDevice();
  }
  if (kind === "redaction") {
    return redactOnlyOnDevice();
  }
  return checkPreferOnDevice();
}

/**
 * Call from a click handler, before any await, so Chrome still has a user gesture.
 * Resolves when the on-device model is ready. PREFER_ON_DEVICE still falls back
 * to the cloud if this download is unfinished.
 */
export function primeDeviceModel(kind: DeviceModelKind): Promise<void> {
  const existing = deviceInits.get(kind);
  if (existing) {
    return existing;
  }
  const pending = modelForKind(kind)
    .initializeDeviceModel((fraction) => {
      emitProgress(fraction);
    })
    .then(() => {
      emitProgress(1);
    })
    .catch((error: unknown) => {
      deviceInits.delete(kind);
      throw error;
    });
  deviceInits.set(kind, pending);
  return pending;
}

async function withRetry<T>(run: () => Promise<T>): Promise<T> {
  try {
    return await run();
  } catch (error) {
    if (!isRetryableModelError(error)) {
      throw error;
    }
    await new Promise((resolve) => {
      setTimeout(resolve, 1200);
    });
    return run();
  }
}

function modelIdFor(source: InferenceSource): string {
  return source === "ON_DEVICE" ? ON_DEVICE_MODEL_ID : CLOUD_MODEL;
}

async function generateText(model: GenerativeModel, parts: Array<string | Part>): Promise<{
  text: string;
  inferenceSource: InferenceSource;
}> {
  const result = await withRetry(() => model.generateContent(parts));
  const inferenceSource = normalizeInferenceSource(result.response.inferenceSource);
  if (!inferenceSource) {
    throw new Error("The model replied without an on-device or cloud source, so the result was discarded.");
  }
  let text = "";
  try {
    text = result.response.text();
  } catch (error) {
    throw new Error(errorMessage(error));
  }
  if (!text.trim()) {
    throw new Error("The model returned an empty response. Try again.");
  }
  return { text, inferenceSource };
}

export async function analyzeRoom(input: {
  roomName: string;
  note?: string;
  image?: { base64: string; mimeType: string };
  settings: PromptSettings;
  forceCloud: boolean;
}): Promise<RoomAnalysis> {
  if (!input.image && !input.note?.trim()) {
    throw new Error("Add a JPEG or PNG photo or a short note before analysis.");
  }
  const prompt = fillTemplate(input.settings.roomAnalysisPrompt, {
    roomName: input.roomName,
    note: input.note?.trim() || "(no note)",
  });
  const parts: Array<string | Part> = [prompt];
  if (input.image) {
    parts.push({
      type: "inlineData",
      inlineData: {
        mimeType: input.image.mimeType,
        data: input.image.base64,
      },
    });
  }
  const model = input.forceCloud ? roomOnlyCloud() : roomPreferOnDevice();
  const generated = await generateText(model, parts);
  const parsed = parseRoomAnalysis(
    generated.text,
    generated.inferenceSource,
    modelIdFor(generated.inferenceSource),
  );
  if (!parsed.ok) {
    throw new Error(parsed.message);
  }
  return parsed.analysis;
}

export interface HybridCheckResult {
  onDeviceText: string;
  onDeviceSource: InferenceSource;
  cloudText: string;
  cloudSource: InferenceSource;
}

export async function runHybridCheck(): Promise<HybridCheckResult> {
  const onDevice = await generateText(checkPreferOnDevice(), [
    'Return JSON with status "ready" and a note of at most 12 words saying the hybrid check finished. Do not include names, phone numbers, or addresses.',
  ]);
  const cloud = await generateText(checkOnlyCloud(), [
    "In one English sentence, confirm this DealWalk cloud check succeeded. Do not include personal data.",
  ]);
  let onDeviceText = onDevice.text.trim();
  try {
    const record = JSON.parse(onDevice.text) as { note?: string; status?: string };
    if (record.note?.trim()) {
      onDeviceText = record.note.trim();
    }
  } catch {
    onDeviceText = onDevice.text.trim();
  }
  return {
    onDeviceText,
    onDeviceSource: onDevice.inferenceSource,
    cloudText: cloud.text.trim(),
    cloudSource: cloud.inferenceSource,
  };
}

function roomLines(rooms: RedactionPreview["rooms"]): string {
  return rooms
    .map((room, index) => {
      const defects = room.defects.length ? room.defects.join("; ") : "none recorded";
      return `${index + 1}. ${room.name}\nNote: ${room.note || "(none)"}\nSummary: ${room.summary || "(none)"}\nDefects: ${defects}`;
    })
    .join("\n\n");
}

export function buildRedactionPreview(input: {
  displayName: string;
  address?: string;
  notes?: string;
  rooms: Room[];
}): RedactionPreview {
  const name = redactText(input.displayName);
  const notes = redactText(input.notes ?? "");
  const address = redactAddressField(input.address);
  const rooms = input.rooms
    .filter((room) => room.analysis)
    .map((room) => {
      const note = redactText(room.note ?? "");
      const summary = redactText(room.analysis?.summary ?? "");
      const defects = (room.analysis?.defects ?? []).map((defect) => redactText(defect));
      return {
        name: room.name,
        note: note.text,
        summary: summary.text,
        defects: defects.map((item) => item.text),
        redactedCount:
          note.redactedCount +
          summary.redactedCount +
          defects.reduce((sum, item) => sum + item.redactedCount, 0),
      };
    });
  const redactedCount =
    name.redactedCount +
    notes.redactedCount +
    address.count +
    rooms.reduce((sum, room) => sum + room.redactedCount, 0);
  return {
    displayName: name.text,
    address: address.text,
    propertyNotes: notes.text,
    rooms: rooms.map((room) => ({
      name: room.name,
      note: room.note,
      summary: room.summary,
      defects: room.defects,
    })),
    redactedCount,
    modelAssisted: false,
    modelUnavailable: false,
  };
}

export async function assistRedaction(
  preview: RedactionPreview,
  sensitiveSource: string,
): Promise<RedactionPreview> {
  const redactedPacket = JSON.stringify({
    displayName: preview.displayName,
    address: preview.address,
    propertyNotes: preview.propertyNotes,
    rooms: preview.rooms,
  });
  try {
    const generated = await generateText(redactOnlyOnDevice(), [
      "Rewrite the JSON text so any remaining person names, phone numbers, emails, and street addresses are replaced with [name removed], [phone removed], [email removed], or [address removed]. Keep room names like Kitchen. Return JSON with a text field containing the rewritten JSON string.\n\n" +
        redactedPacket,
    ]);
    const record = JSON.parse(generated.text) as { text?: string };
    if (!record.text?.trim()) {
      return { ...preview, modelUnavailable: true };
    }
    if (containsSensitiveFragment(sensitiveSource, record.text)) {
      return { ...preview, modelUnavailable: true };
    }
    const rewritten = JSON.parse(record.text) as RedactionPreview;
    if (!rewritten.displayName || !Array.isArray(rewritten.rooms)) {
      return { ...preview, modelUnavailable: true };
    }
    return {
      ...preview,
      displayName: rewritten.displayName,
      address: rewritten.address || preview.address,
      propertyNotes: rewritten.propertyNotes ?? preview.propertyNotes,
      rooms: rewritten.rooms,
      modelAssisted: true,
      inferenceSource: generated.inferenceSource,
      modelUnavailable: false,
    };
  } catch {
    return { ...preview, modelUnavailable: true, modelAssisted: false };
  }
}

export async function writeRehabMemo(input: {
  settings: PromptSettings;
  preview: RedactionPreview;
  redacted: boolean;
  pdf?: { base64: string; mimeType: string };
}): Promise<RehabMemo> {
  if (input.preview.rooms.length === 0) {
    throw new Error("Analyze at least one room before writing the offer memo.");
  }
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    throw new Error("The offer memo needs a network connection. Saved punch lists are still on this walk.");
  }
  const prompt = fillTemplate(input.settings.memoPrompt, {
    displayName: input.preview.displayName,
    address: input.preview.address || "(not provided)",
    propertyNotes: input.preview.propertyNotes || "(none)",
    usedPdf: input.pdf ? "yes" : "no",
    rooms: roomLines(input.preview.rooms),
  });
  const parts: Array<string | Part> = [prompt];
  if (input.pdf) {
    parts.push({
      type: "inlineData",
      inlineData: {
        mimeType: input.pdf.mimeType,
        data: input.pdf.base64,
      },
    });
  }
  const generated = await generateText(memoOnlyCloud(), parts);
  const parsed = parseRehabMemo(generated.text, generated.inferenceSource, {
    usedPdf: Boolean(input.pdf),
    redacted: input.redacted,
    createdAt: Date.now(),
  });
  if (!parsed.ok) {
    throw new Error(parsed.message);
  }
  return parsed.memo;
}

export function explainModelFailure(error: unknown): string {
  return errorMessage(error);
}
