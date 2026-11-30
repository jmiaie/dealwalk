/**
 * src/firebase/ai.ts
 *
 * Centralised model construction for Firebase AI Logic hybrid inference.
 * All GenerativeModel instances live here so inference modes are auditable
 * for judges and the README.
 *
 * Feature models (one per feature, one per inference mode):
 *   roomAnalysisModel — PREFER_ON_DEVICE (room photo + notes → structured punch list)
 *   redactionModel    — ONLY_ON_DEVICE   (PII scrub before cloud calls; never cloud)
 *   memoModel         — ONLY_IN_CLOUD    (rehab budget + offer memo, optional PDF)
 *
 * Schema is defined once in src/domain/schemas.ts. Task 2 spike calls
 * roomAnalysisModel and memoModel directly — no changes to those instances.
 */

import { getGenerativeModel, InferenceMode, type GenerativeModel } from 'firebase/ai'
import { ai } from './app'
import { roomConditionSchema } from '@/domain/schemas'

// ── Room photo + short notes → structured punch list (on-device preferred) ────
export const roomAnalysisModel: GenerativeModel = getGenerativeModel(ai, {
  mode: InferenceMode.PREFER_ON_DEVICE,
  inCloudParams: {
    model: 'gemini-3.5-flash-lite',
    generationConfig: {
      responseMimeType: 'application/json',
      responseSchema: roomConditionSchema,
    },
  },
  onDeviceParams: {
    promptOptions: {
      responseConstraint: roomConditionSchema,
    },
  },
})

// ── Optional PII redaction before a cloud call (on-device ONLY) ──────────────
// ONLY_ON_DEVICE throws when the local model is unavailable instead of falling
// back to the cloud, and no cloud model is configured here. Unredacted text can
// therefore never reach the cloud through this model.
export const redactionModel: GenerativeModel = getGenerativeModel(ai, {
  mode: InferenceMode.ONLY_ON_DEVICE,
})

// ── Rehab budget + offer memo, optional inspection PDF (cloud-only) ──────────
export const memoModel: GenerativeModel = getGenerativeModel(ai, {
  mode: InferenceMode.ONLY_IN_CLOUD,
  inCloudParams: { model: 'gemini-3.5-flash-lite' },
})
