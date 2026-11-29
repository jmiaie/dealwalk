# Requirements Document

## Introduction

DealWalk is a Chrome web application that helps wholesalers, flippers, and construction consultants walk a property, capture room photos and notes, and produce a punch list plus a rehab budget and offer memo. Inference runs through Firebase AI Logic hybrid: on-device Gemini Nano 4 in Chrome when a local model is available, and cloud Gemini when the work requires it (PDFs, multi-room synthesis) or when Nano is unavailable. This spec is scoped to a solo six-day build for #BuildHybridAI 2026 (deadline Monday, November 30, 2026, 2:00pm PT). StitchWalk (Kiroween) is out of scope until this submission is cloned after the deadline.

The app must look and feel like a complete product, not a chat demo. Every AI result must show whether it ran **On device** or in the **Cloud**, because judges score hybrid implementation and may evaluate from a video of three minutes or less.

## Requirements

### Requirement 1: Property setup

**User Story:** As a wholesaler walking a house, I want to create a property record with a display name, so that my room photos and notes stay together in one job file.

#### Acceptance Criteria

1. WHEN the user starts a new walk THE SYSTEM SHALL allow them to create a property with a required display name (a nickname is sufficient) and optional address and notes.
2. WHEN the user saves a valid new property THE SYSTEM SHALL persist it for the signed-in or anonymous session and open a walk view for that property.
3. WHEN the user omits the display name THE SYSTEM SHALL block create and show a validation message next to the field.
4. WHEN the user returns later in the same account THE SYSTEM SHALL list previously created properties and let them reopen one.
5. IF the user enters a street address THEN THE SYSTEM SHALL treat it as potentially sensitive and SHALL NOT require it to be sent to a cloud model in order to start the walk.

### Requirement 2: Room walk and photo capture

**User Story:** As a flipper on a jobsite, I want to add rooms and attach a photo plus a short note, so that I can record condition without rebuilding the walk later.

#### Acceptance Criteria

1. WHEN the user opens a property walk THE SYSTEM SHALL let them add a room with a required room name (for example "Kitchen") and an optional typed note.
2. WHEN the user attaches a photo THE SYSTEM SHALL accept JPEG or PNG from file upload or, where the browser allows it, the device camera.
3. IF the user selects a non-JPEG/PNG file THEN THE SYSTEM SHALL reject it with a clear message and SHALL NOT send it to the on-device model.
4. WHEN a room is saved without running analysis THE SYSTEM SHALL still persist the name, note, and photo reference so the user can analyze it in a later step.
5. WHEN the user is adding rooms THE SYSTEM SHALL support at least two rooms on one property so a demo can show more than a single photo.

### Requirement 3: On-device punch list

**User Story:** As a consultant with poor cell service, I want a structured condition score and punch list from a room photo on my own machine, so that I get results quickly and confidential deal photos do not leave the device when Nano is available.

#### Acceptance Criteria

1. WHEN the user requests analysis for a room that has a JPEG or PNG photo and/or a short note AND the on-device model is available THE SYSTEM SHALL run a single-turn Firebase AI Logic request with `PREFER_ON_DEVICE` and structured JSON output.
2. WHEN on-device analysis succeeds THE SYSTEM SHALL display a condition score on a 1–5 scale, a category (at least cosmetic vs structural vs uncertain), a list of observed defects, and punch items derived from the photo and/or note.
3. IF the model output is missing required fields or is not valid JSON THE SYSTEM SHALL show a recovery message and SHALL NOT invent punch items.
4. IF the photo and notes do not support a defect THE SYSTEM SHALL allow an uncertain or empty result rather than fabricating damage.
5. WHEN the user runs room analysis THE SYSTEM SHALL use Firebase AI Logic only (no direct calls to other model APIs).
6. WHEN the first on-device request in a session is made THE SYSTEM SHALL call `initializeDeviceModel()` only after a user gesture.

### Requirement 4: Visible inference source on every result

**User Story:** As a judge or a user who cares about privacy, I want to see whether each result ran on the device or in the cloud, so that I can trust the hybrid design and score it fairly.

#### Acceptance Criteria

1. WHEN any model response is shown (punch list, redaction preview, rehab budget, or offer memo) THE SYSTEM SHALL display a visible badge labeled **On device** or **Cloud** based on `response.inferenceSource`.
2. WHEN `inferenceSource` is `ON_DEVICE` THE SYSTEM SHALL use the **On device** label; WHEN it is `IN_CLOUD` THE SYSTEM SHALL use the **Cloud** label.
3. IF a screen contains more than one AI result THEN THE SYSTEM SHALL badge each result individually, not once for the whole page.
4. THE SYSTEM SHALL NOT hide the inference source exclusively in logs or developer tools.

### Requirement 5: Cloud rehab budget and offer memo

**User Story:** As a wholesaler back online, I want a single rehab range and offer memo from the whole walk (and an inspection PDF if I have one), so that I can send a coherent summary without rewriting the job by hand.

#### Acceptance Criteria

1. WHEN the user asks to generate a rehab budget and offer memo for a property that has at least one analyzed room THE SYSTEM SHALL run Firebase AI Logic with `ONLY_IN_CLOUD` and produce English text that includes a rough rehab budget range and a one-page offer memo.
2. WHEN an optional inspection PDF is attached THE SYSTEM SHALL include that PDF in the cloud request (on-device models do not support PDFs).
3. WHEN the memo is shown THE SYSTEM SHALL label rehab figures as rough ranges, not firm bids or legal conclusions.
4. WHEN the cloud request succeeds THE SYSTEM SHALL persist the memo on the property and show a **Cloud** badge.
5. IF the property has no analyzed rooms THE SYSTEM SHALL block generation and explain that at least one room analysis is required.
6. IF the cloud request fails (network, quota, or App Check) THE SYSTEM SHALL show an actionable error and leave prior memo data unchanged.

### Requirement 6: Optional redaction before cloud calls

**User Story:** As a wholesaler dealing in unlisted properties, I want to strip names, phone numbers, and exact addresses before anything is sent to the cloud, so that I can still get a memo without sharing seller or buyer PII.

#### Acceptance Criteria

1. WHEN the user enables "redact before sending" and requests a cloud memo THE SYSTEM SHALL run an on-device (or local) redaction pass on notes and property fields before the cloud request.
2. WHEN redaction runs THE SYSTEM SHALL show the user a preview of what will be sent, including an inference badge if a model performed the redaction.
3. WHEN redaction is enabled THE SYSTEM SHALL NOT send the unredacted address, person names, or phone numbers to the cloud model.
4. WHEN redaction is disabled THE SYSTEM SHALL still avoid putting secrets into logs, but MAY send the user-authored notes as written.
5. IF on-device redaction is unavailable THE SYSTEM SHALL tell the user and let them cancel the cloud call rather than silently sending unredacted PII.

### Requirement 7: Model availability, download, and fallback

**User Story:** As a user on a machine where Gemini Nano may still be downloading, I want clear status and a working cloud fallback, so that the product does not appear broken during the first run or in a browser without Nano.

#### Acceptance Criteria

1. WHEN the app loads or the user opens a walk THE SYSTEM SHALL surface on-device model status (for example unavailable, downloadable, downloading, or available).
2. WHEN the model is still downloading THE SYSTEM SHALL explain that the first on-device result may be delayed and SHALL NOT appear frozen with no status.
3. WHEN the user requests room analysis and the on-device model is not available THE SYSTEM SHALL fall back to the cloud model under `PREFER_ON_DEVICE` and still show a **Cloud** badge if `inferenceSource` is `IN_CLOUD`.
4. WHEN the user is in a browser or device that cannot run Gemini Nano THE SYSTEM SHALL still allow cloud memo generation and SHALL explain that on-device analysis is unavailable.
5. THE SYSTEM SHALL document in the README how to enable Chrome flags and confirm Nano at `chrome://on-device-internals` so a judge or Jeff can reproduce an on-device run.

### Requirement 8: Authentication, persistence, and Remote Config

**User Story:** As a returning user (and as a judge testing a hosted demo), I want my walks saved under a simple sign-in, so that the app feels like a complete product and can be tested with documented credentials if needed.

#### Acceptance Criteria

1. WHEN the user opens the app THE SYSTEM SHALL support anonymous sign-in and/or Google sign-in via Firebase Authentication.
2. WHEN a property, room, analysis, or memo is saved THE SYSTEM SHALL persist it in Cloud Firestore under the authenticated user and reload it on a later session.
3. WHEN Remote Config values for prompt templates or escalation thresholds are present THE SYSTEM SHALL apply them without requiring a new deploy.
4. IF Firestore or Auth fails THE SYSTEM SHALL show an error and SHALL NOT claim that data was saved.
5. IF a hosted demo requires a login THE SYSTEM SHALL be documentable with non-secret test instructions (no production keys in the repo).

### Requirement 9: App Check, security, and licensing

**User Story:** As the submitter, I want the app to meet Firebase AI Logic and contest rules for App Check, secrets, English support, and an Apache-2.0 public repo, so that the entry is eligible and safe to open-source.

#### Acceptance Criteria

1. WHEN the app calls Firebase AI Logic THE SYSTEM SHALL run with Firebase App Check enforced (debug provider on localhost; reCAPTCHA Enterprise on the hosted domain).
2. THE SYSTEM SHALL NOT commit App Check debug tokens, service account keys, `.env` files, or other secrets.
3. THE SYSTEM SHALL keep a public Apache-2.0 license file at the repository root.
4. THE SYSTEM SHALL support English in the UI and in generated text.
5. THE SYSTEM SHALL keep the `/.kiro` directory at the repository root and SHALL NOT add it to `.gitignore`.
6. THE SYSTEM SHALL NOT include Mault source, trademarks, or confidential commercial data.

### Requirement 10: Complete product experience and demo readiness

**User Story:** As a judge watching a three-minute video, I want a coherent walk-through from a new property to a punch list and an offer memo, so that I can assess design and impact without hunting through a raw technical prototype.

#### Acceptance Criteria

1. WHEN a new user starts a demo walk THE SYSTEM SHALL provide a clear empty state and a short path: create property → add rooms → analyze → generate memo.
2. WHEN a network or model error occurs THE SYSTEM SHALL show a human-readable message and a way to retry.
3. WHEN the happy path is complete THE SYSTEM SHALL display the property summary, per-room punch lists with badges, and the memo with a badge on one scrollable or clearly linked flow.
4. THE SYSTEM SHALL be deployable to Firebase Hosting as a public URL for judges.
5. THE SYSTEM SHALL remain usable at a laptop viewport in Chrome; a branded marketing site is not required, but typography, spacing, and hierarchy SHALL be consistent enough to look intentional rather than a default unstyled form.
