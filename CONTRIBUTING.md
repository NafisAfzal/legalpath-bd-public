# Contributing to LegalPath BD

Thank you for considering a contribution. LegalPath BD gives source-backed legal and compliance guidance for Bangladesh, so the bar for changes is evidence, not opinion. Please read this guide before opening a pull request.

## Ground rules

1. **Evidence first.** Every rule, reading or procedure must trace to a registered official source. Editorial summaries carry no professional approval, and no contribution may present them as legal advice.
2. **Abstain rather than guess.** If a topic has no verified source, the correct behaviour is a referral or an unsupported notice — never a fabricated answer.
3. **Small, verifiable changes.** Keep pull requests focused; do not mix unrelated refactoring with behaviour changes.
4. **No personal data.** Tests and screenshots must use synthetic inputs only.

## Ways to help

- Bug fixes with a failing test or reproducible steps
- Corrections to existing Bangla or English copy, backed by the registered source
- New readings or rules **with** a complete source-register entry (see below)
- Test coverage, accessibility and performance improvements
- Documentation fixes (diagrams, README, this file)

## Out of scope without prior discussion

- New local authorities or business domains (they require full source research)
- Dependency upgrades or new dependencies
- Anything touching the deployment pipeline or credentials
- Changes that weaken evidence gating, abstention or the editorial window

## Development setup

Prerequisites:

- **Node.js ≥ 24.14.1** (see `engines` in `package.json`) and npm
- **Chrome** — required for the browser test suites

```powershell
npm ci --ignore-scripts --no-fund
npm run build
npm start
```

Open <http://127.0.0.1:4173>. The development server binds to loopback only and serves built files read-only; restart it after rebuilding, and close and reopen all application tabs to activate a new service worker.

## Workflow

1. Open an issue first for anything beyond a trivial fix, and agree on scope.
2. Branch from `main` (`fix/…`, `docs/…`).
3. Make the change and get `npm run verify` passing locally.
4. Open a pull request against `main`. The **verify** job (dependency audit, typecheck, build, lint, unit tests, manifest, browser and accessibility checks, configuration scan) runs automatically on every PR.
5. Owner review checks evidence, scope and legal accuracy. A merge runs verify again on `main` but **can never publish**; production publication is a separate owner-controlled manual dispatch, not part of the contribution flow.

![Contribution workflow](assets/diagrams/contribution-workflow.png)

## Evidence rules for legal content

When adding or changing a rule or reading:

- Add or update a row in [`LEGAL_SOURCE_REGISTER.csv`](LEGAL_SOURCE_REGISTER.csv): authority, locator, official URL, retrieval date and a review deadline.
- Register the reading in [`LEGAL_RULE_REGISTRY.md`](LEGAL_RULE_REGISTRY.md) and reflect it in the rule engine so the evidence gate can enforce it.
- Link official pages with `rel="noopener noreferrer"`.
- If sources conflict (as with the professional-driver age pages), surface the conflict with both links instead of choosing silently.
- Respect the editorial window: results outside the window are withheld by design.

## Style

- TypeScript with the project's strict typecheck (`npm run typecheck`).
- Biome lint (`npm run lint`) must pass; follow the existing formatting.
- Browser tests use synthetic data and local ephemeral ports; keep them deterministic.

## Diagrams and screenshots

- Diagram sources are Mermaid files in `docs/diagrams/`; rendered SVG and PNG previews live in `assets/diagrams/`. Update the source first, then regenerate the previews.
- Screenshots in `assets/screenshots/` are asserted captures from the running app (zero page errors, zero external requests, synthetic inputs, verified viewports). Never publish hand-edited, mocked or fabricated images; recapture with the same assertion process instead.

## Reporting security issues

Do not open public issues for vulnerabilities. Follow the private reporting process in [SECURITY.md](SECURITY.md).

## License note

This project is **not open source**. No open-source licence (MIT, Apache, GPL, BSD or any other) is granted, implied, or planned, and all rights are reserved by the copyright owner. **No contribution licensing terms exist.** Submitting a pull request does not grant you any rights in this project, and it does not grant the owner any rights to your submission: nothing you submit may be merged, used or redistributed until the owner explicitly agrees written terms with you. Submissions are reviewed at the owner's discretion (see [Workflow](#workflow)); do not submit work expecting it to be merged or licensed. If you would like to help, contact the owner first and wait for written terms.