# Security Policy

## Supported versions

Only the latest `main` branch and the current beta deployment are supported. Older snapshots and earlier beta builds are not supported.

## Reporting a vulnerability

Please report vulnerabilities privately — do not open a public issue and do not disclose the details publicly until a fix is available.

- Use GitHub's private vulnerability reporting if it is offered on this repository's **Security** tab (**Report a vulnerability**).
- Otherwise, contact the repository owner through the owner's GitHub profile (<https://github.com/NafisAfzal>) and agree on a private channel before sharing any details. If you found an issue in the live site (<https://legalpath-bd.pages.dev>) and have no other route, that profile is the public point of contact.

A useful report includes: a description of the issue, reproduction steps or the affected path, and the expected versus observed behaviour. Please do not include personal data in a report.

Handling is best-effort: reports are acknowledged and validated, and accepted fixes land on `main` and are released through the same owner-controlled gate as any other change. No disclosure is expected before a fix is available unless user safety requires it.

## Security model

Facts about the current design, so reports can be scoped sensibly:

- **Browser-only static application in production.** There is no backend server, no database, no user accounts and no in-application analytics. All rule evaluation happens in the visitor's browser.
- **The local development origin** (`server.mjs`) binds to the loopback address only and serves built files read-only; it is not part of the production deployment.
- **External official links** open with `rel="noopener noreferrer"` in an isolated opener.
- **The optional document reader** validates files before use (type, size and dimension limits: 4 MiB, 4096 px per side, 6 MP for images; PDF preview limited to five pages; OCR limited to one image or page one with a 45-second timeout) and is isolated from the rule inputs — extracted text never influences decisions.
- **No credentials are stored in the repository.** The CI publish step reads deployment credentials from GitHub Actions secrets at run time, and every push or pull request runs an automatic verify job that includes a configuration scan. Publication requires an owner-controlled manual dispatch with an exact commit SHA and confirmation phrase; a push or a merge can never publish.
- Dependency advisories are checked by the CI audit step and by `npm audit`.

## Data handling — what is and is not collected

Three layers are distinguished, so claims stay precise:

- **The application itself** has no backend server, no database, no user accounts and no analytics, and nothing a visitor types is transmitted to the project. Answers, queries and ticks stay in tab memory in the visitor's browser and are cleared on reload; the optional draft is a local file the visitor controls.
- **The hosting provider** is not the application. The site is served by Cloudflare Pages, which, like any web host, processes HTTP requests at its edge and can log them (IP addresses, timing, requested paths) under its own policies. The application adds no analytics on top of that infrastructure.
- **The visitor's own browser** records visited pages in its history, which can reveal the topics viewed. This is noted in the application's privacy page ([PRIVACY.md](PRIVACY.md)).

Related documents: [SECURITY_THREAT_MODEL.md](SECURITY_THREAT_MODEL.md) and [PRIVACY.md](PRIVACY.md).

## Out of scope

- Social engineering or physical attacks
- Denial-of-service against the hosting edge
- Issues in third-party official sources that this guide merely links to
- Reports that amount to disagreement with legal content — those follow the evidence process in [CONTRIBUTING.md](CONTRIBUTING.md)