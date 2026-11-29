# DealWalk — Windows PC Setup Guide (Nimo)

The app is already built in this repository. The short list of what is still yours (Firebase project, `.env`, App Check, `firebase deploy`) is at the top of [SETUP.md](./SETUP.md). Use Windows Chrome for the on-device demo, not WSL and not Edge. This guide is the longer machine checklist.

A beginner-friendly, step-by-step setup guide for Jeff’s **Nimo Windows laptop** (32 GB RAM, 8 GB GPU). Do this work in **PowerShell** on Windows, not in WSL, unless a step explicitly says otherwise.

**Written:** Friday, November 27, 2026 (America/Phoenix, UTC-7)  
**Machine:** Nimo laptop — 32 GB RAM, 8 GB GPU (primary DealWalk machine)  
**Deadline:** #BuildHybridAI 2026 is due **Monday, November 30, 2026, 2:00pm Pacific Time** (that is **3:00pm Arizona time**). The deadline is fixed.  
**Official contest page:** https://firebasehybridaihackathon.devpost.com/

This guide is based on the DealWalk starter kit (`SETUP.md`), the #BuildHybridAI plan, and the DealWalk Build Notes doc in this Drive folder. It does **not** create accounts or submit the hackathon entry for you. You will click Join / create the Firebase project / create the GitHub repo yourself.

**PowerShell vs WSL:** Use **Windows PowerShell** (or Windows Terminal) and **Windows Google Chrome** for everything in this guide. You installed WSL2 Ubuntu on November 26, and it is fine to keep, but do **not** develop DealWalk inside WSL. Gemini Nano runs only in **desktop Chrome on Windows**, not in a Linux browser. Kiro, OBS, Git, Node, and Firebase CLI should all run on Windows so paths and the Chrome profile stay consistent. If you ever want to peek at the repo from Ubuntu, you can, but keep the project on the Windows drive (for example `C:\dev\dealwalk`) and do installs with Windows `npm`, not Linux `npm`.

**Sign-in to use:** `jeffrey.milam@gmail.com` for Google, Firebase, and Kiro. Use your **personal** GitHub account (not a work/Mault org).

---

## Where you should be by tonight

Today is Friday. You have about three and a half days. Aim to finish **Sections 1–5** today (tools, Chrome Nano download started, Firebase, GitHub, Kiro Prompt A). Saturday is for building tasks 1–8. Sunday is polish, Hosting, and recording clips. Monday morning is submit early, then clone for StitchWalk.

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

Nimo has **32 GB RAM** (well above the 16 GB CPU-fallback minimum) and an **8 GB GPU**. Chrome’s on-device model can run on a GPU with **strictly more than 4 GB of VRAM**, so **8 GB meets the official VRAM requirement**. Prefer the GPU path on this machine.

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

**Verify:** After a driver install and reboot, Task Manager still shows the 8 GB GPU, and there is no yellow warning on the display adapter in Device Manager (**Win + X → Device Manager → Display adapters**).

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

Nimo qualifies on hardware: **Windows 10/11**, **32 GB RAM**, **8 GB VRAM** (above the official “strictly more than 4 GB VRAM” GPU rule), and — once you finish 1.4 — at least **22 GB free**. Official hardware list (updated October 21, 2026): https://developer.chrome.com/docs/ai/prompt-api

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
   - **Do not** look for “Enabled BypassPerfRequirement” / `#optimization-guide-on-device-model` on Chrome 154+. That old flag was removed. Your 8 GB GPU and 32 GB RAM already meet the published hardware bar.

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

## Section 4 — GitHub repo

Kiroween requires **GitHub** (not GitLab). Use one public GitHub repo for DealWalk so you can clone it after Monday’s Hybrid deadline.

### 4.1 Git identity (prefer GitHub noreply)

Do **not** put a private address in Git history if you can avoid it. GitHub’s noreply address is the better default.

1. On GitHub, sign in to your **personal** account.
2. Open **Settings → Emails**.
3. Enable **Keep my email addresses private** if you want.
4. Copy the address that looks like `...@users.noreply.github.com` (either `id+username@users.noreply.github.com` or `username@users.noreply.github.com`). Use **that**, not a guessed address.
5. In PowerShell (this is global Git config; change the name if you prefer a different author name):

```powershell
git config --global user.name "Jeff Milam"
git config --global user.email "PASTE_YOUR_GITHUB_NOREPLY_HERE"
git config --global --get user.name
git config --global --get user.email
```

If you would rather use `jeffrey.milam@gmail.com` as the Git author, you may, but noreply is recommended.

**Verify:** `git config --global --get user.email` shows the noreply address you copied, or the Gmail address if you knowingly chose that.

### 4.2 Create a new public repository

1. On GitHub, click **New repository**.
2. Name it something like `dealwalk`.
3. Set it **Public**.
4. **Do not** add a GitHub-generated README, `.gitignore`, or license in the website wizard if you will push the existing starter kit (the kit already has `LICENSE` Apache-2.0, `README.md`, and `.gitignore`). Adding those on GitHub first causes merge conflicts.
5. Create the repository and copy the HTTPS or SSH URL.

**Verify:** The empty GitHub page shows your repo as **Public**, with no initial commit yet (or only GitHub’s default if you accidentally added one — in that case, pull before you push).

### 4.3 Place the starter kit, clone, and first push (including `.kiro`)

The DealWalk starter kit already lives in your project files (on the shared box it is `/workspace/hackathons/dealwalk/` and `dealwalk-kiro-starter.zip`). On Nimo, put that kit at a **short Windows path**, for example:

```powershell
New-Item -ItemType Directory -Force -Path C:\dev | Out-Null
cd C:\dev
```

If you already have the unzipped `dealwalk` folder, copy or move it to `C:\dev\dealwalk`. If you only have the zip, extract it so that `C:\dev\dealwalk\.kiro` exists (the folder inside the zip is named `dealwalk`).

Then, in **PowerShell** (replace the GitHub URL):

```powershell
cd C:\dev\dealwalk
git config core.autocrlf false
git status
# If this folder is not yet a git repo:
git init
git add .
git status
```

**Critical:** `git status` must list `.kiro/` files (steering, specs, hooks). If `.kiro` does not appear, stop and fix `.gitignore` — it must **not** ignore `.kiro`. Kiroween can disqualify a repo that hides `/.kiro`.

```powershell
git commit -m "Add DealWalk Kiro starter kit (steering, specs, hooks, Apache-2.0)."
git branch -M main
git remote add origin PASTE_YOUR_GITHUB_REPO_URL
git push -u origin main
```

The `LICENSE` file is already **Apache-2.0**. After the push, GitHub should detect the license in the repo **About** box. If it does not, wait a minute and refresh; the file must stay at the repo root.

**Verify:**

- In the GitHub file browser you can see `.kiro/steering/`, `.kiro/specs/dealwalk/`, `.kiro/hooks/`, and `LICENSE`.
- The About section lists Apache License 2.0 (or the license file is clearly visible at the root).
- You did not commit `.env`, debug tokens, or service account keys.

---

## Section 5 — Open the repo in Kiro and start building

### 5.1 Open the folder

1. In Kiro: **File → Open Folder** and choose `C:\dev\dealwalk` (or your path). You can also run `kiro .` from that folder in PowerShell if the CLI is installed.
2. In the Kiro panel (ghost icon in the left bar):
   - **Steering** should list `product.md`, `tech.md`, and `structure.md`. Do **not** click **Generate Steering Docs** in a way that overwrites these unless you have a backup.
   - **Specs** may list `dealwalk`. If the panel does not show a hand-written spec, that is OK — the files in `.kiro/specs/dealwalk/` are still the source of truth.
   - **Agent Hooks** should show lint-on-save and the README-on-spec-change hook. Lint will no-op until the Vite app exists.

**Verify:** You can open `.kiro/specs/dealwalk/tasks.md` in Kiro and see tasks 1–10 unchecked.

### 5.2 Run Prompt A (copy exactly)

Paste this into the Kiro chat. It only asks Kiro to read the kit, not to write app code yet:

> Read `.kiro/steering/product.md`, `tech.md`, and `structure.md`, and the spec in `.kiro/specs/dealwalk/` (requirements.md, design.md, tasks.md). Summarize the product, the hybrid inference rules, and task 1. Do not modify steering or specs unless I ask. Do not generate application source yet.

**Verify:** Kiro’s summary mentions DealWalk, `PREFER_ON_DEVICE` vs `ONLY_IN_CLOUD`, the On device / Cloud badge, and scaffolding a Vite + React + TypeScript app in this same repo root without deleting `/.kiro`.

### 5.3 Prompt B — scaffold and hybrid spike (after Firebase config)

When you have the Firebase web config from Section 3, paste this, then provide the config in chat or in a local `.env` that stays uncommitted:

> Follow task 2 in `.kiro/specs/dealwalk/tasks.md`. First scaffold the Vite + React + TypeScript app in this same repository root (task 1) without moving or deleting `/.kiro` or `LICENSE`. Then add a minimal page: after a button click, call `initializeDeviceModel()`, run one `PREFER_ON_DEVICE` structured request and one `ONLY_IN_CLOUD` request through Firebase AI Logic, and show an On device / Cloud badge from `response.inferenceSource`. Use the Firebase web config I will paste. Do not commit secrets or App Check debug tokens.

After the first localhost run, copy the App Check debug token from the browser console into the Firebase console (Section 3.2).

**Verify:** In **Windows Chrome** (not Edge), `npm run dev` loads, a button click shows one **On device** result (or **Cloud** only if Nano is still downloading), and a **Cloud** result, each with a badge. If you get an App Check error, add the debug token and retry.

### 5.4 Prompt C — implement tasks 1–10 in order

> Implement `.kiro/specs/dealwalk/tasks.md` in order, starting at the first incomplete task. Stay inside the spec. Every AI result needs an On device or Cloud badge. Do not implement StitchWalk or load `#stitchwalk-extension` until I say the Hybrid repo has been submitted and cloned.

Work the tasks in this order (do not skip ahead to Hosting until the happy path works locally):

| Task | What it is | Aim to finish |
| --- | --- | --- |
| 1 | Scaffold Vite + React + TypeScript in the repo root | Friday |
| 2 | Firebase AI Logic hybrid spike + badges | Friday |
| 3 | Domain types, schemas, InferenceBadge | Saturday |
| 4 | Property create and list (Auth + Firestore) | Saturday |
| 5 | Room walk, JPEG/PNG photo, notes | Saturday |
| 6 | On-device punch list + model status | Saturday |
| 7 | Cloud rehab budget + offer memo + optional PDF | Saturday |
| 8 | Optional redaction before cloud send | Saturday |
| 9 | Remote Config, polish, empty/error states | Sunday |
| 10 | Firebase Hosting, production App Check, README, demo ready | Sunday |

**Verify after each task:** the app still runs, badges still show, and you commit to GitHub (`/.kiro` still present). Optional later: task 11 (Storage for photos) only if the happy path is already solid.

### 5.5 Daily run commands (PowerShell, from the repo root)

```powershell
cd C:\dev\dealwalk
npm install
npm run dev
```

In another PowerShell window:

```powershell
cd C:\dev\dealwalk
npm run lint
npm run build
```

(Those `lint` / `build` scripts exist after task 1.) Open the local URL in **Chrome**. For a Hosting deploy (task 10):

```powershell
firebase login
firebase use --add
firebase deploy --only hosting
```

Follow the CLI prompts; do not commit `.env` or debug tokens.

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
- Encoder, in this order: **NVIDIA NVENC** if the 8 GB GPU is NVIDIA (best); **AMD AMF** if it is AMD; otherwise **x264** (software, still fine at 1080p30). You can see the GPU name in Task Manager.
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
- 8 GB VRAM and 32 GB RAM already meet official hardware rules; this is usually flags, disk, version, or the wrong browser — not the Nimo GPU size.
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
