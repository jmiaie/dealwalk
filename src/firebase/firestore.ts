/**
 * src/firebase/firestore.ts
 *
 * Thin wrapper over Cloud Firestore.
 * Layout:
 *   users/{uid}/properties/{propertyId}
 *   users/{uid}/properties/{propertyId}/rooms/{roomId}
 *
 * PRIVACY: Property.address, notes, and room photo data are optional and
 * SENSITIVE. They are stored only when present, but NEVER logged, never
 * interpolated into error text, and never echoed to console anywhere in this
 * module.
 *
 * PHOTOS: photos are NOT written to Firestore (no base64 / data URLs).
 * They remain in-session only until Firebase Storage is wired up (task 11).
 * Room name and note persist; photoPath is stored only once a Storage URL
 * exists.
 */

import {
  getFirestore,
  collection,
  doc,
  addDoc,
  getDoc,
  getDocs,
  updateDoc,
  type Firestore,
} from 'firebase/firestore'
import { firebaseApp } from './app'
import type { Property, RehabMemo, Room, RoomAnalysis } from '@/domain/types'

export const db: Firestore = getFirestore(firebaseApp)

// ── Collection helpers ────────────────────────────────────────────────────────

function propertiesCol(uid: string) {
  return collection(db, 'users', uid, 'properties')
}

function propertyDoc(uid: string, propertyId: string) {
  return doc(db, 'users', uid, 'properties', propertyId)
}

function roomsCol(uid: string, propertyId: string) {
  return collection(db, 'users', uid, 'properties', propertyId, 'rooms')
}

function roomDoc(uid: string, propertyId: string, roomId: string) {
  return doc(db, 'users', uid, 'properties', propertyId, 'rooms', roomId)
}

// ── Property helpers ──────────────────────────────────────────────────────────

export interface PropertyInput {
  displayName: string
  address?: string
  notes?: string
}

/** Create a property under users/{uid}/properties. Throws on failure. */
export async function saveProperty(uid: string, input: PropertyInput): Promise<Property> {
  const now = Date.now()
  const docRef = await addDoc(propertiesCol(uid), {
    displayName: input.displayName,
    ...(input.address ? { address: input.address } : {}),
    ...(input.notes   ? { notes:   input.notes   } : {}),
    createdAt: now,
    updatedAt: now,
  })
  return {
    id: docRef.id,
    ownerUid: uid,
    displayName: input.displayName,
    ...(input.address ? { address: input.address } : {}),
    ...(input.notes   ? { notes:   input.notes   } : {}),
    createdAt: now,
    updatedAt: now,
  }
}

/** Load all properties for a user, newest first. Throws on failure. */
export async function listProperties(uid: string): Promise<Property[]> {
  const snap = await getDocs(propertiesCol(uid))
  const props: Property[] = []
  for (const d of snap.docs) {
    const data = d.data()
    if (typeof data.displayName !== 'string' || data.displayName.length === 0) continue
    props.push({
      id: d.id,
      ownerUid: uid,
      displayName: data.displayName,
      ...(typeof data.address === 'string' && data.address.length > 0
        ? { address: data.address } : {}),
      ...(typeof data.notes === 'string' && data.notes.length > 0
        ? { notes: data.notes } : {}),
      createdAt: typeof data.createdAt === 'number' ? data.createdAt : 0,
      updatedAt: typeof data.updatedAt === 'number' ? data.updatedAt : 0,
    })
  }
  return props.sort((a, b) => b.createdAt - a.createdAt)
}

/** Load a single property by id. Returns null if not found. Throws on failure. */
export async function getProperty(uid: string, propertyId: string): Promise<Property | null> {
  const snap = await getDoc(propertyDoc(uid, propertyId))
  if (!snap.exists()) return null
  const data = snap.data()
  if (typeof data.displayName !== 'string') return null
  return {
    id: snap.id,
    ownerUid: uid,
    displayName: data.displayName,
    ...(typeof data.address === 'string' && data.address.length > 0
      ? { address: data.address } : {}),
    ...(typeof data.notes === 'string' && data.notes.length > 0
      ? { notes: data.notes } : {}),
    ...(isRehabMemo(data.memo) ? { memo: data.memo as RehabMemo } : {}),
    createdAt: typeof data.createdAt === 'number' ? data.createdAt : 0,
    updatedAt: typeof data.updatedAt === 'number' ? data.updatedAt : 0,
  }
}

// Runtime guard for a persisted memo. Shape only — memo text is never logged.
function isRehabMemo(value: unknown): value is RehabMemo {
  if (typeof value !== 'object' || value === null) return false
  const m = value as Partial<RehabMemo>
  return (
    typeof m.memoMarkdown === 'string' &&
    typeof m.usedPdf === 'boolean' &&
    typeof m.redacted === 'boolean' &&
    (m.inferenceSource === 'on_device' || m.inferenceSource === 'in_cloud') &&
    typeof m.createdAt === 'number'
  )
}

/**
 * Persist the memo as a field on the existing property document.
 * No new collection. Firestore rejects undefined, so optional numbers are
 * included only when actually present. Throws on failure.
 */
export async function saveMemo(
  uid: string,
  propertyId: string,
  memo: RehabMemo,
): Promise<void> {
  const clean: Record<string, unknown> = {
    memoMarkdown:    memo.memoMarkdown,
    usedPdf:         memo.usedPdf,
    redacted:        memo.redacted,
    inferenceSource: memo.inferenceSource,
    createdAt:       memo.createdAt,
  }
  if (memo.budgetRangeLowUsd  !== undefined) clean.budgetRangeLowUsd  = memo.budgetRangeLowUsd
  if (memo.budgetRangeHighUsd !== undefined) clean.budgetRangeHighUsd = memo.budgetRangeHighUsd

  await updateDoc(propertyDoc(uid, propertyId), {
    memo: clean,
    updatedAt: Date.now(),
  })
}

// ── Room helpers ─────────────────────────────────────────────────────────────

export interface RoomInput {
  name: string
  note?: string
  // photoPath deliberately excluded: photos stay session-only until task 11.
}

/** Create a room under users/{uid}/properties/{propertyId}/rooms. Throws on failure. */
export async function saveRoom(uid: string, propertyId: string, input: RoomInput): Promise<Room> {
  const now = Date.now()
  const docRef = await addDoc(roomsCol(uid, propertyId), {
    name: input.name,
    ...(input.note ? { note: input.note } : {}),
    createdAt: now,
    updatedAt: now,
  })
  return {
    id: docRef.id,
    propertyId,
    name: input.name,
    ...(input.note ? { note: input.note } : {}),
  }
}

/** Load all rooms for a property, in creation order. Throws on failure. */
export async function listRooms(uid: string, propertyId: string): Promise<Room[]> {
  const snap = await getDocs(roomsCol(uid, propertyId))
  const rooms: Room[] = []
  for (const d of snap.docs) {
    const data = d.data()
    if (typeof data.name !== 'string' || data.name.length === 0) continue
    rooms.push({
      id: d.id,
      propertyId,
      name: data.name,
      ...(typeof data.note === 'string' && data.note.length > 0
        ? { note: data.note } : {}),
      ...(isRoomAnalysis(data.analysis) ? { analysis: data.analysis as RoomAnalysis } : {}),
    })
  }
  // Sort by createdAt ascending so rooms appear in walk order.
  const withTs = snap.docs.reduce<Record<string, number>>((acc, d) => {
    acc[d.id] = typeof d.data().createdAt === 'number' ? (d.data().createdAt as number) : 0
    return acc
  }, {})
  return rooms.sort((a, b) => (withTs[a.id] ?? 0) - (withTs[b.id] ?? 0))
}

// Runtime guard for a persisted analysis object. Checks only shape, not
// content — the analysis is model output and is never logged.
function isRoomAnalysis(value: unknown): value is RoomAnalysis {
  if (typeof value !== 'object' || value === null) return false
  const a = value as Partial<RoomAnalysis>
  return (
    typeof a.conditionScore === 'number' &&
    typeof a.overallCategory === 'string' &&
    Array.isArray(a.defects) &&
    Array.isArray(a.punchItems) &&
    typeof a.summary === 'string' &&
    (a.inferenceSource === 'on_device' || a.inferenceSource === 'in_cloud')
  )
}

/**
 * Persist a parsed RoomAnalysis (including lowercase inferenceSource) on the
 * room document. Photo data is never part of this write. Throws on failure.
 *
 * Firestore rejects undefined values, so we strip them from the analysis
 * object before writing: top-level optional fields (modelId) and nested
 * optional fields (punchItems[].detail) are omitted when undefined.
 */
export async function updateRoomAnalysis(
  uid: string,
  propertyId: string,
  roomId: string,
  analysis: RoomAnalysis,
): Promise<void> {
  // Build a plain object with no undefined values.
  const clean: Record<string, unknown> = {
    conditionScore:   analysis.conditionScore,
    overallCategory:  analysis.overallCategory,
    defects:          analysis.defects,
    summary:          analysis.summary,
    inferenceSource:  analysis.inferenceSource,
    punchItems: analysis.punchItems.map((item) => {
      const p: Record<string, unknown> = {
        title:    item.title,
        category: item.category,
      }
      if (item.detail !== undefined) p.detail = item.detail
      return p
    }),
  }
  if (analysis.modelId !== undefined) clean.modelId = analysis.modelId

  await updateDoc(roomDoc(uid, propertyId, roomId), {
    analysis: clean,
    updatedAt: Date.now(),
  })
}
