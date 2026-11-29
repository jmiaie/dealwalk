import { useEffect, useState } from "react";
import { InferenceBadge } from "../../components/InferenceBadge.tsx";
import { loadPhotoBlob } from "../../data/photos.ts";
import type { PromptSettings, Room } from "../../domain/types.ts";
import { shouldAnalyzeRoomInCloud } from "../../domain/prompts.ts";

export function RoomCard({
  room,
  settings,
  busy,
  error,
  onAnalyze,
}: {
  room: Room;
  settings: PromptSettings;
  busy: boolean;
  error: string | null;
  onAnalyze: () => void;
}) {
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [photoMissing, setPhotoMissing] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let url: string | null = null;
    if (!room.photoPath) {
      return;
    }
    void loadPhotoBlob(room.photoPath)
      .then((blob) => {
        if (cancelled) {
          return;
        }
        if (!blob) {
          setPhotoMissing(true);
          setPhotoUrl(null);
          return;
        }
        url = URL.createObjectURL(blob);
        setPhotoUrl(url);
        setPhotoMissing(false);
      })
      .catch(() => {
        if (!cancelled) {
          setPhotoMissing(true);
        }
      });
    return () => {
      cancelled = true;
      if (url) {
        URL.revokeObjectURL(url);
      }
    };
  }, [room.photoPath]);

  const longNote = shouldAnalyzeRoomInCloud(room.note, settings);
  const analysis = room.analysis;

  return (
    <article className="card room-card">
      <header className="room-head">
        <h3>{room.name}</h3>
        {analysis ? <InferenceBadge source={analysis.inferenceSource} /> : null}
      </header>
      {room.note ? <p>{room.note}</p> : <p className="muted">No note yet.</p>}
      {photoUrl ? <img src={photoUrl} alt={`${room.name} photo`} className="room-photo" /> : null}
      {photoMissing ? (
        <p className="hint">The photo was saved in the browser that added it. Attach it again on this computer to re-analyze.</p>
      ) : null}
      {longNote ? (
        <p className="hint">This note is long, so analysis runs in the cloud instead of on-device.</p>
      ) : null}
      <button type="button" onClick={onAnalyze} disabled={busy || (!room.photoPath && !room.note)}>
        {busy ? "Analyzing…" : analysis ? "Analyze again" : "Analyze room"}
      </button>
      {!room.photoPath && !room.note ? (
        <p className="hint">Add a JPEG or PNG, or a short note, before analysis.</p>
      ) : null}
      {error ? (
        <p className="error" role="alert">
          {error}
        </p>
      ) : null}
      {analysis ? (
        <div className="analysis">
          <p className="score">
            Condition <strong>{analysis.conditionScore}</strong>
            <span> / 5</span>
            <em>{analysis.overallCategory}</em>
          </p>
          <p>{analysis.summary}</p>
          <h4>Defects</h4>
          {analysis.defects.length === 0 ? <p className="muted">No defects recorded.</p> : null}
          <ul>
            {analysis.defects.map((defect) => (
              <li key={defect}>{defect}</li>
            ))}
          </ul>
          <h4>Punch list</h4>
          {analysis.punchItems.length === 0 ? <p className="muted">No punch items.</p> : null}
          <ul className="punch-list">
            {analysis.punchItems.map((item) => (
              <li key={`${item.title}-${item.category}`}>
                <span className="pill">{item.category}</span>
                <strong>{item.title}</strong>
                {item.detail ? <span>{item.detail}</span> : null}
              </li>
            ))}
          </ul>
          {analysis.modelId ? <p className="muted">Model: {analysis.modelId}</p> : null}
        </div>
      ) : null}
    </article>
  );
}
