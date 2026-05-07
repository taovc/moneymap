# Security policy

## Threat model

moneymap is a **pure-frontend, local-first** application. Practically:

- The whole app is static HTML / JS / CSS. There is no backend, no database we control, no API to attack.
- Your data lives in your own browser's IndexedDB. We don't have a copy. We can't have a copy — we never see your traffic.
- The app makes **no outbound network requests** after the initial page load. The only requests it makes are same-origin fetches the service worker uses to cache its own assets.
- If you self-host, the same applies. Each visitor's data stays in their own browser.

So most of the classic web threats don't really apply: there's no auth bypass, no SQL injection, no SSRF, no privilege escalation across users, no leaked secrets in our infrastructure (because there is no infrastructure of ours).

## What is in scope

We're still interested in reports of:

- **XSS-able input paths** — a workflow name, transaction memo, or imported JSON / YAML field that lets injected HTML/JS execute in another part of the app.
- **Data corruption via crafted input** — e.g. a malformed JSON export that, when re-imported, can wedge IndexedDB or write into wrong keys.
- **Service-worker cache poisoning** — situations where a stale or corrupted SW cache could persistently serve compromised assets without an obvious recovery path.
- **Supply-chain risk on dependencies** — if you spot a dependency we're using that has a known unfixed CVE relevant to our usage, please tell us.
- **PWA / offline edge cases** that could expose data the user reasonably expected to be cleared (e.g. the data persists after "log out" — though we don't have a log out concept by design).

## What is out of scope

- "You don't have rate limiting" — we have no server endpoints.
- "You don't have authentication" — by design.
- "You don't encrypt data at rest" — IndexedDB is in the user's browser; encryption is the OS / disk layer's responsibility, not ours. We're not a vault product.
- "Anyone with access to my computer can read my data" — yes, this is the threat model of any local app. If you need at-rest encryption on your machine, use FileVault / BitLocker / LUKS.
- Deployment-specific issues on a host we don't operate — please report those to the host (Vercel, Netlify, etc.) or to whoever maintains the self-hosted instance.

## How to report

For anything sensitive, please **don't** open a public GitHub issue.

Instead, email the maintainers — see the contact in the repository's main GitHub profile, or open a private security advisory on the GitHub repo (`Security` tab → `Report a vulnerability`).

Include:

- A description of the issue and what makes it security-relevant.
- Steps to reproduce, ideally with a minimal scenario JSON or input.
- Browser + version where you observed it.
- Any speculation about impact (we'll evaluate independently).

## Response

We aim to acknowledge reports within 72 hours and provide a fix or mitigation timeline within 7 days for confirmed issues. Given moneymap is a volunteer-maintained open-source project, this is best-effort, not a contractual commitment.

For confirmed issues:

- We'll publish a fix in a regular release.
- If the issue is severe and affects users at rest (e.g. data corruption from imported file), we'll add a `TROUBLESHOOTING.md` entry with rollback / recovery instructions.
- We may credit you in the release notes if you'd like.

## Privacy

We aren't logging anything because there's no server doing logs. The privacy guarantee is structural — we couldn't betray it even if we wanted to without changing the architecture (which would require an ADR superseding [ADR-0001](docs/adr/0001-pure-local-no-backend.md), a public visible change).
