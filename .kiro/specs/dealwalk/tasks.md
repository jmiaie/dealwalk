# Implementation Plan

Scoped to a solo six-day #BuildHybridAI build ending Monday, November 30, 2026, 2:00pm PT. Execute in order. Do not start StitchWalk tasks here. Mark items complete in this file as you finish them.

- [x] 1. Scaffold the Vite + React + TypeScript app in this repository root
  - Keep `/.kiro`, `LICENSE`, `SETUP.md`, and `.gitignore` at the root; do not nest a second git repo
  - Add ESLint, a `lint` script, TypeScript `strict`, and `.env.example` for public Firebase web config placeholders
  - Confirm `npm run dev` works in Chrome
  - _Requirements: 9.3, 9.5, 10.5_

- [x] 2. Spike Firebase AI Logic hybrid on localhost
  - Initialize Firebase, App Check debug provider, and `getAI` with the Gemini Developer API
  - After a button click, call `initializeDeviceModel()`, run one `PREFER_ON_DEVICE` structured request and one `ONLY_IN_CLOUD` text request
  - Render `InferenceBadge` from `response.inferenceSource` on both results
  - Stop and fix environment issues (flags, Nano download, App Check) before building features
  - _Requirements: 3.5, 3.6, 4.1, 4.2, 7.1, 7.2, 9.1, 9.2_

- [x] 3. Implement domain types, schemas, and InferenceBadge
  - Add `Property`, `Room`, `RoomAnalysis`, `RehabMemo`, and the structured-output schema
  - Centralize model construction in `src/firebase/ai.ts`
  - Badge must be usable on any result card
  - _Requirements: 3.2, 3.3, 4.1, 4.3, 4.4_

- [x] 4. Property create and list
  - Display name required; address optional and treated as sensitive
  - Persist with Firebase Auth + Firestore; show validation errors
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 8.1, 8.2, 8.4_

- [x] 5. Room walk: add rooms, JPEG/PNG photo, notes
  - Support at least two rooms; reject unsupported file types
  - Persist rooms even before analysis
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5_

- [x] 6. On-device room analysis and punch list UI
  - `PREFER_ON_DEVICE`, structured JSON, condition 1–5, category, defects, punch items
  - Handle invalid JSON without inventing defects
  - Show ModelStatus (available / downloading / unavailable) and the inference badge
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 4.1, 7.1, 7.2, 7.3_

- [x] 7. Cloud rehab budget and offer memo
  - `ONLY_IN_CLOUD`, optional inspection PDF, persist memo, Cloud badge
  - Label numbers as rough ranges; require at least one analyzed room
  - Actionable errors on network/quota failure
  - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 4.1_

- [x] 8. Optional redaction before cloud send
  - Toggle, preview of payload, do not send unredacted names/phones/addresses when enabled
  - Let the user cancel if on-device redaction is unavailable
  - Badge the redaction result if a model produced it
  - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 4.1_

- [x] 9. Remote Config, polish, and empty/error states (slimmed: Remote Config skipped)
  - Reminder: Remote Config (Req 8.3) was NOT implemented. Revisit only if time remains after task 10.
  - Prompt templates and simple escalation thresholds from Remote Config
  - Coherent typography and layout; empty, retry, and offline/memo-needs-network states
  - End-to-end happy path on localhost
  - _Requirements: 8.3, 10.1, 10.2, 10.3, 10.5_

- [x] 10. Hosting, production App Check, README, and demo readiness (slimmed: README, unit tests, hosting config check done; `firebase deploy` and production reCAPTCHA Enterprise App Check are left to the owner)
  - Deploy to Firebase Hosting; reCAPTCHA Enterprise on the live domain only
  - README: run instructions, Chrome flags, `chrome://on-device-internals`, on-device vs cloud test, no secrets, Apache-2.0, `/.kiro` committed
  - Unit tests for schema parse, redaction helpers, and badge labels where practical
  - _Requirements: 7.4, 7.5, 8.5, 9.1, 9.2, 9.3, 9.4, 9.5, 9.6, 10.3, 10.4_

Optional (only if the happy path and hosted demo are already solid):

- [ ] 11. Firebase Storage for room photos if still using a temporary local-only approach
  - _Requirements: 2.2, 8.2_
