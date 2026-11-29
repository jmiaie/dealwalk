---
inclusion: always
---

# DealWalk — project structure

This repository starts as a Kiro starter kit (steering, specs, hooks, license, and setup docs). After Jeff opens it in Kiro, generate the Vite + React + TypeScript app **in this same root** so `/.kiro` stays at the repository root. Do not nest the app in a way that moves `.kiro` out of the GitHub repo root, and do not create a second Git repo inside this folder.

## Expected layout after scaffolding

```
/
  .kiro/                  # committed: steering, specs, hooks
  .gitignore              # must NOT ignore .kiro
  .gitattributes          # LF line endings (Windows + macOS)
  LICENSE                 # Apache-2.0, must stay at repo root
  README.md
  SETUP.md
  scripts/lint-on-save.cjs
  index.html
  package.json
  vite.config.ts
  tsconfig.json
  tsconfig.app.json
  firebase.json
  .env.example
  public/
  src/
    main.tsx
    App.tsx
    index.css
    firebase/
      app.ts              # initializeApp, App Check, getAI
      ai.ts               # generative model instances and modes
      auth.ts
      firestore.ts
      remoteConfig.ts
    domain/
      types.ts            # Property, Room, PunchItem, Memo, InferenceSource
      redaction.ts
      schemas.ts          # structured-output JSON schemas
    features/
      properties/
      walk/
      memo/
    components/
      InferenceBadge.tsx  # required on every AI result
      ModelStatus.tsx     # downloading / available / unavailable
    pages/ or equivalent route files
    assets/               # only anonymized demo images, no real client photos
```

Adjust names slightly if Vite's template differs, but keep Firebase initialization, domain types, and feature folders easy to find.

## Naming and conventions

- TypeScript: named exports preferred; React components in PascalCase files (`InferenceBadge.tsx`).
- Hooks and utilities: camelCase (`usePropertyWalk.ts`, `formatRehabRange.ts`).
- Firestore collections: lowercase plural (`users`, `properties`, `rooms`).
- Inference source union: `'ON_DEVICE' | 'IN_CLOUD'` matching the SDK, displayed as **On device** / **Cloud**.
- Imports: use the `@/` alias (configure in Vite + tsconfig) or relative imports consistently; do not mix both styles in new files.
- Keep Firebase side-effect initialization in `src/firebase/app.ts` and import it once from `main.tsx`.

## Architectural rules

- One visible **InferenceBadge** on every generated card, list, budget, and memo. Do not hide the source in the console.
- Feature modules should not call `getGenerativeModel` ad hoc in random components. Centralize model construction in `src/firebase/ai.ts` so modes stay auditable for judges and the README.
- Structured on-device output should be parsed into typed domain objects. If parsing fails, show an error state; do not silently invent punch items.
- Client-only Firebase usage is expected (no Cloud Functions required for the Hybrid slice).
- When adding files, update README run instructions only if a judge would need the new step.

## What not to do

- Do not delete, gitignore, or relocate `.kiro/`.
- Do not overwrite steering or specs unless Jeff asks.
- Do not add a monorepo, Next.js, or a backend folder "for later" during the six-day Hybrid build.
- Do not commit `dist/`, `node_modules/`, or secrets.
