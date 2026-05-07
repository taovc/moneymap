# moneymap

> Local-first personal finance sandbox for managing multi-account wealth, recurring flows, and what-if simulations. France-focused — Livret A / LDDS / LEP / PEA / Assurance vie templates built in.

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)
[![Nuxt](https://img.shields.io/badge/Nuxt-4.x-00DC82?logo=nuxt.js)](https://nuxt.com/)
[![Vue](https://img.shields.io/badge/Vue-3.5-4FC08D?logo=vue.js)](https://vuejs.org/)
[![PWA](https://img.shields.io/badge/PWA-installable-5A0FC8?logo=pwa)](https://web.dev/learn/pwa/)
[![Local-first](https://img.shields.io/badge/Local--first-IndexedDB-blue)](https://www.inkandswitch.com/local-first/)

[简体中文](./README.zh-CN.md) · English

> **Try it free → [moneymap.tzstudio.cloud](https://moneymap.tzstudio.cloud)** — no signup, runs entirely in your browser.

---

## What is moneymap?

A pure-frontend SPA that lets you model your personal finances and project them years into the future — without connecting to a bank, without an account, without sending data to anyone. Everything lives in your browser's IndexedDB.

**Designed for** people in France with multi-account, high-tax setups (employees with savings spread across regulated accounts, freelancers juggling URSSAF / TVA reserves, expats managing both EUR and CNY assets), but the engine is generic enough to model any cash flow.

### What you can do

- **Model accounts**: cards (banks) → sub-accounts (Livret A, LDDS, PEA, Assurance vie, current accounts, debts) with per-account interest rates, ceilings, and tax flags (PFU 30% etc.).
- **Define recurring flows** (workflows): "20% of income → Livret A every month", "URSSAF quarterly draw on 25th", "rent → debit on 1st". Fixed amounts or percentages, monthly / quarterly / yearly / custom dates / triggered by another flow.
- **Project forward**: pick a horizon (1, 3, 5, 10 years), see the month-by-month balance curve per account and aggregated. Goal lines overlay.
- **Compare scenarios**: clone the current state, tweak workflows ("what if I pay off the loan early?", "what if I switch to PEA?"), see two curves side by side.
- **Step the simulator**: month-by-month playback with the ability to pause, modify, and rewind.
- **Insights**: Sankey of cash flow, monthly bars, donut breakdown, auto-generated insights (saturated regulated accounts, idle buffers, suspicious volatility).
- **Export**: pretty Markdown report. Useful for handing context to a financial advisor — or to ChatGPT / Claude for optimization (the app comes with a tuned prompt; paste the YAML back in to apply).

### What it deliberately doesn't do

- ❌ **Never connects to your bank.** No DSP2, no Bridge, no Plaid. You enter balances yourself; you stay in control. ([ADR-0001](docs/adr/0001-pure-local-no-backend.md))
- ❌ **No backend, no account, no cloud sync.** Backup = JSON export → save where you want.
- ❌ **No analytics, no error reporting.** Zero outbound network requests. Lock CSP to `default-src 'self'` and the app still works.
- ❌ **No built-in LLM tokens.** AI assistance is a copy-paste loop ([ADR-0006](docs/adr/0006-ai-external-loop.md)) — bring your own ChatGPT / Claude tab.

---

## Quick start

```bash
git clone https://github.com/taovc/moneymap.git
cd moneymap
pnpm install
pnpm dev   # http://localhost:3000
```

Tested on Node 20+ and pnpm 10+.

### Build for production

```bash
pnpm generate            # static site → .output/public/
# or
pnpm build               # Node SSR → .output/server/
```

The generate output is a plain static folder. Drop it on Vercel, Netlify, GitHub Pages, Cloudflare Pages, or any CDN — there are no environment variables, no runtime config, no backend.

---

## Stack

| Layer        | Pick                                                          | Why                                                                |
| ------------ | ------------------------------------------------------------- | ------------------------------------------------------------------ |
| Framework    | Nuxt 4 + Vue 3.5 + TypeScript                                 | File routing, SSG, PWA wiring all out of the box                   |
| UI           | Tailwind 4 + PrimeVue 4.5 (unstyled) via Volt                 | Behavior from PrimeVue, visual control via design tokens           |
| State        | Nuxt `useState()` + composables                                | No Pinia ([ADR-0003](docs/adr/0003-no-pinia-use-state.md))         |
| Persistence  | Dexie 4 (IndexedDB)                                            | Local-first ([ADR-0001](docs/adr/0001-pure-local-no-backend.md))   |
| PWA          | `@vite-pwa/nuxt` + Workbox                                     | Offline-capable, installable                                       |
| i18n         | `@nuxtjs/i18n` (en / zh / fr)                                  | Default English, browser detection on first visit                  |
| YAML         | `js-yaml`                                                      | AI loop round-trip ([ADR-0007](docs/adr/0007-yaml-roundtrip-id-preservation.md)) |
| Money        | Integer cents, never floats                                    | ([ADR-0004](docs/adr/0004-cents-as-integers.md))                   |

---

## Documentation

- 📐 [**ARCHITECTURE.md**](docs/ARCHITECTURE.md) — module map, projection engine, scenario isolation
- 🧭 [**PRODUCT.md**](docs/PRODUCT.md) — what the product does and who it is for
- 🛠️ [**TROUBLESHOOTING.md**](docs/TROUBLESHOOTING.md) — gotchas you only hit once (and that we wish we hadn't)
- 📜 [**ADRs**](docs/adr/README.md) — every significant tech decision and the alternatives we rejected
- ⚙️ [**operations/deployment.md**](docs/operations/deployment.md) — how to ship the static build

### Tutorials

- [Tutorial 1 — Set up your first scenario](docs/tutorials/01-getting-started.md)
- [Tutorial 2 — Recurring flows (workflows) explained](docs/tutorials/02-workflows.md)
- [Tutorial 3 — Compare scenarios side by side](docs/tutorials/03-compare-scenarios.md)
- [Tutorial 4 — Use ChatGPT / Claude to optimize](docs/tutorials/04-ai-loop.md)
- [Tutorial 5 — Self-host](docs/tutorials/05-self-host.md)

---

## Privacy & security

- Everything runs in your browser. The app never sends a network request after the initial page load (apart from PWA service worker cache fetches against the same origin).
- The whole bundle is static. There is no server holding your data.
- Backup = `Settings → Export JSON`. Restore = `Settings → Import JSON`.
- Recommended CSP: `default-src 'self'`. See [docs/operations/deployment.md](docs/operations/deployment.md#csp-建议).
- We have no error reporting, no analytics, no third-party scripts. If you want to add Sentry or similar, it's a deliberate decision that requires reasoning ([docs/integrations/README.md](docs/integrations/README.md)).

---

## Contributing

Issues and PRs welcome. Before opening a PR for anything beyond a small fix, please:

1. Skim [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and the relevant ADR.
2. Open an issue describing the change first if it touches the projection engine, persistence schema, or the AI prompt contract — these are load-bearing.
3. Run `pnpm typecheck` before pushing.
4. Keep PRs scoped: one feature or fix per PR.

For new architectural decisions (e.g., adopting a new dependency, changing how data is persisted), copy [docs/adr/template.md](docs/adr/template.md) and submit the ADR alongside the code.

---

## License

MIT — see [LICENSE](./LICENSE).

The Livret A / LDDS / PEA / etc. account templates encode publicly known French regulatory parameters (rates, ceilings, tax treatment) as of the last release. **They are not financial advice**, may be out of date, and should be verified against the official Service Public / URSSAF / your bank before relying on them for real decisions.
