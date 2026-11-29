import {
  collection,
  deleteField,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  serverTimestamp,
  setDoc,
  writeBatch,
  type Firestore,
} from "firebase/firestore";
import type { WalkRepository } from "../data/repository.ts";
import type { Property, RehabMemo, Room, RoomAnalysis } from "../domain/types.ts";
import { firebaseApp } from "./app.ts";

let firestore: Firestore | null = null;

function database(): Firestore {
  if (!firebaseApp) {
    throw new Error("Firebase is not configured.");
  }
  if (!firestore) {
    try {
      firestore = initializeFirestore(firebaseApp, {
        localCache: persistentLocalCache({
          tabManager: persistentMultipleTabManager(),
        }),
      });
    } catch {
      firestore = getFirestore(firebaseApp);
    }
  }
  return firestore;
}

function propertyCollection(uid: string) {
  return collection(database(), "users", uid, "properties");
}

function propertyDoc(uid: string, propertyId: string) {
  return doc(database(), "users", uid, "properties", propertyId);
}

function roomCollection(uid: string, propertyId: string) {
  return collection(database(), "users", uid, "properties", propertyId, "rooms");
}

function roomDoc(uid: string, propertyId: string, roomId: string) {
  return doc(database(), "users", uid, "properties", propertyId, "rooms", roomId);
}

function asProperty(id: string, data: Record<string, unknown>): Property | null {
  if (typeof data.displayName !== "string" || typeof data.ownerUid !== "string") {
    return null;
  }
  const property: Property = {
    id,
    ownerUid: data.ownerUid,
    displayName: data.displayName,
    createdAt: typeof data.createdAt === "number" ? data.createdAt : Date.now(),
    updatedAt: typeof data.updatedAt === "number" ? data.updatedAt : Date.now(),
  };
  if (typeof data.address === "string" && data.address) {
    property.address = data.address;
  }
  if (typeof data.notes === "string" && data.notes) {
    property.notes = data.notes;
  }
  if (data.memo && typeof data.memo === "object") {
    property.memo = data.memo as RehabMemo;
  }
  return property;
}

function asRoom(id: string, propertyId: string, data: Record<string, unknown>): Room | null {
  if (typeof data.name !== "string") {
    return null;
  }
  const room: Room = { id, propertyId, name: data.name };
  if (typeof data.note === "string" && data.note) {
    room.note = data.note;
  }
  if (typeof data.photoPath === "string" && data.photoPath) {
    room.photoPath = data.photoPath;
  }
  if (typeof data.createdAt === "number") {
    room.createdAt = data.createdAt;
  }
  if (data.analysis && typeof data.analysis === "object") {
    room.analysis = data.analysis as RoomAnalysis;
  }
  return room;
}

function byCreated(a: Room, b: Room): number {
  return (a.createdAt ?? 0) - (b.createdAt ?? 0) || a.name.localeCompare(b.name);
}

export function createFirestoreRepository(uid: string): WalkRepository {
  return {
    async listProperties() {
      const snap = await getDocs(propertyCollection(uid));
      const properties = snap.docs
        .map((item) => asProperty(item.id, item.data() as Record<string, unknown>))
        .filter((item): item is Property => item !== null);
      properties.sort((a, b) => b.updatedAt - a.updatedAt);
      return properties;
    },

    async createProperty(ownerUid, draft) {
      const id = crypto.randomUUID();
      const now = Date.now();
      const property: Property = {
        id,
        ownerUid,
        displayName: draft.displayName.trim(),
        createdAt: now,
        updatedAt: now,
      };
      if (draft.address?.trim()) {
        property.address = draft.address.trim();
      }
      if (draft.notes?.trim()) {
        property.notes = draft.notes.trim();
      }
      await setDoc(propertyDoc(uid, id), {
        ...property,
        touchedAt: serverTimestamp(),
      });
      return property;
    },

    async deleteProperty(propertyId) {
      const rooms = await getDocs(roomCollection(uid, propertyId));
      const batch = writeBatch(database());
      rooms.docs.forEach((item) => batch.delete(item.ref));
      batch.delete(propertyDoc(uid, propertyId));
      await batch.commit();
    },

    async listRooms(propertyId) {
      const snap = await getDocs(roomCollection(uid, propertyId));
      return snap.docs
        .map((item) => asRoom(item.id, propertyId, item.data() as Record<string, unknown>))
        .filter((item): item is Room => item !== null)
        .sort(byCreated);
    },

    async saveRoom(propertyId, draft) {
      const id = draft.id ?? crypto.randomUUID();
      const existing = draft.id ? await getDoc(roomDoc(uid, propertyId, id)) : null;
      const previous = existing?.exists()
        ? asRoom(id, propertyId, existing.data() as Record<string, unknown>)
        : null;
      const room: Room = {
        id,
        propertyId,
        name: draft.name.trim(),
        createdAt: previous?.createdAt ?? Date.now(),
      };
      const note = draft.note?.trim();
      if (note) {
        room.note = note;
      }
      if (draft.photoPath) {
        room.photoPath = draft.photoPath;
      } else if (previous?.photoPath) {
        room.photoPath = previous.photoPath;
      }
      if (!draft.clearAnalysis && previous?.analysis) {
        room.analysis = previous.analysis;
      }

      const payload: Record<string, unknown> = {
        id: room.id,
        propertyId: room.propertyId,
        name: room.name,
        createdAt: room.createdAt ?? Date.now(),
        note: room.note ?? deleteField(),
        photoPath: room.photoPath ?? deleteField(),
        analysis: room.analysis ?? deleteField(),
      };
      await setDoc(roomDoc(uid, propertyId, id), payload, { merge: true });
      await setDoc(
        propertyDoc(uid, propertyId),
        { updatedAt: Date.now(), touchedAt: serverTimestamp() },
        { merge: true },
      );
      return room;
    },

    async saveAnalysis(propertyId, roomId, analysis) {
      await setDoc(roomDoc(uid, propertyId, roomId), { analysis }, { merge: true });
      await setDoc(
        propertyDoc(uid, propertyId),
        { updatedAt: Date.now(), touchedAt: serverTimestamp() },
        { merge: true },
      );
    },

    async saveMemo(propertyId, memo) {
      await setDoc(
        propertyDoc(uid, propertyId),
        { memo, updatedAt: Date.now(), touchedAt: serverTimestamp() },
        { merge: true },
      );
    },
  };
}
