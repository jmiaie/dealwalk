# DealWalk

A Chrome web app for wholesalers, flippers, and construction consultants: walk a property, get an on-device condition score and punch list from room photos, then use cloud Gemini for a rehab range and offer memo.

**This repository starts as a Kiro starter kit.** Application source is meant to be generated in [Kiro](https://kiro.dev) from the steering files and the DealWalk spec. If you only see `.kiro/`, `SETUP.md`, and this README, open the folder in Kiro and follow `SETUP.md` before writing code by hand.

## Hybrid AI (required)

All end-user inference goes through [Firebase AI Logic](https://firebase.google.com/docs/ai-logic/hybrid/web/get-started):

- Room photo + notes → `PREFER_ON_DEVICE` (Gemini Nano 4 in Chrome when available)
- Rehab budget + offer memo, including an optional inspection PDF → `ONLY_IN_CLOUD`
- Every AI result shows an **On device** or **Cloud** badge from `response.inferenceSource`

## Contests

- **#BuildHybridAI 2026** — submit this app by **Monday, November 30, 2026, 2:00pm PT**. https://firebasehybridaihackathon.devpost.com/
- **Kiroween 2026** — after that deadline, clone this repo and extend it as **StitchWalk** (Frankenstein) by **Friday, December 4, 2026, 2:00pm PT**. Do not push post-deadline commits to the Hybrid submission repo. https://kiroween.devpost.com/

Personal project (Apache-2.0), not a Mault product. Keep `/.kiro` committed (do not gitignore it).

## Setup

Follow **[SETUP.md](./SETUP.md)** end to end. Primary development machine: Jeff's **Windows PC with an 8GB+ GPU**. The Intel iMac is the fallback.

After Kiro scaffolds the app, typical scripts will be:

```bash
npm install
npm run dev
npm run lint
npm run build
```

Use **Google Chrome** (not Edge) with Gemini Nano enabled. See SETUP.md for flags and `chrome://on-device-internals`.

## Repository layout

- `.kiro/steering/` — product, stack, and structure for Kiro
- `.kiro/specs/dealwalk/` — requirements (EARS), design, and tasks
- `.kiro/hooks/` — lint on TypeScript save; README hint when specs change
- `LICENSE` — Apache License 2.0

## License

Copyright 2026 Jeff Milam. Licensed under the Apache License, Version 2.0. See [LICENSE](./LICENSE).
