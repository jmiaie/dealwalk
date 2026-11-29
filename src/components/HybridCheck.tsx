import { useState } from "react";
import { explainModelFailure, primeDeviceModel, runHybridCheck, type HybridCheckResult } from "../firebase/ai.ts";
import { firebaseApp } from "../firebase/app.ts";
import { InferenceBadge } from "./InferenceBadge.tsx";

export function HybridCheck() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<HybridCheckResult | null>(null);

  function onCheck() {
    if (!firebaseApp) {
      setError("Add the Firebase web config in .env before running the hybrid check.");
      return;
    }
    const ready = primeDeviceModel("check");
    setBusy(true);
    setError(null);
    void (async () => {
      try {
        try {
          await ready;
        } catch {
          // PREFER_ON_DEVICE still falls back to the cloud if Nano is not ready.
        }
        setResult(await runHybridCheck());
      } catch (caught) {
        setError(explainModelFailure(caught));
      } finally {
        setBusy(false);
      }
    })();
  }

  return (
    <section className="card hybrid-check">
      <div className="section-head">
        <h2>Hybrid connection</h2>
        <button type="button" onClick={onCheck} disabled={busy}>
          {busy ? "Checking…" : "Test on-device and cloud"}
        </button>
      </div>
      <p className="muted">
        One click runs a structured Firebase AI Logic request with on-device preferred, then a cloud-only sentence.
        Each answer has its own badge.
      </p>
      {error ? (
        <p className="error" role="alert">
          {error}{" "}
          <button type="button" className="linkish" onClick={onCheck}>
            Retry
          </button>
        </p>
      ) : null}
      {result ? (
        <div className="result-grid">
          <article className="result-card">
            <InferenceBadge source={result.onDeviceSource} />
            <h3>Prefer on-device</h3>
            <p>{result.onDeviceText}</p>
          </article>
          <article className="result-card">
            <InferenceBadge source={result.cloudSource} />
            <h3>Cloud only</h3>
            <p>{result.cloudText}</p>
          </article>
        </div>
      ) : null}
    </section>
  );
}
