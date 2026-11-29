---
inclusion: always
---

# DealWalk — product overview

DealWalk is a Chrome web app for real-estate wholesalers, flippers, and construction consultants who walk vacant or distressed properties. On a jobsite, cell service is often poor and the deal is confidential. The app lets Jeff (or a peer) create a property, walk room by room, snap or upload photos, and get an instant condition score and punch list **on the device**. When back online, cloud Gemini turns the walk — plus an optional inspection PDF — into a rehab budget range and a one-page offer memo.

This is a **personal project**, solely owned by Jeff Milam. It is **not** a Mault product. Do not use, copy, or adapt Mault source code, internal designs, prompts, datasets, or trademarks. Do not mention Mault in the product UI.

## Audience

- Primary: independent wholesalers and small flip operators who walk houses and write offers the same day.
- Secondary: construction consultants who already take job-walk photos and later write a client-facing scope or budget.

Speak in practical field language (rooms, defects, punch items, rehab ranges, offer memos). Do not invent legal conclusions, permit status, or exact contractor bids.

## Why hybrid inference is the product

On-device Gemini Nano 4 (Chrome Prompt API, via Firebase AI Logic) is for speed, offline use, and privacy: room photos and private notes can be analyzed without leaving the machine. Cloud Gemini (Firebase AI Logic, Gemini Developer API) is for work on-device cannot do well: inspection PDFs, multi-room synthesis, and the offer memo. Every model result must show a visible **On device** or **Cloud** badge from `response.inferenceSource`, because #BuildHybridAI judges score how effectively hybrid inference is used and may judge from the demo video alone.

## In scope for the #BuildHybridAI submission (due Mon Nov 30, 2026, 2:00pm PT)

- Web / Chrome only (a hosted web app). Not a native iOS, Android, or macOS app, and not a Chrome extension in this slice.
- Create a property, add rooms, photo + short notes, structured punch list.
- On-device path for room photo/note analysis (`PREFER_ON_DEVICE`).
- Cloud path for rehab budget + offer memo, optional inspection PDF (`ONLY_IN_CLOUD`).
- Optional on-device redaction of names, phones, and exact addresses before any cloud call.
- Firebase App Check (required), Authentication, Firestore, Remote Config, and Firebase Hosting.
- English UI and English generated text.
- A complete, coherent product loop — not a chat proof of concept.

## Out of scope (do not build unless Jeff explicitly expands the spec)

- Native mobile apps, Chrome extensions, maps, live comps or pricing APIs, voice input, image generation, TTS, Gemini Live, multiplayer, billing-required models, or any model API other than Firebase AI Logic.
- Exact cost databases, legally binding estimates, or automated offer sending.

## Business and contest objectives

- Win on #BuildHybridAI judging: Technological Implementation, Design, Potential Impact, and Quality of the Idea. Design means a finished walk → punch list → memo experience. Implementation means a real on-device path, a real cloud path, and badges on every result.
- After the Hybrid deadline, a clone of this repo becomes **StitchWalk** for Kiroween (Frankenstein category, due Fri Dec 4, 2026, 2:00pm PT). Do not implement StitchWalk features during the Hybrid build. See the manual steering file `stitchwalk-extension.md` (`#stitchwalk-extension`) only after the Nov 30 submission is locked and the repo has been cloned.

## Quality bar

- Prefer a narrow, polished happy path over extra features.
- Empty, loading, model-downloading, offline, and error states must be understandable to a judge in a three-minute video.
- Never invent defects that are not supported by the photo or notes. Prefer "uncertain" over fiction.
- Keep generated rehab numbers clearly labeled as rough ranges, not bids.
