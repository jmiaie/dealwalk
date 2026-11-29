# DealWalk

A Chrome web app for wholesalers, flippers, and construction consultants. Walk a property room by room, get a condition score and punch list from a photo and a short note, then turn the walk into a rough rehab range and a one-page offer memo.

Room analysis uses [Firebase AI Logic](https://firebase.google.com/docs/ai-logic/hybrid/web/get-started) with `InferenceMode.PREFER_ON_DEVICE` (Gemini Nano 4 in desktop Chrome when it is available, cloud Gemini when it is not). The rehab memo, including an optional inspection PDF, uses `InferenceMode.ONLY_IN_CLOUD`. Every model result shows an **On device** or **Cloud** badge from `response.inferenceSource`.

Personal project, Apache-2.0, owned by Jeff Milam. Not a Mault product. Keep `/.kiro` committed.

## What was built during the contest

For #BuildHybridAI 2026 this repo went from a Kiro spec kit to a working Vite + React + TypeScript app:

- Property create and list, with a required display name and an optional address that is not sent during room analysis
- Two or more rooms per walk, JPEG/PNG upload or camera, notes saved before analysis
- On-device-preferred punch lists (score 1–5, category, defects, punch items) and a visible model status
- Cloud rehab range and offer memo, optional PDF, with prior memo left in place if the request fails
- Optional redaction preview before a cloud send
- Anonymous auth, Firestore per user, Remote Config prompt defaults, App Check, and Firebase Hosting config

Photos stay in this browser (IndexedDB). Walk text, scores, and memos are stored in Firestore once Firebase is configured. There is a **Load sample walk** button with fictional data so a judge can run the path without a real address book.

## Hybrid behavior judges should see

| Step | Mode | Badge |
| --- | --- | --- |
| Room photo and short note | `PREFER_ON_DEVICE` | **On device** when Nano is ready, otherwise **Cloud** |
| Long note (over the Remote Config character threshold) | `ONLY_IN_CLOUD` | **Cloud** |
| Name / phone / address redaction assist | `ONLY_ON_DEVICE`, after a local pattern pass | **On device** only if the model produced the preview |
| Rehab memo and optional PDF | `ONLY_IN_CLOUD` | **Cloud** |

`initializeDeviceModel()` runs from the analysis or memo click, which is the user gesture Chrome requires. If Nano is not already available, room analysis does not wait for the download: it returns on the cloud fallback and the badge says **Cloud** while the status panel keeps showing the download. The cloud model is `gemini-3.5-flash-lite`, a stable Gemini Developer API model that Firebase lists as not requiring billing.

## Run

```bash
npm install
npm run dev
npm run lint
npm run test
npm run build
```

Open the dev URL in **Google Chrome**, not Edge. Copy `.env.example` to `.env` after you create the Firebase project. Until then the app stores walks in this browser and keeps analysis turned off, so you can still click through the screens. The exact Firebase, App Check, and `firebase deploy` steps are the short list at the top of [SETUP.md](./SETUP.md).

## Chrome flags for an on-device run

Desktop Chrome 139 or newer. About 22 GB free on the Chrome profile drive for the model download.

1. `chrome://flags` → enable **Gemma 4 for Built-in AI** (`#gemma4-for-built-in-ai`).
2. Enable the Prompt API multimodal flag. On current Chrome that is **Prompt API multimodal input**. Older Chrome builds still show `#prompt-api-for-gemini-nano-multimodal-input`.
3. Relaunch Chrome.
4. Open `chrome://on-device-internals` and wait until the model is present. `await LanguageModel.availability()` in DevTools on an https page should report `available`, `downloading`, or `downloadable`.

If that page says the model is unavailable or still downloading, DealWalk still analyzes the room in the cloud and the badge says **Cloud**. It does not sit on the download. The memo always needs a network connection.

## Free test path

1. Deploy with the Spark plan and Gemini Developer API (see SETUP.md). Do not enable billing.
2. Open the Hosting URL in Chrome. The app signs in as a guest. If Anonymous auth is not enabled, the page says so and offers **Continue as guest** after you turn it on.
3. **Load sample walk** (fictional duplex, two rooms, sample JPEGs).
4. **Analyze room** on the kitchen and the hall bath. With Nano already available the badge says **On device**. If Nano is missing or still downloading, the badge says **Cloud**.
5. Leave **Redact names, phones, and the address** on, review the preview, then send. The memo badge says **Cloud**, and the dollar figures are labeled as a rough range.

## Suggested 3-minute demo

1. One sentence on who it is for: someone walking a vacant house with a weak signal and a confidential deal.
2. Show the on-device model status, then the sample duplex.
3. Analyze the kitchen and point at the **On device** badge, the 1–5 score, and the punch list.
4. Optional ten seconds: say what happens when Nano is off — the same button returns a **Cloud** badge.
5. Generate the memo with redaction on. Show the preview, then the **Cloud** badge and the rough range line.
6. End on the point of the hybrid split: room photos stay on the machine when Nano is there; the multi-room memo and any PDF run in the cloud.

## AI assistants and pre-existing code

AI coding assistants were used. The product, stack, and task list were specified with **Kiro** (steering files, specs, and hooks already in `/.kiro`). **Cursor** implemented the application from those specs.

Pre-existing material in this repo, before the app itself: the Kiro starter kit (`.kiro/`, `LICENSE`, `SETUP.md`, `WINDOWS_SETUP.md`, `.gitignore`, `.gitattributes`, and `scripts/lint-on-save.cjs`). The Vite React TypeScript toolchain follows the official Vite template of that tooling generation. There is no Mault source, no client data, and no other application template.

## Contests

- **#BuildHybridAI 2026** — submit by **Monday, November 30, 2026, 2:00pm PT**. https://firebasehybridaihackathon.devpost.com/
- **Kiroween 2026** — after that deadline, clone this repo and extend it as **StitchWalk**. Do not push post-deadline commits to the Hybrid submission repo. https://kiroween.devpost.com/

## Layout

- `.kiro/steering/` and `.kiro/specs/dealwalk/` — product spec. `tasks.md` is the build checklist.
- `src/firebase/ai.ts` — the only place that constructs Firebase AI Logic models
- `src/components/InferenceBadge.tsx` — **On device** / **Cloud**
- `firebase.json`, `.firebaserc`, `firestore.rules` — Hosting and per-user Firestore rules

## License

Copyright 2026 Jeff Milam. Licensed under the Apache License, Version 2.0. See [LICENSE](./LICENSE).
