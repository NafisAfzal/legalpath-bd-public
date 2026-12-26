# LegalPath BD

LegalPath BD helps people navigate Bangladesh's legal and compliance requirements through clear, source-backed guidance in everyday language. It is **Bangla-first and bilingual**, runs **entirely in the visitor's browser**, and is transparent about its evidence, its uncertainty and its limits.

বাংলায় প্রশ্ন করুন বা একটি বিষয় বেছে নিন — ড্রাইভিং লাইসেন্সের শর্ত, দোকান ও ব্যবসার কাগজপত্র, প্রযোজ্য নিয়ম, দপ্তর ও সরকারি উৎসের লিংক এক জায়গায় দেখুন।

> **এটি একটি স্বাধীন, বেসরকারি নির্দেশিকা — কোনো সরকারি সেবা নয়।**
> **This is an independent, non-government guide.** It does not submit applications and it does not give personal legal advice. Confirm with the relevant office — and, where needed, a qualified legal professional — before acting on anything here.

**Live beta:** <https://legalpath-bd.pages.dev>

![LegalPath BD home page in Bangla on desktop](assets/screenshots/home-bangla-desktop.png)

*The Bangla home page on desktop: ask in everyday language, open a guided topic, prepare documents, or read a file — without any personal details.*

## What LegalPath BD does

LegalPath BD turns verified, dated official sources into guided, step-by-step answers. You describe what you want to do — in Bangla or English, in your own words — or pick a guided topic, and the app:

1. finds the applicable registered rule or reading,
2. asks only the questions needed for your situation, one at a time,
3. shows the conditions, documents and office involved, with links to the official sources,
4. stops and refers you to the relevant office when a topic is unsupported, ambiguous, or its evidence is missing or expired.

Nothing is submitted on your behalf, and no application is filed through the site.

## Key features

- **Everyday-language search** — Bangla or English. Retrieval normalises Unicode and digits, ranks aliases, authority and terms, then routes, clarifies, or abstains with a referral.
- **Guided driving-licence journeys** — one question at a time for a new licence: personal conditions such as age and education first, then the remaining conditions. A documented [official age discrepancy for professional drivers](AGE_DISCREPANCY.md) is shown with both official links rather than resolved silently.
- **Shop and trade procedures** — choose your activity and local authority. Dhaka North City Corporation covers the online route and Khulna City Corporation the paper route for ordinary single-owner shops; Dhaka South shows conflicting official instructions, surfaced as a conflict. See [authority coverage](TRADE_AUTHORITY_RESEARCH.md), [business categories](BUSINESS_COVERAGE.md) and [document preparation](DOCUMENT_PREPARATION.md).
- **Search by section** — for example `ধারা ৬(২)(খ)`, `আয়কর আইন ধারা ২৬৪` or `VAT Act section 4(3)(c)`. Expand details to inspect readings, dates and sources.
- **Document checklists** — preparation lists with links to official forms; a draft is an optional local text file you control.
- **Optional document reader** — preview a PDF (up to five pages) or run OCR on request for one image or page one, entirely on your device. Limits: 4 MiB, 4096 px per side and 6 MP for images, a 12,000-unit preview and a 45-second timeout. [Bangla PDFs and small images can have substantial errors](OCR_REPORT.md) — compare against the original. Extracted text never feeds the guide's decisions.
- **Offline-ready** — after the first online visit, the core pages and guidance work without a connection; official-source links still need the internet.

## Application screenshots

All captures below are from the running application with synthetic inputs only; each was asserted to have zero page errors and zero external requests.

### Bangla home on mobile

![LegalPath BD home page in Bangla on mobile](assets/screenshots/home-bangla-mobile.png)

The same home experience on a phone: question box, quick topics and guided cards.

### English home on mobile

![LegalPath BD home page in English on mobile](assets/screenshots/home-english-mobile.png)

The full interface switches between Bangla and English; the non-government notice stays visible.

### Guided licence questions

![Guided driving licence questions in Bangla on mobile](assets/screenshots/guide-bangla-mobile.png)

The guided journey asks one question at a time — here, which kind of licence information is wanted.

### Decision with official sources (Bangla)

![Under-18 licence decision with official citations in Bangla](assets/screenshots/result-sources-bangla-mobile.png)

An evidence-gated result: the decision, the conditions checked, and the official citation (Road Transport Act, 2018, section 6(2)(a)) linking to `bdlaws.minlaw.gov.bd`.

### Decision with official sources (English)

![Under-18 licence decision with official citations in English](assets/screenshots/result-sources-english-mobile.png)

The same decision in English, with the same registered official source.

### Dark theme on desktop

![LegalPath BD home page in dark theme on desktop](assets/screenshots/home-dark-desktop.png)

A dark theme is available on desktop and mobile.

## Architecture

The architecture is shown in two levels: a system overview, then the flow inside the browser.

### Level 1 — System overview

![LegalPath BD architecture overview diagram](assets/diagrams/architecture-overview.png)

*Static files are served by Cloudflare Pages (or the optional local dev server) into the visitor's browser, where a service worker caches them for offline use. The app links out to official government sites. There is no backend server in production, no database, no accounts and no analytics. Source: [`docs/diagrams/architecture-overview.mmd`](docs/diagrams/architecture-overview.mmd).*

### Level 2 — Inside the browser

![LegalPath BD in-browser architecture details diagram](assets/diagrams/architecture-details.png)

*All guidance logic runs on the device: search, guided questions and the age check feed the rule engine and activity/area coverage, backed by the generated source registry, and converge on the decision with its citations. The optional document reader sits beside the logic in a clearly isolated box — its PDF/OCR output never feeds legal decisions. Source: [`docs/diagrams/architecture-details.mmd`](docs/diagrams/architecture-details.mmd) · details: [ARCHITECTURE.md](ARCHITECTURE.md).*

## User journey

![LegalPath BD user journey diagram](assets/diagrams/user-journey.png)

*From a question or a guided topic, through clarification and abstention, to an evidence gate that withholds results when a required source is missing or its editorial window has expired. Source: [`docs/diagrams/user-journey.mmd`](docs/diagrams/user-journey.mmd).*

## CI/CD and deployment safety

![LegalPath BD CI/CD workflow diagram](assets/diagrams/ci-cd.png)

*Every push or pull request runs an automatic verify job — a push or a merge can never publish. Publication happens only through an owner-controlled manual dispatch requiring an exact 40-character commit SHA, a confirmation phrase and an explicit production switch, with an optional preflight-only (dry-run) mode. Source: [`docs/diagrams/ci-cd.mmd`](docs/diagrams/ci-cd.mmd).*

### Contribution workflow

![LegalPath BD contribution workflow diagram](assets/diagrams/contribution-workflow.png)

*Issue → branch → local verify → pull request → automatic CI → owner review. Merging runs verify again but can never publish; production release stays a separate owner-controlled step. Source: [`docs/diagrams/contribution-workflow.mmd`](docs/diagrams/contribution-workflow.mmd). See [CONTRIBUTING.md](CONTRIBUTING.md).*

## Coverage and evidence model

The [rule registry](LEGAL_RULE_REGISTRY.md) distinguishes 17 rule paths and 27 readings, backed by **51 source records** in the [source register](LEGAL_SOURCE_REGISTER.csv) — each with authority, locator, official URL, retrieval date and a review deadline. The rule model separates a personal condition, a general rule, a class exception, a separate permit, a conditional application, a checklist and an unresolved case.

Evidence snapshot: **22 December 2026**. Results are shown only from 22 December 2026 through 21 June 2027 inclusive, evaluated in Bangladesh time (device clock plus six hours); outside that window results are withheld. This does not give any law an expiry date — the earliest editorial review deadline among active source records controls the cutoff. Specific procedures are limited to the named places and activities; everything else receives an honest referral. Content changes only through reviewed source-register revisions; there are no automatic legal updates.

## Privacy and technical architecture

- **Browser-only in production.** No backend server, no database, no accounts, no analytics. Answers, queries and ticks live in tab memory; reloading resets them, and **তথ্য মুছুন** clears the session.
- **Static hosting** on Cloudflare Pages (Direct Upload); a service worker precaches public core assets for offline use. Like any web host, the provider processes HTTP requests at its edge.
- **Local development origin is read-only and loopback-bound** (`server.mjs` on `127.0.0.1`), and is optional for running the app.
- **The document reader is isolated** from rule inputs; citations link to official sources (`bdlaws.minlaw.gov.bd`, `brta.gov.bd` / `bsp.brta.gov.bd`, `dncc.gov.bd`, `dpp.gov.bd`) with `rel="noopener noreferrer"`.
- Browser history can identify topics you visited. See [PRIVACY.md](PRIVACY.md) and [SECURITY.md](SECURITY.md).

## Limitations and beta status

- Beta. Built for local evaluation and a controlled public beta. It has not received independent legal approval, and testing on physical low-memory devices is still pending.
- No application is submitted and no personal legal advice is given here.
- The professional-driver age question carries a live discrepancy between two official pages; it is shown, not hidden ([AGE_DISCREPANCY.md](AGE_DISCREPANCY.md)).
- OCR, especially for Bangla PDFs and small images, can be substantially wrong ([OCR_REPORT.md](OCR_REPORT.md)).
- Coverage is limited to the registered places and activities; unregistered topics receive referrals.
- Full list: [KNOWN_LIMITATIONS.md](KNOWN_LIMITATIONS.md) · change history: [CHANGELOG.md](CHANGELOG.md).

## Run locally

Prerequisites: **Node.js ≥ 24.14.1** (see `engines` in `package.json`; developed and tested on Node 24.14.1 with npm 11.11.0) and **Chrome** for the browser test suites.

```powershell
npm ci --ignore-scripts --no-fund
npm run build
npm start
```

Then open <http://127.0.0.1:4173>. The development server binds to the loopback address only and serves the built files read-only; stop it with Ctrl+C before starting another copy. The server takes a snapshot at launch — after rebuilding, restart it, and after the first online visit close **all** application tabs and reopen them to activate a new service worker.

To verify a checkout:

```powershell
npm run verify
```

runs the full gate: TypeScript typecheck, build, Biome lint, the Node unit suite, eight Chrome browser programs, selected accessibility scans, a generated-registry comparison and a configuration scan. Optional deeper checks: `node tests/ocr-evaluation.mjs`, `node tests/performance.mjs`, `npm audit --audit-level=low`. Tests use local ephemeral ports and synthetic data only.

### Repository layout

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

## Copyright and usage

Copyright © 2026 LegalPath BD. All rights reserved.

This repository is publicly available for viewing and inspection only. No license or permission is granted to copy, modify, distribute, sublicense, or reuse this source code or its protected assets in other projects without prior written permission from the copyright owner.

The publicly hosted LegalPath BD website may be accessed and used by visitors. Website access does not grant rights to reuse the source code, branding, or other protected materials.

This project is not open source.