# DealWalk setup checklist

## Remaining steps for this build

The app is already in this repository. These steps need your Google login. Stay on the **Spark** plan and the **Gemini Developer API** free tier. Do not enable billing, and do not turn on a Blaze plan.

1. Create a Firebase project at https://console.firebase.google.com/. Analytics is optional.
2. Open **AI Services → AI Logic → Get started** and choose **Gemini Developer API**. Do not choose Vertex or Agent Platform.
3. Register a **Web** app. Copy `.env.example` to `.env` and fill in the public web config before you build. Vite bakes those values into the Hosting bundle, so a later edit to `.env` needs another `npm run build` before deploy. Do not commit `.env`, debug tokens, or service account keys.
4. App Check is required.
   - Localhost: run `npm run dev`, open the app in Chrome, and copy the debug token printed in the console. In Firebase, open **App Check → your web app → Manage debug tokens** and paste it. Never commit that token. Do not add `localhost` to reCAPTCHA domains.
   - Hosted site: create a score-based **reCAPTCHA Enterprise** key for the Hosting domain only, register that provider on the web app, and set `VITE_RECAPTCHA_ENTERPRISE_SITE_KEY` in `.env`.
5. Enable **Authentication → Anonymous**. The hosted app signs a judge in as a guest. Google sign-in is not used. Add `localhost` and, after deploy, the Hosting domain to authorized domains.
6. Create a **Cloud Firestore** database. Then, from this folder:

```bash
npm install
npm install -g firebase-tools
firebase login
firebase use --add
npm run build
firebase deploy --only hosting,firestore
```

`firebase use --add` replaces the placeholder in `.firebaserc`. `firestore.rules` lets each signed-in user read and write only their own walks. Hosting serves the `dist` folder.

7. Remote Config is optional. If you add it, the keys are `roomAnalysisPrompt`, `memoPrompt`, `cloudAfterRoomCount` (default 6), and `cloudAfterNoteChars` (default 1200). Built-in defaults are used when a fetch does not return a value.
8. For an on-device demo, use desktop Chrome 139 or newer, enable **Gemma 4 for Built-in AI** and the Prompt API multimodal flag, and confirm the model at `chrome://on-device-internals`. The README has the flag names. If Nano is missing or still downloading, room analysis returns immediately in the cloud and the badge says **Cloud**. It does not wait out the download.

After the site is live, a judge can open it, choose **Continue as guest**, click **Load sample walk**, analyze both rooms, and write the memo with redaction on. That path uses the free tier.

The sections below are the original machine checklist (Kiro, Devpost, Chrome, Windows). Do not implement StitchWalk in this repository.

---

Follow this on **Jeff's machines**. This kit is meant to be opened in Kiro, which should generate the application code. Do not paste the app together in some other editor first — Kiroween requires evidenced Kiro use for work after October 30, 2026, and a committed `/.kiro` directory.

Times below are **Pacific Time (America/Los_Angeles)**.

| Contest | Deadline | Official site |
| --- | --- | --- |
| #BuildHybridAI 2026 | Monday, Nov 30, 2026, 2:00pm PT | https://firebasehybridaihackathon.devpost.com/ |
| Kiroween 2026 (StitchWalk, Frankenstein) | Friday, Dec 4, 2026, 2:00pm PT | https://kiroween.devpost.com/ |

Entry is free for both. Solo is allowed. No one else should register or create accounts for you.

---

## Top 3 actions today (Tuesday, Nov 24, 2026)

Do these first, on the **8GB-GPU Windows PC**, before writing product features:

1. **Install Kiro and sign in** on the 8GB-GPU Windows PC ([installation docs](https://kiro.dev/docs/getting-started/installation/), [downloads](https://kiro.dev/downloads/)). Create the Kiro account if you do not have one ([app.kiro.dev](https://app.kiro.dev)). Note your Kiro user ID (linked from the [Kiroween Credits page](https://kiroween.devpost.com/details/credit-info)).
2. **Register on both Devpost sites**, then **request the 4,000 Kiro credits today or by Wednesday, Nov 25**. Official request cutoff is Tuesday, Dec 1, 12:00pm PT, but review can take 48 **business** hours plus an ID check, and Thursday is Thanksgiving. Start here: [Kiroween Credits](https://kiroween.devpost.com/details/credit-info) and [Resources](https://kiroween.devpost.com/resources). Set your Devpost profile name to match your government ID exactly before the ID check.
3. **Enable Gemini Nano in Chrome on the 8GB-GPU Windows PC**, confirm it at `chrome://on-device-internals`, and start the model download (22 GB free disk, unmetered network). This is the on-device demo path for #BuildHybridAI. Then open this folder in Kiro and run the first prompts in [First Kiro prompts](#first-kiro-prompts).

---

## Which machine to use

**Primary development and demo machine: the Windows PC with an 8GB+ GPU and 16GB+ RAM.** Chrome's on-device model can run on a GPU with **strictly more than 4 GB VRAM**, or on CPU if you have **16 GB RAM and 4+ CPU cores**. The 8GB-class GPU is the comfortable GPU path (faster, more reliable for a three-minute demo). Do the Kiro install, Nano download, daily build, and Hybrid video on this PC.

**Do not make the 4GB-GPU Windows PC the primary.** Chrome's GPU requirement is *strictly more than* 4 GB VRAM, so a 4 GB card may not qualify for GPU inference. If that machine also has 16 GB+ RAM and 4+ cores, CPU inference can still work as a backup, but you already have a better box.

**Fallback: the Intel iMac.** Kiro IDE officially supports macOS on Intel as well as Apple Silicon. Chrome Nano on macOS 13+ can run on CPU if the iMac has 16 GB RAM and 4+ cores (or a GPU with more than 4 GB VRAM). Use the iMac if the 8GB Windows PC cannot download or run Nano, or if you need a second machine to finish work. You can also smoke-test Nano on the iMac later; you do not have to finish that test before starting on Windows.

Test Nano on the primary Windows PC today. Optionally confirm the iMac (and only if needed, the 4GB PC) as backups.

---

## 1. Prerequisites on the primary Windows PC

- **Windows 10 or 11** (x64 or ARM64).
- **Google Chrome**, not Edge, not Firefox. Update at `chrome://settings/help`. You need **Chrome 139 or later** (current stable is fine).
- **Git for Windows:** https://git-scm.com/download/win — leave the installer option to add Git to PATH. This repo includes a `.gitattributes` file that forces **LF** line endings so Windows and the iMac do not fight. In this repo it is safest to run: `git config core.autocrlf false`.
- **Node.js LTS (20 or 22):** https://nodejs.org — use the Windows installer and check “Add to PATH.” In a **new** PowerShell window, confirm `node -v` and `npm -v`.
- **A Google account** you will use for Firebase (and optionally to sign in to Kiro and Devpost).
- **A personal GitHub account** (not a Mault org) for a public repo.
- About **22 GB free** on the drive that holds your Chrome profile (often `C:`) for the Nano download, plus room for `node_modules`.

Optional but useful: [Firebase CLI](https://firebase.google.com/docs/cli) later via `npm install -g firebase-tools`.

### Intel iMac fallback (only if you need it)

- macOS 13 Ventura or later, 22 GB free on the Chrome-profile volume, Chrome 139+.
- Git and Node LTS (Homebrew or the official Node installer).
- Download the **Intel** Kiro IDE build (DMG or PKG), not Apple Silicon, from https://kiro.dev/downloads/.

---

## 2. Install Kiro (Windows first)

Official requirements: Kiro IDE supports Windows 10/11 on x64 or ARM64, and macOS on Intel and Apple Silicon. Docs: https://kiro.dev/docs/getting-started/installation/

1. Go to https://kiro.dev/downloads/.
2. Download the **Windows** IDE installer (x64 User installer is the usual choice on a home PC; use ARM64 only on ARM Windows). There is also a System installer if you prefer.
3. Run the installer and open Kiro.
4. Sign in with Google, GitHub, AWS Builder ID, or organization identity. You do not need an AWS account to use Kiro. Use one identity consistently — credits redeem to **the account you are signed into**, and Google vs GitHub vs Builder ID are different Kiro accounts even with the same email.
5. Optional: import VS Code settings. Or install the Kiro extension in VS Code 1.145+ if you would rather stay in VS Code; the `.kiro` folder is shared.
6. Optional: install Kiro CLI for Windows from the same downloads page if you want a second surface to mention in the Kiroween write-up.
7. Open this starter folder: **File > Open Folder**, or `kiro .` from the project directory in PowerShell.

If you later install on the iMac, repeat with the **Intel** DMG/PKG and sign in to the **same** Kiro account.

---

## 3. Register on both Devposts

1. **#BuildHybridAI:** https://firebasehybridaihackathon.devpost.com/ — join / register (free, solo OK). Official rules: https://firebasehybridaihackathon.devpost.com/rules
2. **Kiroween:** https://kiroween.devpost.com/ — join / register (required before credit approval). Rules: https://kiroween.devpost.com/rules — FAQs: https://kiroween.devpost.com/details/faqs
3. Before the credit ID check, set your Devpost **profile name to match your government ID exactly** (including middle names; no nickname). This is the most common reason checks fail. You can change the display name back after the credit code arrives. Settings are on Devpost under Profile.

---

## 4. Request 4,000 Kiro credits (do by Wednesday, Nov 25)

Credits are optional to enter, but you will want them for a week of Kiro use. This is a **one-time 4,000-credit** grant. Details: https://kiroween.devpost.com/details/credit-info

1. Create / confirm your Kiro account at https://app.kiro.dev and copy your **Kiro user ID** (instructions are linked from the Credits and Resources pages). If you use AWS, you may use that AWS account ID instead — it must be the ID for the Kiro account you will actually use.
2. Confirm you are registered for Kiroween. Unregistered requests are not approved.
3. Open the credit request form from the [Resources](https://kiroween.devpost.com/resources) or [Credits](https://kiroween.devpost.com/details/credit-info) tab (“Request your Kiro credits here”).
4. Use the **same email as Devpost**, your Devpost profile URL, and your Kiro user ID. In the project description, name the category **Frankenstein** and write two or three sentences, for example: *StitchWalk is a field bid-walk copilot that stitches handwritten notes, photos, and public parcel records into a scope, rough budget, and investor memo. It extends DealWalk, a Chrome app that analyzes rooms on-device with Firebase AI Logic and writes the memo in the cloud.* You may change the idea later; eligibility is not tied to the exact blurb.
5. Submit **today or Wednesday, Nov 25**, not December 1. Official cutoff is Tuesday, Dec 1, 2026, 12:00pm PT. Review is within 48 business hours; Thanksgiving (Thu Nov 26) can slow that down.
6. Complete the **ID check** when Devpost Credits emails you (`credits@devpost.com`, subject like “Next step for your Kiroween 2026 credit request, identity verification”). Didit runs it: government photo ID + live selfie, on your phone, in good light. Student or work badges are not accepted. You get three attempts. Check spam.
7. After the check is approved, you should get a code email (“Your Kiro Credits for Kiroween 2026”) within about three business days. **Sign into the intended Kiro account first**, then open the redeem link. Credits are not transferable. Redeem by Friday, Dec 4, 2026. Redeemed credits expire Thursday, Dec 31, 2026, 11:59pm PT. Look for a `kiroween` prefix on the usage dashboard at https://app.kiro.dev/signin.
8. You can start building on any existing Kiro plan while you wait. You can also submit without credits.

Skip the separate #BuildHybridAI Google Account Quota form unless you later decide you need image generation or TTS. The lean DealWalk plan stays on free-tier text + on-device image **understanding**. That Hybrid quota window (Sprint 3) closes Wednesday, Nov 25, 10:00am PT if you change your mind.

---

## 5. Enable Chrome Gemini Nano (primary Windows PC)

Official hardware and API notes: https://developer.chrome.com/docs/ai/prompt-api  
Firebase hybrid web guide: https://firebase.google.com/docs/ai-logic/hybrid/web/get-started

On the **8GB-GPU Windows PC**, in **Google Chrome**:

1. Confirm Windows 10/11, Chrome 139+, **more than 4 GB GPU VRAM** (you have 8GB+), and **at least 22 GB free** on the volume that contains the Chrome profile. An unmetered network (normal Wi-Fi or Ethernet) is required for the first model download only.
2. Open `chrome://flags/#prompt-api-for-gemini-nano-multimodal-input` and set it to **Enabled**.
3. Open `chrome://flags`, search for **Gemma 4 for Built-in AI**, and **Enable** it (this is what the #BuildHybridAI FAQ asks for, in addition to the Firebase flag above).
4. Restart Chrome.
5. Open `chrome://on-device-internals` and confirm the on-device model is present or downloading. Let the download finish before you film a demo. If storage later falls below about 10 GB, Chrome may delete the model and you will have to download again.
6. Optional: in DevTools on a test page, `await LanguageModel.availability()` should not stay `unavailable` once the model is ready (pass the same options you will use at runtime).

**Intel iMac fallback:** same Chrome flags and `chrome://on-device-internals` check. Requirements: macOS 13+, Chrome 139+, 22 GB free, and either GPU VRAM > 4 GB or **16 GB RAM + 4 CPU cores** (CPU inference is supported; it may be slower than the 8GB Windows GPU). Download the model ahead of time if this machine might be used for the video.

**4GB-GPU Windows PC:** only a backup. GPU acceleration may not qualify (need *more than* 4 GB VRAM). CPU inference can work with 16 GB+ RAM and 4+ cores. Do not count on this box for the recorded on-device demo if the 8GB PC works.

On-device Nano for this hackathon is **Chrome desktop only**. Chrome on Android or iOS does not count. Edge is not a substitute even if it is Chromium-based.

---

## 6. Firebase project

Do this with your Google account (personal, not a work account that would imply Mault ownership).

1. Create a project in the [Firebase console](https://console.firebase.google.com/).
2. Open **AI Services > AI Logic**, start the guided setup, and choose the **Gemini Developer API** (no-cost path). Docs: https://firebase.google.com/docs/ai-logic/hybrid/web/get-started
3. Register a **Web** app and copy the public Firebase web config into `.env` locally later (Kiro can do this). Only the standard client config belongs in a public repo; never service account keys.
4. **App Check is required** for AI Logic. Docs: https://firebase.google.com/docs/ai-logic/app-check
   - Localhost: App Check **debug** provider. Register the debug token in the console. **Never commit the token** or add `localhost` to allowed reCAPTCHA domains.
   - Hosted demo: **reCAPTCHA Enterprise** on the Firebase Hosting domain.
5. Enable **Authentication** (anonymous and/or Google), **Cloud Firestore**, **Remote Config**, and (when you deploy) **Firebase Hosting**. Storage is optional if you need it for room photos.
6. Production checklist: https://firebase.google.com/docs/ai-logic/production-checklist

---

## 7. GitHub and YouTube

- Create a **new public repository on your personal GitHub account** (Kiroween accepts GitHub only; Hybrid also allows GitLab, but one GitHub repo keeps the dual path simple). You do not need to put the URL on a résumé.
- Apache-2.0 license file is already at the repo root so GitHub can detect it in About. Keep it there.
- Push **including `.kiro/`**. Confirm `.gitignore` does not ignore `.kiro`.
- Do not put secrets in the repo.
- A **public YouTube** video (≤ 3 minutes, English or English subtitles) is required for each contest. Upload the Hybrid video on **Sunday, Nov 29**, not Monday, because processing can take hours. Record a new Kiroween video in the Dec 1–4 window.

---

## 8. First Kiro prompts

After the Nano download is at least started, the Firebase project exists, and this folder is open in Kiro on the 8GB-GPU Windows PC:

1. In the Kiro panel, confirm **Steering** lists `product.md`, `tech.md`, and `structure.md`. Do **not** click “Generate Steering Docs” in a way that overwrites these files unless you have a backup. The kit already provides foundation steering.
2. Confirm **Specs** can see `dealwalk` (`.kiro/specs/dealwalk/`). If the panel does not list a hand-authored spec, just refer to the folder in chat — the files are still the source of truth.
3. Confirm **Agent Hooks** shows the two JSON hooks (lint on save, README update on spec change). They activate with the session; lint no-ops until the app is scaffolded.

**Prompt A — review, do not overwrite:**

> Read `.kiro/steering/product.md`, `tech.md`, and `structure.md`, and the spec in `.kiro/specs/dealwalk/` (requirements.md, design.md, tasks.md). Summarize the product, the hybrid inference rules, and task 1. Do not modify steering or specs unless I ask. Do not generate application source yet.

**Prompt B — hybrid spike after you have Firebase config (still in Kiro):**

> Follow task 2 in `.kiro/specs/dealwalk/tasks.md`. First scaffold the Vite + React + TypeScript app in this same repository root (task 1) without moving or deleting `/.kiro` or `LICENSE`. Then add a minimal page: after a button click, call `initializeDeviceModel()`, run one `PREFER_ON_DEVICE` structured request and one `ONLY_IN_CLOUD` request through Firebase AI Logic, and show an On device / Cloud badge from `response.inferenceSource`. Use the Firebase web config I will paste. Do not commit secrets or App Check debug tokens.

**Prompt C — build the product:**

> Implement `.kiro/specs/dealwalk/tasks.md` in order, starting at the first incomplete task. Stay inside the spec. Every AI result needs an On device or Cloud badge. Do not implement StitchWalk or load `#stitchwalk-extension` until I say the Hybrid repo has been submitted and cloned.

Paste Firebase client config in chat or a local `.env` that stays uncommitted. If Nano is not ready, you can still scaffold, but do not film the Hybrid video until an **On device** badge appears on the 8GB Windows PC.

---

## 9. Day-by-day schedule (Nov 24–Dec 4, Pacific Time)

### Tuesday, Nov 24 (today)

- Top 3 actions above: Kiro on the 8GB-GPU Windows PC, both Devpost registrations, credit request, Chrome Nano download started.
- Open this kit in Kiro; run Prompt A. Optionally start Prompt B if Firebase is already created.
- #BuildHybridAI remains the build priority through Nov 30.

### Wednesday, Nov 25

- Finish credit request + ID check if not done. (Hybrid Google Quota is only if you opted into image gen/TTS, due 10:00am PT.)
- Firebase project + App Check debug token on localhost.
- In Kiro: tasks 1–2 (scaffold + hello hybrid). Confirm an **On device** result on the 8GB Windows PC before heavy feature work.
- Public GitHub repo created; first push includes `.kiro`.

### Thursday, Nov 26 (Thanksgiving — keep the slice small)

- Tasks 3–6 as far as energy allows: types, properties, rooms, on-device punch list + badges + model status.

### Friday, Nov 27

- Tasks 7–8: cloud memo + optional PDF + redaction preview.
- Auth + Firestore persistence wired through the happy path.

### Saturday, Nov 28

- Task 9–10: polish, Remote Config, Firebase Hosting, production App Check (reCAPTCHA Enterprise).
- README run instructions. Bug-bash the demo script on the 8GB Windows PC.

### Sunday, Nov 29

- Record the #BuildHybridAI demo (≤ 3:00). First 30 seconds: who it is for, the problem, how hybrid AI Logic makes it work. Show an **On device** punch list, then a **Cloud** memo. Upload to YouTube **today**.
- Save a Devpost **draft** (repo, hosted URL, video, platform = Web/Chrome, description of AI Logic usage, features, value proposition). Freeze features; fix only demo-breaking bugs.

### Monday, Nov 30

- Recheck hosted demo, license visible on GitHub, `.kiro` present, video public, no secrets.
- **Submit #BuildHybridAI several hours before 2:00pm PT.** Deadline is fixed. Later commits on that repo are not evaluated.
- **Clone immediately into a new GitHub repo** (new origin) for StitchWalk. Leave the Hybrid submission repo untouched. In the clone, you may type `#stitchwalk-extension` in Kiro and follow `.kiro/steering/stitchwalk-extension.md`.

### Tuesday, Dec 1

- Credit request cutoff is 12:00pm PT if you still have not filed (too late to rely on 48 business-hour review).
- On the **clone**, lock StitchWalk scope: one demo property, handwriting/photo extraction with citations, parcel stitch + fixture fallback, memo. Author any extra Kiro specs/hooks/MCP first, then implement the happy path. Disclose Nov 11–30 DealWalk work on the Kiroween form later.

### Wednesday, Dec 2

- Finish a judge-runnable StitchWalk loop. Add MCP / custom agents if the core works. Deploy the live URL (Kiroween **requires** a working URL).

### Thursday, Dec 3

- Harden the demo, README, and **Kiro usage write-up** (specs, steering, hooks, plus whatever else you actually used).
- Record and upload a **new** YouTube video (see the Kiroween plan for the beat sheet). Publish the Bonus Blog (mention Kiroween 2026) and Social Blitz post (`#KiroweenHackathon26` at the **beginning**).
- Start the Kiroween Devpost draft: category **Frankenstein**, repo, live URL, description, video, bonuses.

### Friday, Dec 4

- Morning buffer: live URL, `/.kiro` not gitignored, license detected, credit code redeemed if it is still sitting in email.
- **Submit Kiroween by noon PT**, not 2:00pm. Deadline is Friday, Dec 4, 2026, 2:00pm PT sharp.

---

## 10. Windows-specific gotchas

- **Use PowerShell or Windows Terminal**, not WSL, for the daily build if the demo must run in **Windows Chrome**. Nano lives in the Windows Chrome profile, not in a Linux browser inside WSL.
- **Do not demo in Edge.** Use Chrome.
- **Node must be on PATH** in the same terminal you use with Kiro. After installing Node, restart Kiro and the terminal.
- **npm.ps1 execution policy:** if PowerShell says running scripts is disabled, either `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` or invoke `npm.cmd`. The included hook runs `node scripts/lint-on-save.cjs`, which avoids Bash and `npm` profile scripts.
- **Line endings:** `.gitattributes` sets `eol=lf`. Set `git config core.autocrlf false` in this repo so Git for Windows does not flip files to CRLF and dirty every commit on the iMac later.
- **Long paths:** if clones fail deep in `node_modules`, run `git config --system core.longpaths true` (may need an elevated shell) or keep the repo near `C:\dev\dealwalk` rather than a very long Documents path.
- **Spaces in the path:** avoid them if you can; some tooling is sloppy with spaces.
- **Windows Defender** can slow the first `npm install`; that is normal.
- **Firebase emulators** are optional; if you use them, you need Java. The lean plan uses a real Firebase project instead.
- Hook `command` fields in `.kiro/hooks` are written to run on both Windows and macOS (`node ...`). Do not replace them with `test -f` or bash-only one-liners.
- If you copy the repo to the iMac, use Git (LF) rather than a USB copy that might change line endings.

---

## Official links (quick list)

| What | URL |
| --- | --- |
| #BuildHybridAI | https://firebasehybridaihackathon.devpost.com/ |
| Hybrid rules / FAQs / resources | https://firebasehybridaihackathon.devpost.com/rules · https://firebasehybridaihackathon.devpost.com/details/faqs · https://firebasehybridaihackathon.devpost.com/resources |
| Hybrid web get-started | https://firebase.google.com/docs/ai-logic/hybrid/web/get-started |
| Hybrid config / App Check / production checklist | https://firebase.google.com/docs/ai-logic/hybrid/web/configuration-options · https://firebase.google.com/docs/ai-logic/app-check · https://firebase.google.com/docs/ai-logic/production-checklist |
| Chrome Prompt API / hardware | https://developer.chrome.com/docs/ai/prompt-api |
| Kiroween | https://kiroween.devpost.com/ |
| Kiroween credits / resources | https://kiroween.devpost.com/details/credit-info · https://kiroween.devpost.com/resources |
| Kiro install / downloads | https://kiro.dev/docs/getting-started/installation/ · https://kiro.dev/downloads/ |
| Kiro steering / specs / hooks | https://kiro.dev/docs/steering/ · https://kiro.dev/docs/specs/ · https://kiro.dev/docs/hooks/ |
| Kiro sign-in | https://app.kiro.dev |
| Firebase console | https://console.firebase.google.com/ |
