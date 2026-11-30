# DealWalk — Windows PC Setup Guide (Nimo)

A beginner-friendly, step-by-step setup guide for Jeff’s **Nimo Windows laptop** (AMD Ryzen 5 3501U, Radeon Vega 8 integrated graphics, 32 GB RAM). Do this work in **PowerShell** on Windows, not in WSL, unless a step explicitly says otherwise.

**Written:** Friday, November 27, 2026 (Sections 4 and 5 revised Saturday, November 28, for the clone flow) (America/Phoenix, UTC-7)  
**Machine:** Nimo laptop — Ryzen 5 3501U, Vega 8 iGPU, 32 GB RAM (primary DealWalk machine). Windows reports about 1 GB adapter RAM for the iGPU, not a discrete 8 GB card.  
**Deadline:** #BuildHybridAI 2026 is due **Monday, November 30, 2026, 2:00pm Pacific Time** (that is **3:00pm Arizona time**). The deadline is fixed.  
**Official contest page:** https://firebasehybridaihackathon.devpost.com/

This guide is based on the DealWalk starter kit (`SETUP.md`), the #BuildHybridAI plan, and the DealWalk Build Notes doc in this Drive folder. It does **not** create accounts or submit the hackathon entry for you. The GitHub repo (`jmiaie/dealwalk`) already exists, so you clone it. You will still create the Firebase project yourself unless it has already been created for you.

**PowerShell vs WSL:** Use **Windows PowerShell** (or Windows Terminal) and **Windows Google Chrome** for everything in this guide. You installed WSL2 Ubuntu on November 26, and it is fine to keep, but do **not** develop DealWalk inside WSL. Gemini Nano runs only in **desktop Chrome on Windows**, not in a Linux browser. Kiro, OBS, Git, Node, and Firebase CLI should all run on Windows so paths and the Chrome profile stay consistent. If you ever want to peek at the repo from Ubuntu, you can, but keep the project on the Windows drive (`C:\dev\dealwalk`, the clone of `jmiaie/dealwalk`) and do installs with Windows `npm`, not Linux `npm`.

**Sign-in to use:** `jeffrey.milam@gmail.com` for Google, Firebase, and Kiro. Use your **personal** GitHub account `jmiaie` (not a work/Mault org).

---

## Where you should be by tonight

Updated Saturday night. You have until Monday 3:00pm Arizona time. Aim to finish **Sections 1–5** (tools, Chrome Nano download started, Firebase, clone `jmiaie/dealwalk`, open it in Kiro, `npm install`, `.env.local`). There is no app code on `main` yet. Tonight: tools, Chrome Nano download, Firebase, clone, open in Kiro, Prompt A. Then Kiro builds the app (Prompts B and C). Sunday is for running it, Hosting, and recording clips. Monday morning is submit early, then clone for StitchWalk.

---

## Section 1 — Prerequisites

Do these on the Nimo laptop, in order. After each subsection, run the **Verify** command and only continue if it looks right.

### 1.1 Open PowerShell

1. Press **Windows**, type `PowerShell`, and open **Windows PowerShell** or **Terminal**.
2. If a script error appears later, you can allow local scripts for your user only (this does not require admin):

```powershell
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
```

**Verify:**

```powershell
Get-ExecutionPolicy -Scope CurrentUser
```

You want `RemoteSigned` or `Unrestricted`. If it still says `Restricted`, run the `Set-ExecutionPolicy` command again.

### 1.2 Windows Update

1. Open **Settings → Windows Update**.
2. Click **Check for updates** and install anything pending. Restart if Windows asks.

**Verify:** Settings → Windows Update shows that you are up to date (or that a restart is the only remaining step). You do not need the very latest optional preview updates.

### 1.3 Confirm RAM, GPU, and the GPU driver

Nimo has **32 GB RAM** and **4 CPU cores / 8 threads**, which meets Chrome’s **CPU fallback** rule (16 GB RAM or more and 4 CPU cores or more). Its GPU is the **AMD Radeon Vega 8** built into the Ryzen 5 3501U. Windows reports about 1 GB of adapter RAM, so do **not** expect the discrete-GPU path (that needs strictly more than 4 GB of VRAM). Chrome should download the **CPU** build of Gemini Nano. On-device still counts. It will be slower than a discrete GPU, so keep demo prompts short when you film.

In PowerShell:

```powershell
Get-CimInstance Win32_OperatingSystem | Select-Object Caption, Version, @{N='RAM_GB';E={[math]::Round($_.TotalVisibleMemorySize/1MB,1)}}
Get-CimInstance Win32_VideoController | Select-Object Name, DriverVersion, DriverDate, @{N='AdapterRAM_GB';E={if ($_.AdapterRAM) {[math]::Round($_.AdapterRAM/1GB,1)} else {'n/a'}}}
```

`AdapterRAM` is sometimes reported wrong by Windows. Also check **Task Manager → Performance**: click the GPU and confirm **Dedicated GPU memory** is about 8 GB.

Update the driver from the GPU maker, not a random third-party “driver booster”:

- If Task Manager / the Name field shows **NVIDIA**: use [NVIDIA Drivers](https://www.nvidia.com/Download/index.aspx) or the GeForce / NVIDIA App.
- If it shows **AMD**: use [AMD Drivers](https://www.amd.com/en/support).
- If it shows **Intel Arc / Intel Graphics**: use [Intel Driver & Support Assistant](https://www.intel.com/content/www/us/en/support/detect.html).

**Verify:** Device Manager (**Win + X → Device Manager → Display adapters**) shows **AMD Radeon(TM) Vega 8 Graphics** with no yellow warning. Task Manager → Performance → GPU will not show 8 GB of dedicated memory. That is expected.

### 1.4 Free disk space (need at least 22 GB)

Chrome needs **at least 22 GB free** on the drive that holds your Chrome profile. That is usually `C:`. The model itself is smaller; 22 GB is the official free-space rule. If free space later falls below about 10 GB, Chrome may delete the model.

```powershell
Get-PSDrive -PSProvider FileSystem | Select-Object Name, @{N='FreeGB';E={[math]::Round($_.Free/1GB,1)}}, @{N='UsedGB';E={[math]::Round(($_.Used/1GB),1)}}
```

If `C:` is under 22 GB free, uninstall unused apps, empty Recycle Bin, or run **Settings → System → Storage → Temporary files**. Do not continue the Nano download until you have the space.

**Verify:** `C:` (or whichever drive contains `C:\Users\<you>\AppData\Local\Google\Chrome`) shows **22 GB or more free**.

### 1.5 Git for Windows

1. Download the installer: https://git-scm.com/download/win
2. Run it. Accept defaults, but make sure **Git from the command line and also from 3rd-party software** (PATH) is selected.
3. Close and reopen PowerShell, then:

```powershell
git --version
```

This repo should keep **LF** line endings (already set in `.gitattributes` in the starter kit). In each DealWalk repo, run:

```powershell
git config core.autocrlf false
```

**Verify:** `git --version` prints a version (for example `git version 2.x.x`).

### 1.6 Node.js LTS

1. Download the **LTS** Windows installer (20 or 22 is fine) from https://nodejs.org
2. Run it and check **Add to PATH**.
3. Close and reopen PowerShell:

```powershell
node -v
npm -v
```

**Verify:** Both commands print a version. If PowerShell says `npm.ps1 cannot be loaded`, go back to 1.1 and set `RemoteSigned`, or run `npm.cmd -v`.

### 1.7 VS Code (optional)

Kiro is the editor you will use to generate DealWalk. VS Code is optional if you already like it.

- Download: https://code.visualstudio.com
- There is also a Kiro extension for VS Code 1.145+, but the **Kiro IDE** (next step) is the most straightforward path.

**Verify (optional):** `code --version` works in a new PowerShell window, or VS Code opens from the Start menu.

### 1.8 Install Kiro and sign in with Google

1. Open https://kiro.dev/downloads/ and download the **Windows** IDE installer (x64 User installer on a typical Nimo laptop; use ARM64 only if this PC is ARM). Official requirements: Windows 10/11, x64 or ARM64. Docs: https://kiro.dev/docs/getting-started/installation/
2. Run the installer and launch **Kiro**.
3. Sign in with **Google** and the account **jeffrey.milam@gmail.com**. You do not need an AWS account. Use this same Google identity consistently. Google, GitHub, and AWS Builder ID are **different** Kiro accounts even with the same email, and credit codes redeem only to the account you are signed into.
4. Optional: skip importing VS Code settings if you want a clean Kiro setup.

### 1.9 Find your Kiro user ID

1. In a browser, sign in at https://app.kiro.dev with the **same** Google account.
2. Open the **usage dashboard** (from the account / usage area of app.kiro.dev). Official docs: https://kiro.dev/docs/billing/related-questions/
3. Your **User ID** is shown next to your email and sign-in method, with a copy icon. Copy it to a notes file if you still need it for the Kiroween credit form.

**Verify:**

- Kiro IDE shows you as signed in.
- The usage dashboard shows **jeffrey.milam@gmail.com** and a User ID you can copy.
- In PowerShell, this is optional but useful later:

```powershell
kiro --version
```

If `kiro` is not on PATH, that is OK — opening the Kiro app is enough.

---

## Section 2 — Chrome and Gemini Nano (on-device model)

DealWalk’s “On device” path uses Chrome’s **Prompt API** and Gemini Nano (Gemma 4 / Nano 4 for this hackathon). Use **Google Chrome**, not Edge, even though Edge is Chromium-based. Do not use Chrome inside WSL.

Nimo qualifies on hardware: **Windows 10 or 11**, **32 GB RAM and 4 CPU cores** (Chrome’s CPU path), and — once you finish 1.4 — at least **22 GB free**. Expect the CPU backend of Gemini Nano, not the GPU backend. Official hardware list (updated October 21, 2026): https://developer.chrome.com/docs/ai/prompt-api

Flag names have changed across Chrome versions. The steps below ask you to **search in `chrome://flags`** rather than blindly trusting one old URL.

### 2.1 Install or update Chrome

1. Prefer **current Chrome Stable**. Download or update from https://www.google.com/chrome/ and then open `chrome://settings/help`.
2. You need **Chrome 139 or later** (Firebase AI Logic on-device web requires desktop Chrome 139+). Current Stable should already be well above that.
3. Use **Chrome Dev or Canary** only if Stable is missing the Gemma 4 / Built-in AI flags or cannot download the model. Do not run Dev/Canary as your daily driver unless Stable fails.
   - Dev: https://www.google.com/chrome/dev/
   - Canary: https://www.google.com/chrome/canary/

**Verify:** `chrome://settings/help` shows a version **139 or higher**, and the browser name is Google Chrome (or Chrome Dev / Canary if you had to switch).

### 2.2 Enable the built-in AI flags

1. In Chrome, open `chrome://flags`.
2. Use the search box at the top and turn these **Enabled** if they appear (names vary by version):

   **Always search for these (hackathon + current Chrome):**

   | Search in chrome://flags | Typical flag ID | What it does |
   | --- | --- | --- |
   | `Gemma 4 for Built-in AI` | `#gemma4-for-built-in-ai` | #BuildHybridAI FAQ: enable this for Gemini Nano 4 / Gemma 4 in Chrome |
   | `Prompt API` | `#prompt-api` | Current name of the Prompt API flag on Chrome 151+ (often already on by default in Stable) |
   | `Prompt API multimodal` or `multimodal input` | `#prompt-api-for-gemini-nano-multimodal-input` (older) or `#prompt-api-multimodal-input` (newer) | Needed for room **photos** (JPEG/PNG). Firebase’s docs still list the longer name as of November 18, 2026 |

3. Check your version at `chrome://settings/help`, then use this map if a name is missing:

   - **Chrome 139–150:** you may still see `#prompt-api-for-gemini-nano` and `#prompt-api-for-gemini-nano-multimodal-input`. Enable those.
   - **Chrome 151–157:** `#prompt-api` replaced the old `#prompt-api-for-gemini-nano` name. Enable `#prompt-api`, the multimodal flag if listed, and **Gemma 4 for Built-in AI**.
   - **Chrome 158+ (community reports, not official Chrome docs):** the long `#prompt-api-for-gemini-nano-multimodal-input` ID may be **gone**. Enable `#prompt-api`, `#prompt-api-multimodal-input`, and `#gemma4-for-built-in-ai`. A `#built-in-ai-mtp` (multi-token prediction) flag is optional.
   - **Do not** look for “Enabled BypassPerfRequirement” / `#optimization-guide-on-device-model` on Chrome 154+. That old flag was removed. Your 32 GB RAM and 4 CPU cores already meet the published CPU hardware bar.

4. Click **Relaunch** (or close all Chrome windows, including system tray, and reopen).

**Verify:** After relaunch, `chrome://flags` still shows those flags **Enabled**, and Chrome version is unchanged.

### 2.3 Check the model and start the download

1. Open `chrome://on-device-internals`. This is the official place to see whether the built-in model is present, downloading, or missing, and how large it is.
2. Optional extra check: `chrome://components`. If you see an **Optimization Guide** / on-device model component, it should not be stuck at version `0.0.0.0`. If that entry is missing on a new Chrome, rely on `chrome://on-device-internals` — the components page is a legacy check and may not always list the model.
3. Stay on unmetered Wi-Fi or Ethernet for the first download (not a metered/cellular connection).
4. The model often starts downloading the first time a page calls the Prompt API. To kick it off now, continue to 2.4 rather than waiting until Sunday.

**Verify:** `chrome://on-device-internals` shows the model as available, downloading, or ready to download — not a hard error. Leave the laptop plugged in until a download finishes. This can take many minutes.

### 2.4 DevTools Prompt API test

Official Firebase steps: https://firebase.google.com/docs/ai-logic/hybrid/web/get-started

1. In Chrome, open a simple tab. `https://example.com` is fine. (Some checks are more reliable on a normal https page than on `chrome://` pages.)
2. Press **F12** (or **Ctrl + Shift + I**) and open the **Console**.
3. Run:

```javascript
await LanguageModel.availability();
```

4. You want one of: `available`, `downloadable`, or `downloading`.  
   - If you get `unavailable`, or `LanguageModel is not defined`, the flags, Chrome version, or hardware check is still wrong. Revisit 2.1–2.3. Do not use Edge.
   - If you get `downloadable`, start the download (Firebase’s documented command):

```javascript
await LanguageModel.create();
```

   If the console says the call was blocked because it was not a user gesture, paste this instead and then **click the page** once if needed, or wait and run `create()` from the first DealWalk “Analyze” button (that click is a valid gesture):

```javascript
const session = await LanguageModel.create({
  monitor(m) {
    m.addEventListener("downloadprogress", (e) => {
      console.log(`Downloaded ${Math.round(e.loaded * 100)}%`);
    });
  },
});
console.log("session ready");
```

5. When `availability()` is `available`, a quick text test (optional):

```javascript
const session = await LanguageModel.create();
console.log(await session.prompt("Reply with exactly: NANO_OK"));
```

You should see `NANO_OK` or a short confirmation. This proves Chrome’s on-device model works **before** Firebase is wired up.

**Verify:** `LanguageModel.availability()` is `available` (best) or at least `downloading`. Write down the result. You can keep building if it is still downloading, but **do not record the Hybrid demo until you have seen a real On device badge on this Nimo laptop**.

---

## Section 3 — Firebase

Use **jeffrey.milam@gmail.com**. This is a personal project, not a Mault product.

### 3.1 Create the Firebase project and enable AI Logic

1. Open https://console.firebase.google.com/ and sign in.
2. Click **Add project** (or Create a project). Name it something like `dealwalk` or `dealwalk-hybrid`. You do **not** have to enable Google Analytics.
3. In the project, go to **AI Services → AI Logic** and click **Get started**.
4. Choose the **Gemini Developer API** (the no-cost path). Do not require Vertex / Agent Platform billing for this build.
5. When asked, register a **Web** app. Copy the Firebase web config (`apiKey`, `authDomain`, `projectId`, `appId`, etc.) into a local notes file or a `.env` that will **not** be committed. The standard public client config is OK in a frontend app; **never** commit service account JSON, debug tokens, or secret keys.

**Verify:** The Firebase console shows AI Logic enabled, with Gemini Developer API selected, and you have a Web app config.

### 3.2 App Check (required)

Firebase AI Logic **requires App Check**. Docs: https://firebase.google.com/docs/ai-logic/app-check

**Localhost (debug token):**

1. In the Firebase console, open **Build → App Check** (or **Security → App Check**).
2. Confirm App Check is **enforced** for Firebase AI Logic (the setup wizard usually turns this on).
3. When you later run the app on `http://localhost`, the browser console will print an App Check debug token (once you enable the debug provider in code, which Kiro will do in task 2).
4. In App Check, open your web app’s overflow menu, add / manage **debug tokens**, and paste that token.
5. **Never commit the token**, never put it in GitHub, and **do not** add `localhost` to allowed reCAPTCHA domains (that would let anyone run your app locally against your project).

**Hosted demo (reCAPTCHA Enterprise):**

1. When you deploy to Firebase Hosting (task 10, likely Sunday), register **reCAPTCHA Enterprise** for that Hosting domain only.
2. Keep localhost on the debug provider.

**Verify:** App Check page shows your web app, and AI Logic is not left in an “Unenforced” state if the console offers enforcement. You will complete the actual debug-token paste after the first local run in Section 5.

### 3.3 Optional but recommended: Authentication, Firestore, Hosting

Turn these on in the Firebase console (Kiro will use them as the spec describes):

- **Authentication:** enable the **Google** provider (and Anonymous if you want a one-click demo login). Add `localhost` and, later, your Hosting domain to authorized domains.
- **Firestore:** create a database in **production** or **test** mode for this weekend; add simple rules before the repo goes public so random people cannot read/write everything. Use only synthetic demo property names, not real client names.
- **Remote Config:** optional; the spec uses it for prompts and thresholds.
- **Hosting:** enable when you are ready to deploy a public demo URL (strongly encouraged for Hybrid, required later for Kiroween).
- **Storage:** only if you need it for room photos.

**Verify:** Each product you enabled shows as ready in the Firebase console left nav, with no billing-blocked error. DealWalk can stay on the free-tier text models (`gemini-3.5-flash-lite` or `gemini-3.8-flash`). Skip the Hybrid “Google Account Quota” form unless you later want image generation or TTS (that sprint window has already passed as of Nov 27).

### 3.4 Install Firebase CLI and log in (PowerShell)

```powershell
npm install -g firebase-tools
firebase --version
firebase login
```

The login command opens a browser. Sign in as **jeffrey.milam@gmail.com**.

**Verify:**

```powershell
firebase projects:list
```

Your new DealWalk project should appear. If `firebase` is not recognized, close and reopen PowerShell so PATH updates.

---

## Section 4 — Get the repo (already created: `jmiaie/dealwalk`)

**Update, Saturday Nov 28:** the public repo already exists at **https://github.com/jmiaie/dealwalk** (Apache-2.0, owner `jmiaie`). It already has the `.kiro/` steering, specs, and hooks in the first commit. **Do not create a new repo and do not `git init`.** You just clone it.

- **GitHub Actions is turned off** on this repo (Settings → Actions → General → "Disable actions"). There are no workflow files. Do not add `.github/workflows`, and do not start the Copilot coding agent. Pushing costs no Actions minutes.
- **PR #1** on branch `cursor/dealwalk-hybrid-app-6f4a` was **closed unmerged** on Nov 28. Do not use that code. Build the app fresh in Kiro from `.kiro/specs/dealwalk/`.

### 4.1 Git identity (prefer GitHub noreply)

```powershell
git config --global user.name "Jeffrey Milam"
git config --global user.email "jmiaie@users.noreply.github.com"
git config --global core.autocrlf false
git config --global init.defaultBranch main
```

**Verify:** `git config --global --list` shows those values.

### 4.2 Sign in to GitHub from this PC and clone

Pick one way:

- **GitHub CLI (easiest):** `winget install --id GitHub.cli`, open a new PowerShell, run `gh auth login` (GitHub.com, HTTPS, "Login with a web browser"), then:

```powershell
mkdir C:\dev -ErrorAction SilentlyContinue
cd C:\dev
gh repo clone jmiaie/dealwalk
cd dealwalk
```

- **Plain git:** `git clone https://github.com/jmiaie/dealwalk.git C:\dev\dealwalk` (a browser window opens the first time you push, to sign in).

**Verify:** `dir -Force` in `C:\dev\dealwalk` shows `.kiro`, `LICENSE`, `README.md`, and `SETUP.md`. `.kiro` must be there.

### 4.3 Get the app code

```powershell
git fetch origin
git ls-remote --heads origin
```

**Stay on `main`.** Do **not** check out `cursor/dealwalk-hybrid-app-6f4a`. That branch is the closed Cursor-agent PR #1. DealWalk app code must be generated fresh in Kiro from the `.kiro` spec after the event clock started.

`main` has no `package.json` yet. That is expected. Kiro creates the Vite + React + TypeScript app when you run Prompt B / task 1. Then `npm install` will work.

### 4.4 Safe commits from here on

- `git status` before every commit. Never commit `.env`, `.env.local`, App Check debug tokens, service account JSON, or anything with a secret. `.gitignore` already blocks `.env*`.
- `/.kiro` stays committed (Kiroween requires it).
- Push with `git push`. No CI will run.

---

## Section 5 — Open the repo in Kiro, install, and add your Firebase config

**All Kiro work (spec changes, hooks, new features, fixes) must happen inside Kiro on Nimo**, so the credits and the Kiro usage evidence are real. Do not edit with another AI editor.

### 5.1 Open the folder in Kiro

1. Start Kiro (signed in with `jeffrey.milam@gmail.com`).
2. **File → Open Folder** → `C:\dev\dealwalk` (the clone, on `main`).
3. Trust the folder if asked. In the Kiro panel, check that the **Steering** and **Specs** views list `product`, `tech`, `structure`, and the `dealwalk` spec.

**Verify:** Kiro shows the three always-on steering files and the `dealwalk` spec with 10 tasks.

### 5.2 Run Prompt A (copy exactly)

Paste this into Kiro chat (it only reads, it changes nothing):

```text
Read .kiro/steering/product.md, tech.md, and structure.md, and the spec in .kiro/specs/dealwalk/ (requirements.md, design.md, tasks.md). Summarize the product, the hybrid inference rules, and task 1. Do not modify steering or specs unless I ask. Do not generate application source yet.
```

(Prompt A only reads. Do not generate the app until Prompt B, after you have Firebase config.)

### 5.3 Install and add `.env.local`

Do this **after** Kiro has scaffolded the app (Prompt B / task 1). Before that there is no `package.json` or `.env.example`.

In PowerShell, from the repo root:

```powershell
cd C:\dev\dealwalk
npm install
copy .env.example .env.local
notepad .env.local
```

Fill in the public web config from Firebase console → Project settings → Your apps → Web app → SDK setup and configuration → **Config**:

```text
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=<project-id>.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=<project-id>
VITE_FIREBASE_STORAGE_BUCKET=<project-id>.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
VITE_RECAPTCHA_ENTERPRISE_SITE_KEY=
```

Leave the reCAPTCHA key empty on localhost. `.env.local` is ignored by git. Never paste a debug token or service account key into any committed file.

Until the Firebase project exists, you can still run Prompt A. Do not run Prompt B until you have the web config values below.

### 5.4 Run it and register the App Check debug token

```powershell
npm run dev
```

1. Open the printed URL (usually `http://localhost:5173`) in **Google Chrome** (not Edge).
2. Open DevTools (F12) → Console. Copy the line `AppCheck debug token: "…"`.
3. Firebase console → **App Check → Apps →** your web app → ⋮ → **Manage debug tokens** → paste it. Never commit it.
4. Reload. Click **Continue as guest**, then **Load sample walk**, analyze a room, and check that the badge reads **On device** (Nano ready) or **Cloud** (fallback). Then write the memo (always **Cloud**).

**Verify:** both badges appear in a recording-worthy run, with no App Check errors in the console.

### 5.5 Build and test checks (PowerShell, repo root)

```powershell
npm run lint
npm run test
npm run build
```

### 5.6 Using Kiro for the remaining work

Open the spec's `tasks.md` in Kiro and start tasks from there, or give Kiro focused prompts, for example: "Review the app against `.kiro/specs/dealwalk/requirements.md` and list gaps." "Fix the top three gaps." "Polish the empty and error states." Commit after each task and `git push`.

### 5.7 Deploy to Firebase Hosting (Sunday)

```powershell
npm install -g firebase-tools
firebase login
firebase use --add
npm run build
firebase deploy --only hosting,firestore
```

`firebase use --add` replaces the placeholder `YOUR_FIREBASE_PROJECT_ID` in `.firebaserc`. For the hosted site create a **reCAPTCHA Enterprise** key for the Hosting domain only, register it as the App Check provider on the web app, and set `VITE_RECAPTCHA_ENTERPRISE_SITE_KEY` in `.env.local` before the build. Never add `localhost` to that key's domains.

---

## Section 6 — OBS Studio and the demo video

Judges may score from the video alone. The video must be **3 minutes or less**, public on **YouTube**, in English or with English subtitles, and must show the app working in Chrome. Upload on **Sunday, November 29**, not Monday, because YouTube processing can take hours. You will **cut the clips on Sunday**; record raw takes whenever a feature first works so you are not scrambling Monday morning.

### 6.1 Install OBS and create a clips folder

1. Download OBS Studio from the official site only: https://obsproject.com
2. Install and open OBS. Allow the Windows capture/mic permissions it asks for.
3. Create a clips folder in PowerShell:

```powershell
New-Item -ItemType Directory -Force -Path "$env:USERPROFILE\Videos\dealwalk-clips"
```

4. In OBS: **Settings → Output → Recording path** → browse to `Videos\dealwalk-clips`.

**Verify:** OBS opens, and the recording path is `...\Videos\dealwalk-clips`.

### 6.2 Recommended recording settings

In **Settings → Output**:

- Output mode: **Advanced** (or Simple if you prefer fewer options).
- Recording format: **MKV**. If OBS or the PC crashes mid-clip, MKV is usually still playable. On Sunday, use **File → Remux Recordings** to convert the takes you will edit to **MP4** for your editor / YouTube.
- Resolution and frame rate: **1920×1080**, **30 fps** (set **Base** and **Output** canvas to 1920×1080 in **Settings → Video**, and Common FPS = 30).
- Encoder: try **AMD AMF** first (Vega 8 is AMD). If OBS drops frames or AMF is missing, use **x264** (software, still fine at 1080p30 on this CPU). There is no NVIDIA GPU, so skip NVENC.
- Rate control: CBR or CQP; about **8–12 Mbps** is plenty for a screen-recorded product demo. You do not need a huge bitrate.
- Audio: record **Desktop audio**. Turn on a microphone track only if you will narrate live; you can also add voice-over on Sunday.

In **Settings → Hotkeys** (pick unused keys, for example Pause and a function key):

- **Start Recording**
- **Stop Recording**
- **Pause Recording** / **Resume Recording** (useful so you do not create dozens of tiny files)

Click **Apply**. For the scene: add **Display Capture** or **Window Capture** of Chrome (and a second source for the Kiro window when you film steering/specs). Hide personal bookmarks, email, and any credentials. Use a property nickname in the app, not a real client’s information.

**Verify:** Record 10 seconds, stop, and confirm a new `.mkv` file appears in `Videos\dealwalk-clips`. Play it back. Then try **File → Remux Recordings** to MP4 once so you know the step before Sunday.

### 6.3 Shot list (capture these; cut on Sunday)

Record **separate short clips** when each moment first works. Sunday you will cut them into one video whose **first 30 seconds** state: who it is for, the problem, and how Firebase AI Logic hybrid makes it work.

| Clip | What to capture | Why it matters |
| --- | --- | --- |
| A. Kiro spec and steering | In Kiro, open `.kiro/steering/` and `.kiro/specs/dealwalk/` (requirements / tasks). A few seconds is enough. | Shows the work was specified in Kiro (also useful later for Kiroween). |
| B. On-device punch list + status | In Chrome, add a room, attach a JPEG/PNG, run analysis. Show the **On device** badge and the **model status** (available / downloading / unavailable). | Core Hybrid judging evidence. |
| C. Fallback to cloud | Repeat analysis with Nano unavailable (flag off, or a short “model unavailable” state) and show the **Cloud** badge on the punch list. | Proves hybrid fallback is intentional, not a failure. |
| D. Cloud memo | Generate the rehab range + offer memo, optional inspection PDF. Show the **Cloud** badge. | Second required inference path. |
| E. App Check / Firebase console | A brief, careful look at Firebase AI Logic and App Check (no debug tokens, no secrets on screen). | Shows required App Check / Firebase setup. |
| F. Final walkthrough | One clean pass: create property → rooms → on-device punch list → cloud memo. This is the spine of the 3-minute video. | Design and impact: a complete product, not a chat demo. |

Do not include third-party logos or copyrighted music. Keep the YouTube title/description in English.

---

## Section 7 — Daily commands and troubleshooting

### 7.1 Daily loop (PowerShell)

```powershell
cd C:\dev\dealwalk
git status
npm run dev
```

In Chrome, hit the happy path: property → room photo → On device punch list → cloud memo. Commit when a task works:

```powershell
git add .
git status
git commit -m "Describe the task you finished."
git push
```

Never commit `.env`, App Check debug tokens, or service account files.

### 7.2 Compressed calendar (Pacific / Arizona)

| When | Focus |
| --- | --- |
| Fri Nov 27 | Sections 1–5. Nano download started or finished. Prompt A + tasks 1–2 if at all possible. |
| Sat Nov 28 | Tasks 3–8. Have an end-to-end local happy path. Start recording clips B–D as soon as they work. |
| Sun Nov 29 | Tasks 9–10, Hosting, README. Record remaining clips, cut the video, upload to YouTube. Save a Devpost **draft**. Freeze features. |
| Mon Nov 30 morning | Recheck hosted demo, license, `.kiro`, public video, no secrets. **Submit Hybrid several hours before 2:00pm PT (3:00pm Arizona).** Then **clone** to a new GitHub repo for StitchWalk and leave the submitted repo untouched. |

### 7.3 Troubleshooting

**Nano not downloading, or `LanguageModel` is undefined**

- Confirm you are in **Google Chrome**, not Edge, and not a WSL browser. Check `chrome://settings/help` (≥ 139).
- Re-check flags with the version map in Section 2.2, then relaunch **all** Chrome windows.
- Confirm **22 GB free** on the Chrome-profile drive. If space later drops under ~10 GB, Chrome may have deleted the model.
- Use unmetered Wi-Fi/Ethernet. Wait on `chrome://on-device-internals`.
- Run the DevTools test on an https page such as `https://example.com`.
- 32 GB RAM and 4 CPU cores meet the CPU rule. If the model is `unavailable`, it is usually flags, disk, Chrome version, or the wrong browser. Check `chrome://on-device-internals` for **Backend Type: CPU**.
- Last resort: try Chrome Dev/Canary and the Chrome 158+ flag names in Section 2.2.

**App Check 403 / permission errors on localhost**

- App Check is required. Enable the debug provider in the local app, copy the token from the browser console, and register it in Firebase App Check. Do not commit it.
- Do not add `localhost` to reCAPTCHA allowed domains.
- Confirm AI Logic is using the same Firebase project you logged into with `firebase projects:list`.
- After adding a debug token, do a hard refresh.

**PowerShell execution policy / `npm.ps1` cannot be loaded**

```powershell
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
npm.cmd -v
```

Then close and reopen the terminal and Kiro.

**Line endings (CRLF vs LF) dirty every file**

```powershell
cd C:\dev\dealwalk
git config core.autocrlf false
git status
```

The starter kit includes `.gitattributes` with `eol=lf`. Do not copy the folder in a way that converts all files to CRLF before the first commit.

**`firebase` or `node` not recognized**

Close PowerShell, open a new window, and check `node -v` / `firebase --version`. Reinstall Node with “Add to PATH” if needed. Avoid mixing Windows npm with WSL npm on the same folder.

**Kiro overwrote steering or cannot see the spec**

Do not use “Generate Steering Docs” to replace the kit files. Point chat at `.kiro/specs/dealwalk/` and `.kiro/steering/`. If files were overwritten, restore them from Git.

**On device badge never appears**

The cloud fallback can still work, but the demo needs a real on-device run. Finish Section 2 on this Nimo PC before you film clip B.

---

## Official links

| Topic | URL |
| --- | --- |
| #BuildHybridAI | https://firebasehybridaihackathon.devpost.com/ |
| Hybrid FAQs / rules / resources | https://firebasehybridaihackathon.devpost.com/details/faqs · https://firebasehybridaihackathon.devpost.com/rules · https://firebasehybridaihackathon.devpost.com/resources |
| Firebase hybrid web setup | https://firebase.google.com/docs/ai-logic/hybrid/web/get-started |
| Firebase App Check | https://firebase.google.com/docs/ai-logic/app-check |
| Chrome Prompt API / hardware | https://developer.chrome.com/docs/ai/prompt-api |
| Kiro download / install | https://kiro.dev/downloads/ · https://kiro.dev/docs/getting-started/installation/ |
| Kiro User ID (usage dashboard) | https://kiro.dev/docs/billing/related-questions/ |
| Firebase console | https://console.firebase.google.com/ |
| OBS Studio | https://obsproject.com |
| DealWalk Build Notes (Drive) | https://docs.google.com/document/d/1ElsY3LxB7QIrUB5M17JomXLH1QScSFxwSgYSudSzzAw/edit |

Personal project, Apache-2.0, no Mault code. This guide does not register you, create the Firebase or GitHub projects, or submit the Devpost entry.
