# Local architecture

This modular monolith has a browser application and a read-only Node origin on numeric loopback. The same reviewed assets work from the public-file cache. Reusing strict TypeScript and browser APIs keeps the existing project on this machine without running a database or model. The main maintainability pressure is the shared renderer in src/main.ts. Split view functions by domain when a third domain warrants it. Keep decision logic independent of the DOM.

```mermaid
flowchart TD
  Register[CSV source versions] --> Import[Strict register.mjs import]
  Import --> Build[TypeScript build and editorial digest]
  Rules[Driving and shop rules and readings] --> Build
  Build --> Server[Allowlisted Node snapshot]
  Server --> Cache[Versioned service worker core cache]
  Cache --> View[Bangla and English task views]
  View --> Query[Bounded text or guided choice]
  Query --> Index[Local metadata and provision index]
  Query --> Facts[Explicit answers in memory]
  Index --> Gate[Evidence and date checks]
  Facts --> Directory[Activity and local authority scope]
  Directory --> Referral[Limited guidance or conflict with source check]
  Directory --> Decision[Deterministic branch]
  Decision --> Gate
  Gate --> Answer[Source links and checklist or abstention]
  Answer --> Progress[Tab-only checklist and fixed next step]
  Progress --> Download[User-requested plain-text draft]
  File[Optional local document] --> Reader[Bounded PDF or OCR workers]
  Server -->|local vendor assets| Reader
  Reader --> Preview[Unverified editable preview]
```

## Module boundaries

| Responsibility | Implementation |
|---|---|
| A. Sources | LEGAL_SOURCE_REGISTER.csv supplies typed keys, status, locator, dates, domain and version. register.mjs checks schema, HTTPS hosts and uniqueness. Generated src/registry.ts is disposable. |
| B. Retrieval | src/retrieve.ts normalizes Unicode and digits. It ranks aliases, authority, titles and body terms and parses supported section syntax. The library filters by statutory content. Phrase matches are candidates only. |
| C. Rules | src/law.ts owns shared types, driving facts, rule conditions, exceptions, review windows and ordered readings. src/shop.ts defines separate Dhaka North and Khulna reading sets. src/coverage.ts owns the activity and jurisdiction state machine. src/journey.ts renders questions and partial guidance. Each branch needs affirmative input. src/age.ts validates an optional local date. src/decision.ts maps typed decisions to bilingual headings and icons, with no access to user files or permissions. The result renderer orders the decision, explanation, action and citations. |
| D. Optional adapter | src/adapter.ts compiles for local tests. It has no public route or page import. A test double can choose one approved public identifier and must retain the full deterministic answer. |
| E. Evidence | requiredRefs adds dependencies such as commencement, amendment, exemption pointers and authority links. supported checks the exact snapshot and editorial dates. evaluate refuses a partial rule. The disputed professional result is a referral. checkedRoute validates directory evidence before display. baseline.mjs covers reviewed data, traces, compiled routing, preparation and views. |
| F. Documents | src/validate.ts preflights size, signatures and raster bounds. src/reader.ts uses FileReader, bounded preview and a dedicated PDF worker. public/recognize.js invokes local Tesseract on explicit request. Isolated from rule inputs. |
| G. Session | Language, theme, questions and checked IDs live in RAM. Shared checklist items retain ticks across views. Clear session, reload and pagehide reset sensitive state. |
| H. Administration | Review source changes in Git. Rebuild, check registry and tests, review diff and restart. No web editor. |

## Business navigation

The [activity register](BUSINESS_COVERAGE.md) and [jurisdiction matrix](TRADE_AUTHORITY_RESEARCH.md) separate research from executable paths. routeQuestion uses intent plus ordered activity terms, clarification and refusal. It cannot supply the sole-owner, issuer, premises or eligibility facts. navigate returns one next step, a referral, an abstention or the key of a specific rule. Only a separately evaluated rule supplies checklist groups. No process inherits an entire city's paperwork from another source.

The directory includes the authority, scope, status, evidence and date gate. BIDA supports the local authority framework. Source keys control which office links and conflict notices appear. Registered review dates are editorial. Only a statutory source with a supported effective date can establish an individual rule. A directory reference alone supports routing. The [generated registry](LEGAL_RULE_REGISTRY.md) records both kinds.

[Preparation](DOCUMENT_PREPARATION.md) uses checklists derived from approved claims. Shared learner marks use the same keys across views. Business keys include the exact rule. A draft is assembled from vetted content, ticks and a fixed choice inside the browser, with a fresh date check. No saved-answer database or reader-to-rule connection exists.

## Failure and update model

The Node process eagerly snapshots allowlisted bytes. This costs roughly 18 MB of payload memory and avoids per-request filesystem access. Service worker version derives from core contents, worker source and lockfile. Installation checks core hashes before writing. Each cache use checks the expected URL and digest. A missing entry is repaired from the same version or fails closed with 503. A document load failure gives recovery instructions. A new worker waits for old clients to close. Optional vendor assets are fetched from the local server on demand and are outside the core hash guarantee. A damaged or outdated server build requires a rebuild. Neither a local digest nor HTTPS metadata authenticates a privileged local editor.

The publication window is editorial. On each decision the device date shifted by UTC+6 must fall inside the snapshot. Focus, visibility changes and a 30-second check refresh open views on day changes. A suspended or mis-set device can show stale material. Individual sources can change before cutoff. No live endpoint monitors legal change.

## Optional future paid path
Zero calls today. Define a server-owned account with signed-in session, entitlement (free, short duration, seven-day, monthly or prepaid), expiry, integer balances and append-only ledger. In one transaction lock account and global spend counter, validate idempotency key, reserve worst-case tokens and debit, execute once with deadline, settle actual usage and release the difference. Reconcile unknown outcomes before retries. Unique request and reversal IDs. Cache only public decisions keyed by version and locale. Enforce user, device abuse and global quotas server-side. Audit opaque events without prompts. No client is a billing authority.

For a hypothetical future feature at $1 per million input tokens and $4 per million output, 600 in + 100 out costs $0.001 per uncached call or $1 per thousand before tax, retries, hosting or review. With a 40% cache hit rate that becomes $0.60 per thousand. This illustration exceeds the current test adapter's default token cap. It grants no authority to purchase services. Obtain consent, actual rates and a privacy review before connecting any provider.
