# Design Document

## Overview

DealWalk is a single-page Chrome web app. Kiro should scaffold Vite + React + TypeScript in this repository root, then implement a linear field-walk workflow: Property → Rooms → On-device punch lists → Cloud rehab memo. All user-facing inference goes through Firebase AI Logic. Hybrid design is visible in the UI, not only in code.

This design is constrained by the six-day #BuildHybridAI schedule, Jeff's TypeScript strength, and Chrome on-device limits (single-turn text, JPEG/PNG, structured JSON). Native mobile, voice, image generation, and StitchWalk parcel stitching are deferred.

## Architecture

```mermaid
flowchart LR
  subgraph chrome ["Chrome on primary Windows PC"]
    UI[React UI]
    Badge[InferenceBadge]
    UI --> Badge
  end
  subgraph firebaseClient ["Firebase JS SDK"]
    AppCheck[App Check]
    Auth[Authentication]
    FS[Cloud Firestore]
    RC[Remote Config]
    AI[Firebase AI Logic]
  end
  UI --> AppCheck
  UI --> Auth
  UI --> FS
  UI --> RC
  UI --> AI
  AI -->|PREFER_ON_DEVICE| Nano[Gemini Nano 4 on device]
  AI -->|fallback or ONLY_IN_CLOUD| Cloud[Gemini Developer API]
  Nano --> Src[inferenceSource]
  Cloud --> Src
  Src --> Badge
```

### Inference policy

| Feature | Mode | Why |
| --- | --- | --- |
| Room photo + short note → structured punch list | `PREFER_ON_DEVICE` | JPEG/PNG + structured JSON are supported on-device; privacy and offline/jobsite are the product story |
| Optional PII redaction before a cloud call | `PREFER_ON_DEVICE` or `ONLY_ON_DEVICE` | Names, phones, and exact addresses should not need the cloud |
| Rehab budget + offer memo, optional inspection PDF | `ONLY_IN_CLOUD` | PDFs, long context, and multi-room synthesis are not supported on-device |

Use a separate `GenerativeModel` instance per row, constructed in `src/firebase/ai.ts`. After a user gesture, call `initializeDeviceModel()` before the first on-device `generateContent()`. Read `result.response.inferenceSource` and pass it to `InferenceBadge`.

Default cloud model: `gemini-3.5-flash-lite` or `gemini-3.8-flash` (free-tier text). Do not use deprecated Gemini 2.5 models.

### Component responsibilities

- `src/firebase/app.ts` — `initializeApp`, App Check (debug on localhost, reCAPTCHA Enterprise in production), `getAI` with Gemini Developer API backend.
- `src/firebase/ai.ts` — model instances, structured output schema, `initializeDeviceModel`, helpers that return `{ text or parsed JSON, inferenceSource }`.
- `src/firebase/auth.ts` / `firestore.ts` / `remoteConfig.ts` — thin wrappers.
- `src/domain/types.ts` — `Property`, `Room`, `PunchItem`, `RehabMemo`, `InferenceSource`.
- `src/domain/schemas.ts` — JSON schema / response schema for on-device punch lists.
- `src/domain/redaction.ts` — deterministic masking where possible (phones, simple patterns), with an optional model assist; never log unredacted PII.
- `src/components/InferenceBadge.tsx` — required on every AI result.
- `src/components/ModelStatus.tsx` — availability / download / unavailable.
- `src/features/properties`, `walk`, `memo` — screens and hooks for the three-step flow.

## Data flow

```mermaid
sequenceDiagram
  actor User
  participant UI
  participant AI as Firebase AI Logic
  participant Nano as On-device Nano
  participant Cloud as Cloud Gemini
  participant FS as Firestore

  User->>UI: Create property, add room photo
  UI->>FS: Save property and room
  User->>UI: Analyze room (gesture)
  UI->>AI: initializeDeviceModel then PREFER_ON_DEVICE structured request
  alt Nano ready
    AI->>Nano: image + prompt
    Nano-->>UI: JSON + inferenceSource ON_DEVICE
  else Nano missing or failing
    AI->>Cloud: same request
    Cloud-->>UI: JSON + inferenceSource IN_CLOUD
  end
  UI->>UI: Show punch list + badge
  UI->>FS: Save analysis
  User->>UI: Generate memo (optional redact, optional PDF)
  opt Redact enabled
    UI->>AI: on-device redaction
    AI-->>UI: redacted payload + badge
  end
  UI->>AI: ONLY_IN_CLOUD memo request
  AI->>Cloud: rooms + optional PDF
  Cloud-->>UI: memo + inferenceSource IN_CLOUD
  UI->>FS: Save memo
  UI->>User: Memo with Cloud badge
```

## Data models

```ts
type InferenceSource = "ON_DEVICE" | "IN_CLOUD";

interface Property {
  id: string;
  ownerUid: string;
  displayName: string;
  address?: string; // treat as sensitive
  createdAt: number;
  updatedAt: number;
}

interface PunchItem {
  title: string;
  detail?: string;
  category: "cosmetic" | "structural" | "uncertain" | "other";
}

interface RoomAnalysis {
  conditionScore: 1 | 2 | 3 | 4 | 5;
  overallCategory: "cosmetic" | "structural" | "uncertain" | "mixed";
  defects: string[];
  punchItems: PunchItem[];
  summary: string;
  inferenceSource: InferenceSource;
  modelId?: string;
}

interface Room {
  id: string;
  propertyId: string;
  name: string;
  note?: string;
  photoPath?: string; // Firebase Storage or data URL for demo-scale photos
  analysis?: RoomAnalysis;
}

interface RehabMemo {
  budgetRangeLowUsd?: number;
  budgetRangeHighUsd?: number;
  memoMarkdown: string;
  usedPdf: boolean;
  redacted: boolean;
  inferenceSource: InferenceSource;
  createdAt: number;
}
```

Firestore (suggested): `users/{uid}/properties/{propertyId}` and `users/{uid}/properties/{propertyId}/rooms/{roomId}`, with the latest memo on the property document or a `memos` subcollection. Photos may be stored in Firebase Storage or, if Storage setup is too heavy for day two, as reasonably sized compressed data in Storage only — avoid huge base64 documents in Firestore. If Storage is not ready, keep photos local to the session only as a temporary step, then add Storage before Hosting launch.

Remote Config keys (examples): `roomAnalysisPrompt`, `memoPrompt`, `cloudAfterRoomCount`, `cloudAfterNoteChars`.

## Error handling

- App Check / 401-like AI failures: tell the user the demo may need a registered debug token (local) or that App Check is blocking (hosted). Never print the token.
- 429 / 503: retry with brief backoff; then show quota/network guidance.
- Invalid structured output: show "couldn't read that analysis" and a retry control.
- PDF too large or unsupported: explain limits before calling the model.
- Offline: allow viewing saved rooms; room analysis may still work on-device if Nano is available; memo generation requires network and should say so.
- Auth/Firestore write failures: do not report success.

## Testing strategy

- Unit test JSON parsing of room analysis (valid, missing fields, extra fields).
- Unit test redaction of phones and simple name/address patterns.
- Unit test that a helper maps `ON_DEVICE` / `IN_CLOUD` to badge labels.
- Manual test matrix for the video: (1) Chrome with Nano ready → On device punch list; (2) Nano disabled or unavailable → Cloud badge on room analysis; (3) PDF + memo → Cloud badge; (4) redaction preview. Primary machine is the Windows PC with an 8GB+ GPU.

## Deployment

- Firebase Hosting for a public HTTPS demo URL.
- Production App Check with reCAPTCHA Enterprise on the Hosting domain only.
- README includes Chrome 139+ flags, `chrome://on-device-internals`, and how to distinguish on-device vs cloud.

## Non-goals for this design

iOS/Android clients, Chrome extension, maps, comps APIs, voice, image generation, chat threads, and StitchWalk parcel/handwriting features.
