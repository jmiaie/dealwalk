# DealWalk

A Chrome web app for wholesalers, flippers, and construction consultants: walk a property room by room, get an on-device condition score and punch list from room photos (Gemini Nano via Chrome's built-in Prompt API), then use cloud Gemini for a rehab budget range and offer memo.

Built in [Kiro](https://kiro.dev). Personal project (Apache-2.0), not a Mault product. Keep `/.kiro` committed — do not gitignore it.

## Status

| Task | Description | Done |
|------|-------------|------|
| 1 | Vite + React + TypeScript scaffold | ✅ |
| 2 | Firebase AI Logic hybrid spike (App Check, on-device + cloud badges) | ✅ |
| 3 | Domain types, schemas, `InferenceBadge`, `parseRoomAnalysis` | ✅ |
| 4 | Property create + list (anonymous Auth, Firestore, hash routing) | ✅ |
| 5 | Room walk: add rooms, JPEG/PNG photos (session-only, not uploaded to Storage yet), notes, Firestore persistence | ✅ |
| 6 | On-device room analysis: punch list, condition score, `InferenceBadge` per result | ✅ |
| 7 | Cloud rehab budget + offer memo (`ONLY_IN_CLOUD`, optional PDF, persisted on property doc) | ✅ |
| 8 | Optional "Redact before sending": local masking, on-device redaction pass, payload preview + confirm | ✅ |
| 9 | Polish and error states: markdown memo rendering, offline/retry handling (Remote Config skipped) | ✅ |
| 10 | README, unit tests, hosting config check (slimmed: deploy and production App Check are left to the owner) | ✅ |

## Hybrid AI

All end-user inference goes through [Firebase AI Logic](https://firebase.google.com/docs/ai-logic/hybrid/web/get-started). There are no direct calls to any other model API.

| Feature | Mode | Why |
|---------|------|-----|
| Room photo + short notes → structured punch list | `PREFER_ON_DEVICE` | Privacy and speed. JPEG/PNG and single-turn structured JSON are supported on-device; falls back to the cloud when Nano is unavailable. |
| Optional PII redaction before a cloud call | `ONLY_ON_DEVICE` | Never falls back to the cloud. If the on-device model is unavailable, nothing is sent and you choose local masking only or cancel. |
| Rehab budget + offer memo (optional inspection PDF) | `ONLY_IN_CLOUD` | PDFs, long context, and multi-room synthesis are not supported on-device. |

Every AI result shows a visible **On device** or **Cloud** badge sourced from `response.inferenceSource`.

**Not yet tested**

- Redaction when Nano is unavailable (the "local masking only or cancel" path).
- An attached inspection PDF is sent to the cloud as-is when redaction is on. DealWalk cannot redact PDF contents; the preview says so.

Automated tests cover pure logic only (parsers, masking, badge labels, markdown). Model calls and Firebase are not covered.

**Skipped:** Remote Config (prompt templates and escalation thresholds) was not implemented.

## Running locally

```
npm install
npm run dev      # http://localhost:5173
npm test
npm run lint
npm run build
```

Use desktop **Google Chrome** (not Edge). On-device inference uses Chrome's built-in Prompt API (Gemini Nano). In `chrome://flags`, enable `#gemma4-for-built-in-ai`, relaunch Chrome, then open `chrome://on-device-internals` to confirm the model is available. The first on-device request can be slow while the model downloads or initializes. If the model is unavailable, room analysis falls back to the cloud and shows a **Cloud** badge.

## Firebase and App Check setup

1. Copy `.env.example` to `.env.local` and fill in your Firebase web config values. `.env.local` is gitignored; never commit it.
2. In the Firebase console, enable **Authentication → Sign-in method → Anonymous** and create a **Cloud Firestore** database.
3. The Firestore rules deployed on the `dealwalk-hybrid` database allow a signed-in user to read and write only `users/{uid}/properties/{propertyId}` and its `rooms` subcollection, and deny everything else. The offer memo is a field on the property document, so those rules cover it. The local `firestore.rules` file is a broader version (the whole `users/{uid}` tree) and is not what is currently deployed. Do not deploy it without reviewing the difference.
4. Add `VITE_FIREBASE_APPCHECK_DEBUG_TOKEN` in `.env.local` with a debug token registered in the Firebase console (Security → App Check → Apps → Manage debug tokens). Never commit this value.
5. Leave `VITE_RECAPTCHA_ENTERPRISE_SITE_KEY` empty during local development. Do **not** add `localhost` to reCAPTCHA allowed domains.

The app signs in anonymously on load and stores properties under `users/{uid}/properties`. Photos are session-only: they are used for analysis but are not uploaded to Firebase Storage yet, and they are gone after a refresh. The task 2 hybrid spike stays reachable at `#/spike`.

Full setup walkthrough: [SETUP.md](./SETUP.md) · [WINDOWS_SETUP.md](./WINDOWS_SETUP.md)

## Hosting and production (still to do by the owner)

`firebase.json` is set up for Hosting: it serves `dist` with a single-page-app rewrite to `/index.html`. Nothing has been deployed from this repo.

Left for the owner:

- Deploy Hosting only: `firebase deploy --only hosting --project dealwalk-hybrid` (this has not been run). Do not run a bare `firebase deploy`, and do not deploy `firestore.rules` without review: `firebase.json` includes a Firestore rules block, and the local rules file is broader than the rules deployed on `dealwalk-hybrid`.
- Set up production App Check with reCAPTCHA Enterprise on the live domain only, and set `VITE_RECAPTCHA_ENTERPRISE_SITE_KEY` for that build.

## Repository layout

```
.kiro/steering/          product, stack, and structure rules for Kiro
.kiro/specs/dealwalk/    requirements (EARS), design, and task list
.kiro/hooks/             lint on TypeScript save; README hint when specs change
src/firebase/app.ts      Firebase init, App Check, getAI — imported once from main.tsx
src/firebase/auth.ts     anonymous sign-in wrapper (ensureAnonymousUser, onAuthStateChanged)
src/firebase/firestore.ts  property + room + memo read/write; photos stay session-only
src/firebase/ai.ts       all GenerativeModel instances, one per feature/mode
src/domain/types.ts      Property, Room, RoomAnalysis, RehabMemo, InferenceSource
src/domain/schemas.ts    roomConditionSchema + parseRoomAnalysis (strict, no invented defects)
src/domain/redaction.ts  deterministic masking of phones, emails, street addresses
src/domain/budget.ts     budget-range parser for the memo text
src/components/InferenceBadge.tsx   On device / Cloud badge (required on every result)
src/components/Markdown.tsx         small safe markdown renderer for the memo (no raw HTML)
src/features/memo/MemoSection.tsx   rehab memo generation + display (Cloud badge, disclaimer, redaction preview)
src/**/*.test.ts(x)      Vitest unit tests (npm test)
firestore.rules          local copy, broader than the deployed rules (do not deploy without review)
LICENSE                  Apache License 2.0
```

## Contests

- **#BuildHybridAI 2026** — submit by **Monday, November 30, 2026, 2:00pm PT**
- **Kiroween 2026** — after that deadline, clone this repo as **StitchWalk** (Frankenstein) by **Friday, December 4, 2026, 2:00pm PT** — do not push post-deadline commits to the Hybrid repo

## License

Copyright 2026 Jeff Milam. Licensed under the Apache License, Version 2.0. See [LICENSE](./LICENSE).
