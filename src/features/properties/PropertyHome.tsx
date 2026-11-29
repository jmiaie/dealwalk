import { useState, type FormEvent } from "react";
import { HybridCheck } from "../../components/HybridCheck.tsx";
import { ModelStatus } from "../../components/ModelStatus.tsx";
import { createSampleWalk } from "../sampleWalk.ts";
import type { ReadySession } from "../sessionContext.ts";
import type { WalkStore } from "../useWalkStore.ts";
import { createFirestoreRepository } from "../../firebase/firestoreRepo.ts";
import { createLocalRepository } from "../../data/localRepository.ts";

export function PropertyHome({
  session,
  store,
}: {
  session: ReadySession;
  store: WalkStore;
}) {
  const [displayName, setDisplayName] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [nameError, setNameError] = useState<string | null>(null);
  const [sampleError, setSampleError] = useState<string | null>(null);
  const [sampling, setSampling] = useState(false);

  async function onCreate(event: FormEvent) {
    event.preventDefault();
    if (!displayName.trim()) {
      setNameError("Add a display name. A nickname is enough.");
      return;
    }
    setNameError(null);
    try {
      await store.createProperty({
        displayName,
        address,
        notes,
      });
    } catch {
      setNameError(null);
    }
  }

  async function onSample() {
    setSampling(true);
    setSampleError(null);
    try {
      const repo =
        session.mode === "firebase"
          ? createFirestoreRepository(session.uid)
          : createLocalRepository();
      const id = await createSampleWalk(repo, session.uid);
      await store.openProperty(id);
    } catch (error) {
      setSampleError(error instanceof Error ? error.message : "Could not load the sample walk.");
    } finally {
      setSampling(false);
    }
  }

  return (
    <div className="stack">
      <section className="hero">
        <p className="eyebrow">Field walk</p>
        <h1>Walk the house. Leave with a punch list.</h1>
        <p className="lede">
          Snap a room, score it on this computer when Gemini Nano is ready, then write a rough rehab range and offer memo in the cloud.
        </p>
      </section>

      {session.mode === "local" ? (
        <p className="banner" role="status">
          Firebase is not configured, so walks stay in this browser and analysis stays off. Copy <code>.env.example</code> to <code>.env</code> to turn on sign-in, saving, and hybrid inference.
        </p>
      ) : null}
      {session.initError ? (
        <p className="error" role="alert">
          {session.initError}
        </p>
      ) : null}
      {session.prompts.usingDefaults && session.mode === "firebase" ? (
        <p className="muted">Using built-in prompts until Remote Config loads a template.</p>
      ) : null}

      <ModelStatus />

      <section className="layout">
        <form className="card" onSubmit={onCreate}>
          <h2>New property</h2>
          <label htmlFor="display-name">
            Display name
            <input
              id="display-name"
              value={displayName}
              onChange={(event) => {
                setDisplayName(event.target.value);
                if (nameError) {
                  setNameError(null);
                }
              }}
              aria-invalid={nameError ? true : undefined}
              aria-describedby={nameError ? "display-name-error" : undefined}
              placeholder="Maple duplex"
              autoComplete="off"
            />
          </label>
          {nameError ? (
            <p id="display-name-error" className="field-error" role="alert">
              {nameError}
            </p>
          ) : null}
          <label htmlFor="address">
            Address, optional
            <input
              id="address"
              value={address}
              onChange={(event) => setAddress(event.target.value)}
              placeholder="Kept off the on-device request"
              autoComplete="off"
            />
          </label>
          <p className="hint">A street address is not required to start the walk, and it is not sent with room analysis.</p>
          <label htmlFor="property-notes">
            Notes, optional
            <textarea
              id="property-notes"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              rows={3}
            />
          </label>
          <div className="button-row">
            <button type="submit" disabled={store.saving}>
              {store.saving ? "Saving…" : "Start walk"}
            </button>
            <button type="button" className="secondary" onClick={() => void onSample()} disabled={sampling || store.saving}>
              {sampling ? "Loading sample…" : "Load sample walk"}
            </button>
          </div>
          {sampleError ? (
            <p className="error" role="alert">
              {sampleError}
            </p>
          ) : null}
        </form>

        <section className="card">
          <h2>Saved walks</h2>
          {store.loading ? <p>Loading walks…</p> : null}
          {!store.loading && store.properties.length === 0 ? (
            <p className="empty">No walks yet. Start one, or load the fictional sample duplex.</p>
          ) : null}
          <ul className="property-list">
            {store.properties.map((property) => (
              <li key={property.id}>
                <button type="button" className="property-link" onClick={() => void store.openProperty(property.id)}>
                  <strong>{property.displayName}</strong>
                  <span>{property.address ? "Address saved on this walk" : "No address"}</span>
                </button>
                <button
                  type="button"
                  className="text-button"
                  onClick={() => void store.removeProperty(property.id)}
                  disabled={store.saving}
                >
                  Delete
                </button>
              </li>
            ))}
          </ul>
        </section>
      </section>

      <HybridCheck />
    </div>
  );
}
