---
inclusion: manual
---

# StitchWalk extension (after #BuildHybridAI)

Use this file only **after** DealWalk has been submitted to #BuildHybridAI and the repo has been **cloned**. Type `#stitchwalk-extension` in Kiro to load it. Do not implement this during the November 24–30 Hybrid build.

## Contest

- Event: Kiroween 2026, https://kiroween.devpost.com/
- Category: **Frankenstein** (one category only). Stitch technologies that do not usually live together into one unexpectedly powerful app.
- Deadline: Friday, December 4, 2026, 2:00pm PT. Submit by noon PT.
- Leave the Hybrid submission repo untouched. Post-deadline commits there are not evaluated.

## Pitch

StitchWalk is DealWalk extended into a field bid-walk copilot that stitches handwritten notes, photos, and public parcel records into a living scope, rough budget, and investor memo — still with all end-user inference through Firebase AI Logic hybrid.

## What to add on the clone (Dec 1–4)

- Handwritten walk-note photo extraction with citations back to the source image.
- One public-parcel data source (address, APN, use, assessed value) plus a static fixture fallback for the demo property if the API is flaky.
- Investor / scope memo that clearly stitches rooms + parcel facts + extracted notes.
- Deeper Kiro evidence already started in this kit: additional specs, hooks, project MCP, and (if time) a custom agent. Required live URL (already planned via Firebase Hosting). GitHub only for Kiroween.
- Disclose November 11–30 DealWalk work on the Kiroween form. Keep Apache-2.0 and `/.kiro` committed. Still no Mault IP.
- Do not invent costs or legal/permit conclusions; cite sources; keep PII out of logs.
- Optional: Bonus Blog and Social Blitz (`#KiroweenHackathon26` must begin the social post). Shoot the new video for Best Demo. Do not enter Costume Contest as a second category.

## What not to change

- Runtime inference must remain Firebase AI Logic hybrid (on-device when available, cloud for PDFs and long synthesis).
- Do not start from pre-October 30 code or employer repositories.
