# Contributing to moneymap

Thanks for considering a contribution. moneymap is small enough that a clear bug report often beats a half-baked PR — don't feel pressured to send code for everything.

## Before you start

1. **Read the relevant ADR.** The [docs/adr/](docs/adr/) folder explains *why* we made the load-bearing choices (no backend, IndexedDB, no Pinia, AI external loop, etc.). If your change conflicts with an accepted ADR, the right move is usually to write a new ADR proposing the supersession, not to ship a contradicting PR.
2. **Skim [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)** if you're new — especially section 4 (engines) and section 5 (rendering flow).
3. **Open an issue first** for anything beyond a small fix. Particularly important if you're touching:
   - the projection engine (`utils/projection-engine.ts`)
   - the workflow expansion (`utils/workflow-engine.ts`)
   - the IndexedDB schema (`utils/db.ts`)
   - the AI prompt contract (`utils/ai-prompts.ts`, `utils/scenario-yaml.ts`)

## Working on the code

```bash
pnpm install
pnpm dev          # http://localhost:3000 with HMR
pnpm typecheck    # nuxt prepare && vue-tsc --noEmit
pnpm generate     # static build, output in .output/public/
```

Conventions:

- **Money is integer cents.** Never store floats. See [ADR-0004](docs/adr/0004-cents-as-integers.md).
- **Dates are ISO strings** (`YYYY-MM-DD`). Use `date-fns` for arithmetic; never store `Date` objects.
- **Mutate via copy.** Don't reassign fields on existing records — return a new object. The repository helpers do this for you.
- **Tailwind 4 + Volt wrappers.** Don't import raw PrimeVue components — use the wrappers in `volt/`. See [ADR-0005](docs/adr/0005-volt-wrappers.md).
- **Composables are namespaced** with `useState("mcs:<feature>:<sub>")` keys. See [TROUBLESHOOTING.md §8](docs/TROUBLESHOOTING.md).

## Committing

Use [Conventional Commits](https://www.conventionalcommits.org/):

```
feat(projection): add per-account interest breakdown card
fix(workflow-engine): respect quarterly schedule on Q1
docs(adr): supersede 0008 with new scenario isolation strategy
chore(deps): bump nuxt to 4.5.0
```

Scopes are loose; pick whichever module/area is the dominant one for the change.

## Pull requests

- One feature or fix per PR. If you find unrelated cleanup along the way, save it for a follow-up PR.
- Run `pnpm typecheck` before pushing — known existing type errors are listed in `.github/workflows/ci.yml`; don't add new ones.
- Update docs in the same PR. Code and docs drift quickly when split.
- The PR description should answer: **what** changed, **why** it changed, and **how** to verify it. A 30-second test plan is usually enough.

## Adding an ADR

When you're making a non-trivial architectural choice, copy [docs/adr/template.md](docs/adr/template.md) to a new file numbered after the highest existing one (e.g. `0009-...`). Fill in:

- **Context** — what's the situation
- **Decision** — what you're choosing
- **Alternatives considered** — what you rejected and why
- **Consequences** — pros/cons, what breaks downstream

Keep it brief. ADRs are decision records, not essays.

## Reporting bugs

Include:

- **What you did** (steps that reproduce)
- **What you expected**
- **What actually happened**
- **Browser + version** (Chrome 130 vs Safari 18 matters for IndexedDB / PWA quirks)
- **Console errors** (DevTools → Console screenshot)
- **A JSON export** if the bug is data-related, with sensitive amounts replaced — `Settings → Export JSON`

## Code of conduct

Be kind. Don't harass anyone. If someone's behavior makes the project unpleasant, open an issue or email a maintainer privately.

## License

By contributing, you agree your contributions will be licensed under the MIT License — see [LICENSE](LICENSE).
