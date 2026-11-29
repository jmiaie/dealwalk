import { useState, type FormEvent } from "react";
import { ModelStatus } from "../../components/ModelStatus.tsx";
import { blobToBase64, loadPhotoBlob, prepareRoomPhoto, savePhotoBlob } from "../../data/photos.ts";
import { shouldAnalyzeRoomInCloud } from "../../domain/prompts.ts";
import type { ReadySession } from "../sessionContext.ts";
import type { WalkStore } from "../useWalkStore.ts";
import { readDeviceAvailability } from "../deviceAvailability.ts";
import { firebaseApp } from "../../firebase/app.ts";
import { analyzeRoom, explainModelFailure, primeDeviceModel, waitBrieflyForDevice } from "../../firebase/ai.ts";
import { MemoPanel } from "../memo/MemoPanel.tsx";
import { photoFileError } from "../../domain/photoKind.ts";
import { RoomCard } from "./RoomCard.tsx";

export function WalkPage({ session, store }: { session: ReadySession; store: WalkStore }) {
  const property = store.active;
  const [name, setName] = useState("");
  const [note, setNote] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [roomErrors, setRoomErrors] = useState<Record<string, string>>({});
  const [busyRoom, setBusyRoom] = useState<string | null>(null);

  if (!property) {
    return null;
  }

  async function onAddRoom(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (!name.trim()) {
      setFormError("Add a room name, such as Kitchen.");
      return;
    }
    if (file) {
      const problem = photoFileError(file);
      if (problem) {
        setFormError(problem);
        setFile(null);
        return;
      }
    }
    setFormError(null);
    try {
      const id = crypto.randomUUID();
      let photoPath: string | undefined;
      if (file) {
        const blob = await prepareRoomPhoto(file);
        photoPath = await savePhotoBlob(id, blob);
      }
      await store.saveRoom({
        id,
        name,
        note,
        photoPath,
      });
      setName("");
      setNote("");
      setFile(null);
      form.reset();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "The room was not saved.");
    }
  }

  function onAnalyze(roomId: string) {
    const room = store.rooms.find((item) => item.id === roomId);
    if (!room || !property) {
      return;
    }
    if (!firebaseApp) {
      setRoomErrors((current) => ({
        ...current,
        [roomId]: "Add the Firebase web config in .env before analysis.",
      }));
      return;
    }
    const forceCloud = shouldAnalyzeRoomInCloud(room.note, session.prompts);
    const deviceReady = primeDeviceModel("room");
    setBusyRoom(roomId);
    setRoomErrors((current) => ({ ...current, [roomId]: "" }));
    void (async () => {
      try {
        if (!forceCloud) {
          const status = await readDeviceAvailability();
          await waitBrieflyForDevice(deviceReady, status === "available");
        }
        let image: { base64: string; mimeType: string } | undefined;
        if (room.photoPath) {
          const blob = await loadPhotoBlob(room.photoPath);
          if (!blob) {
            throw new Error("The photo is not on this computer. Attach the JPEG or PNG again.");
          }
          image = { base64: await blobToBase64(blob), mimeType: blob.type || "image/jpeg" };
        }
        const analysis = await analyzeRoom({
          roomName: room.name,
          note: room.note,
          image,
          settings: session.prompts,
          forceCloud,
        });
        await store.saveAnalysis(room.id, analysis);
      } catch (error) {
        setRoomErrors((current) => ({
          ...current,
          [roomId]: explainModelFailure(error),
        }));
      } finally {
        setBusyRoom(null);
      }
    })();
  }

  return (
    <div className="stack">
      <div className="walk-top">
        <button type="button" className="secondary" onClick={store.closeProperty}>
          All walks
        </button>
        <p className="eyebrow">Property</p>
        <h1>{property.displayName}</h1>
        <p className="muted">
          {property.address
            ? "Address is saved on this walk and stays out of room analysis."
            : "No address on this walk."}
        </p>
        {property.notes ? <p>{property.notes}</p> : null}
      </div>
      <ModelStatus />
      <form className="card" onSubmit={(event) => void onAddRoom(event)}>
        <h2>Add a room</h2>
        <label htmlFor="room-name">
          Room name
          <input
            id="room-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Kitchen"
            autoComplete="off"
            aria-invalid={formError?.includes("room name") ? true : undefined}
          />
        </label>
        <label htmlFor="room-note">
          Note, optional
          <textarea id="room-note" value={note} onChange={(event) => setNote(event.target.value)} rows={3} />
        </label>
        <label htmlFor="room-photo">
          JPEG or PNG
          <input
            id="room-photo"
            type="file"
            accept="image/jpeg,image/png,.jpg,.jpeg,.png"
            onChange={(event) => {
              const next = event.target.files?.[0] ?? null;
              if (next) {
                const problem = photoFileError(next);
                if (problem) {
                  setFormError(problem);
                  event.target.value = "";
                  setFile(null);
                  return;
                }
              }
              setFormError(null);
              setFile(next);
            }}
          />
        </label>
        <label htmlFor="room-camera">
          Camera, when the browser allows it
          <input
            id="room-camera"
            type="file"
            accept="image/jpeg,image/png"
            capture="environment"
            onChange={(event) => {
              const next = event.target.files?.[0] ?? null;
              if (next) {
                const problem = photoFileError(next);
                if (problem) {
                  setFormError(problem);
                  event.target.value = "";
                  return;
                }
              }
              setFile(next);
            }}
          />
        </label>
        {formError ? (
          <p className="field-error" role="alert">
            {formError}
          </p>
        ) : null}
        <button type="submit" disabled={store.saving}>
          {store.saving ? "Saving…" : "Save room"}
        </button>
        <p className="hint">The room is saved even if you analyze it later. Add at least two rooms for a full walk.</p>
      </form>
      {store.rooms.length === 0 ? <p className="empty">No rooms yet.</p> : null}
      {store.rooms.map((room) => (
        <RoomCard
          key={room.id}
          room={room}
          settings={session.prompts}
          busy={busyRoom === room.id}
          error={roomErrors[room.id] || null}
          onAnalyze={() => onAnalyze(room.id)}
        />
      ))}
      <MemoPanel
        property={property}
        rooms={store.rooms}
        settings={session.prompts}
        onSaved={async (memo) => {
          await store.saveMemo(memo);
        }}
      />
    </div>
  );
}
