# LegalPath BD

LegalPath BD helps people navigate Bangladesh's legal and compliance requirements through clear, source-backed guidance in everyday language. It is **Bangla-first and bilingual**, runs **entirely in the visitor's browser**, and is transparent about its evidence, its uncertainty and its limits.

বাংলায় প্রশ্ন করুন বা একটি বিষয় বেছে নিন — ড্রাইভিং লাইসেন্সের শর্ত, দোকান ও ব্যবসার কাগজপত্র, প্রযোজ্য নিয়ম, দপ্তর ও সরকারি উৎসের লিংক এক জায়গায় দেখুন।

> **এটি একটি স্বাধীন, বেসরকারি নির্দেশিকা — কোনো সরকারি সেবা নয়।**
> **This is an independent, non-government guide.** It does not submit applications and it does not give personal legal advice. Confirm with the relevant office — and, where needed, a qualified legal professional — before acting on anything here.

- **Live beta:** <https://legalpath-bd.pages.dev>
- **Evidence snapshot:** 22 December 2026
- **Editorial window:** results are shown only from 22 December 2026 through 21 June 2027 inclusive, evaluated in Bangladesh time (device clock plus six hours). Outside that window the app withholds results; it does not give any law an expiry date. The earliest editorial review deadline among active source records controls the cutoff.

## What you can do

- **Ask in everyday language** — Bangla or English. Retrieval normalises Unicode and digits, ranks aliases, authority and terms, and routes you to the applicable rule or reading, asks a clarification question when ambiguous, or abstains with a referral to the relevant office when unsupported.
- **Driving licence journeys** — guided, one question at a time, for a new licence: personal conditions such as age and education, then the remaining conditions. Results are *evidence-gated*: if a required registered source is missing or the editorial window has expired, the result is withheld. A documented [official age discrepancy for professional drivers](AGE_DISCREPANCY.md) is shown with both official links rather than resolved silently.
- **Shop and trade procedures** — choose your activity and local authority. Dhaka North City Corporation covers the online route and Khulna City Corporation the paper route for ordinary single-owner shops; Dhaka South shows conflicting official instructions, surfaced as a conflict. Other places receive limited local guidance or a referral. See [authority coverage](TRADE_AUTHORITY_RESEARCH.md), [business categories](BUSINESS_COVERAGE.md) and [document preparation](DOCUMENT_PREPARATION.md).
- **Search by section** — for example `ধারা ৬(২)(খ)`, `আয়কর আইন ধারা ২৬৪` or `VAT Act section 4(3)(c)`. Expand details to inspect readings, dates and sources.
- **Prepare documents** — checklists with links to official forms; a draft is an optional local text file you control.
- **Read a document (optional, isolated)** — preview a PDF (up to five pages) or run OCR on request for one image or page one. Limits: 4 MiB, 4096 px per side and 6 MP for images, a 12,000-unit preview and a 45-second timeout. [Bangla PDFs and small images can have substantial errors](OCR_REPORT.md) — compare against the original. Extracted text never feeds the guide's decisions.

## Coverage

The [rule registry](LEGAL_RULE_REGISTRY.md) currently distinguishes 17 rule paths and 27 readings, backed by **51 source records** in the [source register](LEGAL_SOURCE_REGISTER.csv) — each with authority, locator, official URL, retrieval date and a review deadline. The rule model separates a personal condition, a general rule, a class exception, a separate permit, a conditional application, a checklist and an unresolved case. Specific procedures are limited to the named places and activities; everything else gets an honest referral.

## Screenshots

Captured from the running application with synthetic inputs only; each capture asserted zero page errors and zero external requests. Full set in [`assets/screenshots/`](assets/screenshots/).

| | |
|---|---|
| ![Bangla home on desktop](assets/screenshots/home-bangla-desktop.png) | ![Dark theme home on desktop](assets/screenshots/home-dark-desktop.png) |
| ![Bangla home on mobile](assets/screenshots/home-bangla-mobile.png) | ![Under-18 decision with official citations](assets/screenshots/result-sources-bangla-mobile.png) |

## Architecture

![System architecture](assets/diagrams/architecture.png)

- **No backend server in production.** No database, no user accounts, no analytics — every rule, reading and decision runs in the visitor's browser.
- **Static hosting** on Cloudflare Pages (Direct Upload); a service worker precaches public core assets for offline use.
- **The local development origin is read-only and loopback-bound** (`server.mjs` on `127.0.0.1`), and is optional.
- **The document reader is isolated** from rule inputs; citations link to official sources (`bdlaws.minlaw.gov.bd`, `brta.gov.bd` / `bsp.brta.gov.bd`, `dncc.gov.bd`, `dpp.gov.bd`) with `rel="noopener noreferrer"`.

Details: [ARCHITECTURE.md](ARCHITECTURE.md) · diagram sources in [`docs/diagrams/`](docs/diagrams/) · previews in [`assets/diagrams/`](assets/diagrams/): [user journey](assets/diagrams/user-journey.png) · [CI/CD](assets/diagrams/ci-cd.png) · [contribution workflow](assets/diagrams/contribution-workflow.png).

## Run locally

Prerequisites: **Node.js ≥ 24.14.1** (see `engines` in `package.json`; developed and tested on Node 24.14.1 with npm 11.11.0) and **Chrome** for the browser test suites.

```powershell
npm ci --ignore-scripts --no-fund
npm run build
npm start
```

Then open <http://127.0.0.1:4173>. Notes:

- The development server binds to the loopback address only and serves the built files read-only. Stop it with Ctrl+C before starting another copy.
- The server takes a snapshot at launch. After rebuilding, restart it; after the first online visit, close **all** application tabs and reopen them to activate a new service worker.
- The app has no automatic legal updates; content changes only through reviewed source-register revisions.

## Verify

```powershell
npm run verify
```

runs the full gate: TypeScript typecheck, build, Biome lint, the Node unit suite, eight Chrome browser programs, selected accessibility scans, a generated-registry comparison and a configuration scan. Optional deeper checks:

```powershell
node tests/ocr-evaluation.mjs   # OCR accuracy evaluation on sample documents
node tests/performance.mjs      # page-load and interaction performance
npm audit --audit-level=low     # public advisory check (needs network)
```

Tests use local ephemeral ports and synthetic data only.

## Deployment and release control

![CI/CD workflow](assets/diagrams/ci-cd.png)

Every push or pull request runs the automatic **verify** job — a push or a merge can never publish. Publication to Cloudflare Pages happens only through an **owner-controlled manual workflow dispatch** from `main`, requiring an exact 40-character commit SHA, a confirmation phrase and an explicit production switch, with an optional preflight-only (dry-run) mode. See `.github/workflows/pages.yml` and the [contribution workflow](assets/diagrams/contribution-workflow.png).

## Repository layout

| Path | Contents |
|---|---|
| `src/` | TypeScript application logic: retrieval, rule engine, journeys, decision rendering, reader |
| `server.mjs` | Loopback-only, read-only development origin |
| `worker.js` | Service worker with versioned core-asset caching |
| `tests/` | Node unit tests and Chrome browser suites, registry comparison, configuration scan, OCR and performance evaluations |
| `docs/diagrams/` | Mermaid diagram sources |
| `assets/diagrams/` | Rendered SVG and PNG diagrams |
| `assets/screenshots/` | Asserted application captures |
| `LEGAL_SOURCE_REGISTER.csv` | 51 registered official sources with retrieval dates and review deadlines |
| `LEGAL_RULE_REGISTRY.md` | Rule and reading map (17 paths, 27 readings) |
| `.github/workflows/pages.yml` | CI: automatic verify, owner-only publish |
| `reports/` | Publication manifest of the hosted site files |

## Privacy

Answers, queries and ticks live in tab memory; reloading resets them. **তথ্য মুছুন** clears the session. There are no accounts and no analytics. Browser history can identify topics you visited. See [PRIVACY.md](PRIVACY.md).

## Known limits and honesty

- No application is submitted and no personal legal advice is given here.
- The professional-driver age question carries a live discrepancy between two official pages; it is shown, not hidden ([AGE_DISCREPANCY.md](AGE_DISCREPANCY.md)).
- OCR, especially for Bangla PDFs and small images, can be substantially wrong ([OCR_REPORT.md](OCR_REPORT.md)).
- Coverage is limited to the registered places and activities; unregistered topics receive referrals.
- Full list: [KNOWN_LIMITATIONS.md](KNOWN_LIMITATIONS.md) · change history: [CHANGELOG.md](CHANGELOG.md).

## Contributing and security

Please read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request — legal content in particular must be evidence-backed. Vulnerabilities: see [SECURITY.md](SECURITY.md).

## Copyright and usage

Copyright © 2026 LegalPath BD. All rights reserved.

This repository is publicly available for viewing and inspection only. No license or permission is granted to copy, modify, distribute, sublicense, or reuse this source code or its protected assets in other projects without prior written permission from the copyright owner.

The publicly hosted LegalPath BD website may be accessed and used by visitors. Website access does not grant rights to reuse the source code, branding, or other protected materials.

This project is not open source.

## Status

Beta. Built for local evaluation and a controlled public beta. It has not received independent legal approval, and testing on physical low-memory devices is still pending.