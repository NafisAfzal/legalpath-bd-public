# Trust boundaries and release gates
Assets include legal accuracy, document bytes, activity, browser storage and any future spending authority. Adversaries include a malicious file author, another origin targeting localhost, a stale cache, a compromised upstream package and a misleading prompt. Treat all as untrusted.

| Boundary | Control and verification target |
|---|---|
| Browser to loopback | Exact host, static allowlist, GET/HEAD only, timeouts and no cross-origin API. Reject path traversal and query strings. No state-changing route, cookies, redirects or URL proxy. |
| Query to DOM | Bound input, match literal aliases, render with text nodes, restrictive CSP, block frames and referrers. No document-derived HTML, SQL or shell execution. |
| Sources to rules | Version pins, permitted hosts, dates and claim IDs. Separate disputed material, abstain on missing support. Git review is a privileged action. |
| File to parser | [OWASP upload guidance](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html). No upload handler, validate MIME, signature, size and dimensions. Limit time and pages. Release workers and clear previews. No active PDF viewing or remote OCR. |
| Browser cache | A versioned service worker checks core file digests on install, retrieval and repair. Cache only approved public files. Inputs stay in memory. Disable form autocomplete and spellcheck for sensitive text. Browser and OS caches, extensions and crash dumps are outside application control. |
| Supply chain | Lock dependencies, avoid install scripts, audit advisories, inspect bundle and restrict worker paths. Recheck before releases. |
| Future accounts and paid features | Require TLS, server-side ownership checks, CSRF tokens and Origin checks, rotated HttpOnly Secure SameSite sessions, secret store, bounded quotas and atomic ledger. No such service enabled. |

## Local verification checklist

- [x] Inspect fixed file list, headers, strict numeric Host, methods, request budget and timeout controls.
- [x] Exercise missing citations, conflicting sources, release expiry and a mixed cache.
- [x] Test synthetic file limits, cancellation, corruption, recovery and session clearing.
- [x] Check disabled provider, synthetic reservations, timeout, rejected output and bounded audit.
- [x] Run project heuristic scans and npm audit. See [SECURITY.md](SECURITY.md) for the security policy and reporting routes.

There are no credentials, account resources, mutations, payment endpoints, SQL queries or network importers in the served application. Login, authorization, CSRF, server-side record access and SSRF require reassessment if any such capability is added. All local users who can reach port 4173 can access the public snapshot. Local process compromise, privileged filesystem tampering and malicious browser extensions are outside this model.

## Public release checklist
- [ ] Independent legal sign-off and documented update owner
- [ ] Security review of parser isolation and resource exhaustion on budget phones
- [ ] Privacy notice, consent and retention review for any changed data flows
- [ ] TLS, hosting, incident response, rollback exercise and deployment approval
- [ ] Re-run scans, tests and assistive-technology checks against final build
