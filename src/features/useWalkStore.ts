import { useCallback, useEffect, useMemo, useState } from "react";
import { createLocalRepository } from "../data/localRepository.ts";
import type { WalkRepository } from "../data/repository.ts";
import { errorMessage } from "../domain/errors.ts";
import type { Property, PropertyDraft, RehabMemo, Room, RoomAnalysis, RoomDraft } from "../domain/types.ts";
import { createFirestoreRepository } from "../firebase/firestoreRepo.ts";
import type { ReadySession } from "./sessionContext.ts";

export interface WalkStore {
  properties: Property[];
  rooms: Room[];
  active: Property | null;
  loading: boolean;
  saving: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  openProperty: (id: string) => Promise<void>;
  closeProperty: () => void;
  createProperty: (draft: PropertyDraft) => Promise<void>;
  removeProperty: (id: string) => Promise<void>;
  saveRoom: (draft: RoomDraft) => Promise<Room>;
  saveAnalysis: (roomId: string, analysis: RoomAnalysis) => Promise<void>;
  saveMemo: (memo: RehabMemo) => Promise<void>;
  clearError: () => void;
}

function propertyIdFromHash(): string | null {
  if (typeof window === "undefined") {
    return null;
  }
  const match = /^#\/p\/([^/]+)$/.exec(window.location.hash);
  return match?.[1] ? decodeURIComponent(match[1]) : null;
}

export function useWalkStore(session: ReadySession): WalkStore {
  const repo = useMemo<WalkRepository>(() => {
    if (session.mode === "firebase") {
      return createFirestoreRepository(session.uid);
    }
    return createLocalRepository();
  }, [session.mode, session.uid]);

  const [properties, setProperties] = useState<Property[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const next = await repo.listProperties();
    setProperties(next);
    return next;
  }, [repo]);

  const loadRooms = useCallback(
    async (propertyId: string) => {
      const next = await repo.listRooms(propertyId);
      setRooms(next);
    },
    [repo],
  );

  const openProperty = useCallback(
    async (id: string) => {
      setError(null);
      const list = await repo.listProperties();
      setProperties(list);
      const found = list.find((item) => item.id === id);
      if (!found) {
        setActiveId(null);
        setRooms([]);
        window.history.replaceState(null, "", "#/");
        setError("That walk is not on this account.");
        return;
      }
      setActiveId(id);
      window.history.replaceState(null, "", `#/p/${encodeURIComponent(id)}`);
      await loadRooms(id);
    },
    [loadRooms, repo],
  );

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setActiveId(null);
    setRooms([]);
    void (async () => {
      try {
        const list = await repo.listProperties();
        if (cancelled) {
          return;
        }
        setProperties(list);
        const hashed = propertyIdFromHash();
        if (hashed && list.some((item) => item.id === hashed)) {
          setActiveId(hashed);
          setRooms(await repo.listRooms(hashed));
        }
      } catch (caught) {
        if (!cancelled) {
          setError(errorMessage(caught));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [repo, session.revision]);

  useEffect(() => {
    const onHash = () => {
      const hashed = propertyIdFromHash();
      if (!hashed) {
        setActiveId(null);
        setRooms([]);
        return;
      }
      void openProperty(hashed);
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [openProperty]);

  const active = properties.find((item) => item.id === activeId) ?? null;

  return {
    properties,
    rooms,
    active,
    loading,
    saving,
    error,
    refresh: async () => {
      await refresh();
    },
    openProperty,
    closeProperty() {
      setActiveId(null);
      setRooms([]);
      window.history.replaceState(null, "", "#/");
    },
    async createProperty(draft) {
      const displayName = draft.displayName.trim();
      if (!displayName) {
        throw new Error("Add a display name. A nickname is enough.");
      }
      setSaving(true);
      setError(null);
      try {
        const created = await repo.createProperty(session.uid, {
          displayName,
          address: draft.address,
          notes: draft.notes,
        });
        await refresh();
        await openProperty(created.id);
      } catch (caught) {
        setError(errorMessage(caught));
        throw caught;
      } finally {
        setSaving(false);
      }
    },
    async removeProperty(id) {
      setSaving(true);
      setError(null);
      try {
        await repo.deleteProperty(id);
        if (activeId === id) {
          setActiveId(null);
          setRooms([]);
          window.history.replaceState(null, "", "#/");
        }
        await refresh();
      } catch (caught) {
        setError(errorMessage(caught));
      } finally {
        setSaving(false);
      }
    },
    async saveRoom(draft) {
      if (!activeId) {
        throw new Error("Open a property before adding a room.");
      }
      if (!draft.name.trim()) {
        throw new Error("Add a room name, such as Kitchen.");
      }
      setSaving(true);
      setError(null);
      try {
        const saved = await repo.saveRoom(activeId, draft);
        await loadRooms(activeId);
        await refresh();
        return saved;
      } catch (caught) {
        const message = errorMessage(caught);
        setError(message);
        throw new Error(message);
      } finally {
        setSaving(false);
      }
    },
    async saveAnalysis(roomId, analysis) {
      if (!activeId) {
        throw new Error("Open a property before saving analysis.");
      }
      setSaving(true);
      setError(null);
      try {
        await repo.saveAnalysis(activeId, roomId, analysis);
        await loadRooms(activeId);
        await refresh();
      } catch (caught) {
        const message = errorMessage(caught);
        setError(message);
        throw new Error(message);
      } finally {
        setSaving(false);
      }
    },
    async saveMemo(memo) {
      if (!activeId) {
        throw new Error("Open a property before saving a memo.");
      }
      setSaving(true);
      setError(null);
      try {
        await repo.saveMemo(activeId, memo);
        await refresh();
      } catch (caught) {
        const message = errorMessage(caught);
        setError(message);
        throw new Error(message);
      } finally {
        setSaving(false);
      }
    },
    clearError() {
      setError(null);
    },
  };
}
