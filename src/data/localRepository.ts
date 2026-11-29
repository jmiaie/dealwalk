import type { WalkRepository } from "./repository.ts";
import type { Property, RehabMemo, Room, RoomAnalysis, RoomDraft } from "../domain/types.ts";

interface LocalSnapshot {
  properties: Property[];
  rooms: Room[];
}

const STORAGE_KEY = "dealwalk.local.v1";

function emptySnapshot(): LocalSnapshot {
  return { properties: [], rooms: [] };
}

function readSnapshot(): LocalSnapshot {
  if (typeof localStorage === "undefined") {
    return emptySnapshot();
  }
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return emptySnapshot();
  }
  try {
    const parsed = JSON.parse(raw) as LocalSnapshot;
    return {
      properties: Array.isArray(parsed.properties) ? parsed.properties : [],
      rooms: Array.isArray(parsed.rooms) ? parsed.rooms : [],
    };
  } catch {
    return emptySnapshot();
  }
}

function writeSnapshot(snapshot: LocalSnapshot): void {
  if (typeof localStorage === "undefined") {
    throw new Error("This browser cannot store walks locally.");
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
}

export function clearLocalWalks(): void {
  if (typeof localStorage !== "undefined") {
    localStorage.removeItem(STORAGE_KEY);
  }
}

export function createLocalRepository(): WalkRepository {
  return {
    async listProperties() {
      return readSnapshot().properties.slice().sort((a, b) => b.updatedAt - a.updatedAt);
    },

    async createProperty(ownerUid, draft) {
      const snapshot = readSnapshot();
      const now = Date.now();
      const property: Property = {
        id: crypto.randomUUID(),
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
      snapshot.properties.push(property);
      writeSnapshot(snapshot);
      return property;
    },

    async deleteProperty(propertyId) {
      const snapshot = readSnapshot();
      snapshot.properties = snapshot.properties.filter((item) => item.id !== propertyId);
      snapshot.rooms = snapshot.rooms.filter((item) => item.propertyId !== propertyId);
      writeSnapshot(snapshot);
    },

    async listRooms(propertyId) {
      return readSnapshot()
        .rooms.filter((item) => item.propertyId === propertyId)
        .sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0) || a.name.localeCompare(b.name));
    },

    async saveRoom(propertyId, draft: RoomDraft) {
      const snapshot = readSnapshot();
      const id = draft.id ?? crypto.randomUUID();
      const index = snapshot.rooms.findIndex((item) => item.id === id);
      const previous = index >= 0 ? snapshot.rooms[index] : undefined;
      const room: Room = {
        id,
        propertyId,
        name: draft.name.trim(),
        createdAt: previous?.createdAt ?? Date.now(),
      };
      if (draft.note?.trim()) {
        room.note = draft.note.trim();
      }
      room.photoPath = draft.photoPath ?? previous?.photoPath;
      if (!draft.clearAnalysis && previous?.analysis) {
        room.analysis = previous.analysis;
      }
      if (index >= 0) {
        snapshot.rooms[index] = room;
      } else {
        snapshot.rooms.push(room);
      }
      const property = snapshot.properties.find((item) => item.id === propertyId);
      if (property) {
        property.updatedAt = Date.now();
      }
      writeSnapshot(snapshot);
      return room;
    },

    async saveAnalysis(propertyId, roomId, analysis: RoomAnalysis) {
      const snapshot = readSnapshot();
      const room = snapshot.rooms.find((item) => item.id === roomId && item.propertyId === propertyId);
      if (!room) {
        throw new Error("That room is no longer on this walk.");
      }
      room.analysis = analysis;
      const property = snapshot.properties.find((item) => item.id === propertyId);
      if (property) {
        property.updatedAt = Date.now();
      }
      writeSnapshot(snapshot);
    },

    async saveMemo(propertyId, memo: RehabMemo) {
      const snapshot = readSnapshot();
      const property = snapshot.properties.find((item) => item.id === propertyId);
      if (!property) {
        throw new Error("That property is no longer saved.");
      }
      property.memo = memo;
      property.updatedAt = Date.now();
      writeSnapshot(snapshot);
    },
  };
}
