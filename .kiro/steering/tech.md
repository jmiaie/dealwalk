---
inclusion: always
---

# DealWalk — technology stack

When generating or modifying code, use this stack. Do not introduce a different framework, language, or model provider unless Jeff explicitly asks.

## Application

- **Bundler / UI:** Vite + React + TypeScript. Use the official Vite React TypeScript template when scaffolding (`npm create vite@latest` with the React + TypeScript preset, in this repo root or as agreed in chat — do not create a nested surprise repo).
- **Node:** Current Node.js LTS (20 or 22). Jeff's primary machine is Windows; keep scripts and tooling cross-platform (no Bash-only npm scripts).
- **Lint / format:** ESLint (Vite-compatible flat config) and TypeScript `strict`. Add a `lint` script in package.json so `.kiro/hooks` can run `node scripts/lint-on-save.cjs`.
- **Tests:** Vitest for unit tests of pure logic (inference-mode helpers, redaction, structured-output parsers). Do not block the happy path on a large test suite.
- **License:** Apache-2.0 (already in `/LICENSE`). Keep the license file at the repo root so GitHub can detect it in About.

## Firebase and AI (required)

- **Firebase JS SDK** v12.5.0 or later (prefer current v13+). Hybrid inference requires v12.5.0+.
- **Firebase AI Logic** is the only runtime model interface. All end-user inference must go through Firebase AI Logic. Do not call the Gemini API, Vertex, OpenAI, Anthropic, or any other model provider directly from the app.
- **Gemini API provider:** Gemini Developer API (no-cost path). Do not require the Agent Platform / Vertex billing path.
- **Hybrid modes** (create a separate `GenerativeModel` instance per feature):
  - Room photo + short notes analysis: `InferenceMode.PREFER_ON_DEVICE` (image + text, structured JSON). On-device supports JPEG/PNG only; single-turn only.
  - Optional redaction of PII before a cloud call: `InferenceMode.PREFER_ON_DEVICE` or `ONLY_ON_DEVICE`.
  - Rehab budget + offer memo, including inspection PDFs: `InferenceMode.ONLY_IN_CLOUD` (PDFs, long context, and multi-item synthesis are not supported on-device).
- **Cloud model:** Default fallback in recent SDKs is `gemini-3.5-flash-lite`. Prefer a current free-tier text model (`gemini-3.5-flash-lite` or `gemini-3.8-flash`). Do not use deprecated Gemini 2.5 models.
- After a user gesture, call `initializeDeviceModel()` before the first on-device `generateContent()`.
- Read `result.response.inferenceSource` (`ON_DEVICE` or `IN_CLOUD`) and show it as a badge on **every** AI result.
- **Firebase App Check is required.** Use the App Check debug provider on localhost only (register the debug token in the Firebase console; never commit it). For the hosted demo, use reCAPTCHA Enterprise. Never add `localhost` to allowed reCAPTCHA domains.
- **Also use:** Firebase Authentication (anonymous and/or Google sign-in), Cloud Firestore, Remote Config (prompt templates and escalation thresholds such as "send to cloud if rooms or notes exceed N"), and Firebase Hosting for the public demo URL.

Official docs to follow:

- https://firebase.google.com/docs/ai-logic/hybrid/web/get-started
- https://firebase.google.com/docs/ai-logic/hybrid/web/configuration-options
- https://firebase.google.com/docs/ai-logic/app-check
- https://firebase.google.com/docs/ai-logic/production-checklist

## On-device limits (do not fight these)

On-device via Chrome Prompt API / Gemini Nano 4 supports only single-turn text generation, including:

- Text-only input
- Text + JPEG/PNG image input
- Structured output (JSON and enums)

Not on-device (fall back or use `ONLY_IN_CLOUD`): multi-turn chat, PDFs, audio, video, non-JPEG/PNG images, file URLs, function calling, grounding, and image generation. Stay on the Firebase free tier; do not depend on billing-required models (image generation, TTS, Live API).

## Configuration and secrets

- Firebase web config may live in source only if it is the standard public client config (apiKey, authDomain, projectId, appId). Treat App Check debug tokens, service account keys, and `.env` files as secrets.
- Provide `.env.example` with empty placeholders. List `.env` in `.gitignore` (already present).
- No production secrets, PII, or live client deal data in the repo, README, or test fixtures. Use synthetic or fully anonymized demo properties.

## Development tools

- Generate and edit application code **in Kiro** (IDE on the primary Windows PC, optionally CLI). This starter kit exists so Kiroween can evidence Kiro use after October 30, 2026.
- Firebase agent skills and the Firebase MCP server are allowed once Jeff enables them in Kiro. They do not replace Firebase AI Logic at runtime.
- Do not add dependencies casually. Prefer the Firebase JS SDK, React, and Vite. Ask before adding UI kits or large graph libraries.

## Target browsers and machines

- Demo and primary development: **Google Chrome on Windows** (Jeff's Windows PC with an 8GB+ GPU and 16GB+ RAM). Chrome 139+ is required for on-device Nano.
- Fallback: Chrome on the Intel iMac if the Windows Nano path fails.
- Do not rely on Edge, Firefox, Safari, Chrome for Android, or Chrome for iOS for on-device inference.
