import { useState } from "react";
import { InferenceBadge } from "../../components/InferenceBadge.tsx";
import { blobToBase64 } from "../../data/photos.ts";
import { formatRoughRange } from "../../domain/money.ts";
import { shouldNudgeCloudMemo } from "../../domain/prompts.ts";
import type { PromptSettings, Property, RedactionPreview, RehabMemo, Room } from "../../domain/types.ts";
import { readDeviceAvailability } from "../deviceAvailability.ts";
import {
  assistRedaction,
  buildRedactionPreview,
  explainModelFailure,
  primeDeviceModel,
  waitBrieflyForDevice,
  writeRehabMemo,
} from "../../firebase/ai.ts";
import { firebaseApp } from "../../firebase/app.ts";

const PDF_LIMIT = 7_500_000;

export function MemoPanel({
  property,
  rooms,
  settings,
  onSaved,
}: {
  property: Property;
  rooms: Room[];
  settings: PromptSettings;
  onSaved: (memo: RehabMemo) => Promise<void>;
}) {
  const [redact, setRedact] = useState(true);
  const [pdf, setPdf] = useState<File | null>(null);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<RedactionPreview | null>(null);
  const memo = property.memo;
  const analyzed = rooms.filter((room) => room.analysis);
  const nudge = shouldNudgeCloudMemo(analyzed.length, settings);
  const range = memo ? formatRoughRange(memo.budgetRangeLowUsd, memo.budgetRangeHighUsd) : null;

  function onPickPdf(file: File | null) {
    setPdfError(null);
    if (!file) {
      setPdf(null);
      return;
    }
    const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
    if (!isPdf) {
      setPdf(null);
      setPdfError("Attach a PDF inspection, or skip the file.");
      return;
    }
    if (file.size > PDF_LIMIT) {
      setPdf(null);
      setPdfError("That PDF is over 7.5 MB. Export a smaller file before sending it to the cloud model.");
      return;
    }
    setPdf(file);
  }

  function onGenerate() {
    if (analyzed.length === 0) {
      setError("Analyze at least one room before writing the offer memo.");
      return;
    }
    if (!firebaseApp) {
      setError("Add the Firebase web config in .env before generating a memo.");
      return;
    }
    const deviceReady = redact ? primeDeviceModel("redaction") : null;
    setBusy(true);
    setError(null);
    void (async () => {
      try {
        if (redact && deviceReady) {
          const status = await readDeviceAvailability();
          const modelReady = await waitBrieflyForDevice(deviceReady, status === "available");
          const localPreview = buildRedactionPreview({
            displayName: property.displayName,
            address: property.address,
            notes: property.notes,
            rooms: analyzed,
          });
          const sensitiveSource = JSON.stringify({
            displayName: property.displayName,
            address: property.address ?? "",
            notes: property.notes ?? "",
            rooms: analyzed.map((room) => ({
              note: room.note ?? "",
              summary: room.analysis?.summary ?? "",
              defects: room.analysis?.defects ?? [],
            })),
          });
          const assisted = modelReady
            ? await assistRedaction(localPreview, sensitiveSource)
            : { ...localPreview, modelUnavailable: true };
          setPreview(assisted);
          return;
        }
        const plain: RedactionPreview = {
          displayName: property.displayName,
          address: property.address ?? "",
          propertyNotes: property.notes ?? "",
          rooms: analyzed.map((room) => ({
            name: room.name,
            note: room.note ?? "",
            summary: room.analysis?.summary ?? "",
            defects: room.analysis?.defects ?? [],
          })),
          redactedCount: 0,
          modelAssisted: false,
          modelUnavailable: false,
        };
        await sendMemo(plain, false);
      } catch (caught) {
        setError(explainModelFailure(caught));
      } finally {
        setBusy(false);
      }
    })();
  }

  async function sendMemo(payload: RedactionPreview, redacted: boolean) {
    let pdfPart: { base64: string; mimeType: string } | undefined;
    if (pdf) {
      pdfPart = { base64: await blobToBase64(pdf), mimeType: "application/pdf" };
    }
    const next = await writeRehabMemo({
      settings,
      preview: payload,
      redacted,
      pdf: pdfPart,
    });
    await onSaved(next);
    setPreview(null);
  }

  async function onConfirmSend() {
    if (!preview) {
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await sendMemo(preview, true);
    } catch (caught) {
      setError(explainModelFailure(caught));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card" id="memo">
      <div className="section-head">
        <h2>Rehab range and offer memo</h2>
        {memo ? <InferenceBadge source={memo.inferenceSource} /> : null}
      </div>
      <p className="muted">Cloud only. Figures are a rough range, not a bid and not a legal conclusion.</p>
      {nudge ? (
        <p className="hint">This walk has enough analyzed rooms for a cloud memo.</p>
      ) : null}
      <label className="check">
        <input
          type="checkbox"
          checked={redact}
          onChange={(event) => setRedact(event.target.checked)}
        />
        Redact names, phones, and the address before the cloud call
      </label>
      <label htmlFor="inspection-pdf">
        Inspection PDF, optional
        <input
          id="inspection-pdf"
          type="file"
          accept="application/pdf,.pdf"
          onChange={(event) => onPickPdf(event.target.files?.[0] ?? null)}
        />
      </label>
      {pdf && redact ? (
        <p className="hint">
          Redaction covers the notes and address field. Text inside the PDF is not stripped. Remove sensitive pages or skip the file.
        </p>
      ) : null}
      {pdfError ? (
        <p className="field-error" role="alert">
          {pdfError}
        </p>
      ) : null}
      <button type="button" onClick={onGenerate} disabled={busy}>
        {busy ? "Writing…" : memo ? "Write memo again" : "Write memo"}
      </button>
      {error ? (
        <p className="error" role="alert">
          {error}{" "}
          <button type="button" className="linkish" onClick={onGenerate}>
            Retry
          </button>
        </p>
      ) : null}
      {memo ? (
        <div className="analysis">
          {range ? (
            <p className="score">
              Rough range <strong>{range}</strong>
            </p>
          ) : (
            <p className="hint">No numeric range was parsed. Treat any figures in the memo as rough, not a bid.</p>
          )}
          <p className="disclaimer">Rough range, not a bid or a legal conclusion.</p>
          <MemoBody markdown={memo.memoMarkdown} />
          <p className="muted">
            {memo.redacted ? "Sent redacted." : "Sent as written."}
            {memo.usedPdf ? " Inspection PDF included." : " No PDF."}
          </p>
        </div>
      ) : null}

      {preview ? (
        <div className="dialog-backdrop">
          <div className="dialog" role="dialog" aria-modal="true" aria-labelledby="redaction-title">
            <h2 id="redaction-title">Preview before cloud send</h2>
            {preview.modelAssisted && preview.inferenceSource ? (
              <InferenceBadge source={preview.inferenceSource} />
            ) : (
              <p className="hint">Local pattern redaction. No model badge, because a model did not produce this pass.</p>
            )}
            {preview.modelUnavailable ? (
              <p className="error" role="alert">
                On-device model redaction is unavailable. Review the local preview. Cancel if a name, phone, or address is still visible.
              </p>
            ) : null}
            <p>{preview.redactedCount} local replacement{preview.redactedCount === 1 ? "" : "s"}.</p>
            <pre className="preview">{formatPreview(preview)}</pre>
            <div className="button-row">
              <button type="button" className="secondary" onClick={() => setPreview(null)} disabled={busy}>
                Cancel
              </button>
              <button type="button" onClick={() => void onConfirmSend()} disabled={busy}>
                {busy ? "Sending…" : "Send redacted text"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}

function formatPreview(preview: RedactionPreview): string {
  const rooms = preview.rooms
    .map((room) => `${room.name}\n${room.note}\n${room.summary}\n${room.defects.join("; ")}`)
    .join("\n\n");
  return `Name: ${preview.displayName}\nAddress: ${preview.address || "(empty)"}\nNotes: ${preview.propertyNotes || "(none)"}\n\n${rooms}`;
}

function MemoBody({ markdown }: { markdown: string }) {
  return (
    <div className="memo-body">
      {markdown.split("\n").map((line, index) => {
        if (line.startsWith("## ")) {
          return <h3 key={index}>{line.slice(3)}</h3>;
        }
        if (line.startsWith("# ")) {
          return <h3 key={index}>{line.slice(2)}</h3>;
        }
        if (!line.trim()) {
          return <div key={index} className="spacer" />;
        }
        return <p key={index}>{line}</p>;
      })}
    </div>
  );
}
