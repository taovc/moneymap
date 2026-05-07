# Tutorial 2 — Workflows in depth

> Workflows are the heart of the projection engine. This tutorial walks through every workflow shape you might need.

By the end you'll be able to express:

- Fixed monthly draws
- Percentage-of-source transfers
- Quarterly / yearly schedules (URSSAF, TVA)
- Custom-date events (annual bonus, scheduled gifts)
- Triggered chains ("when salary lands, route 20% to Livret A")
- Volatility and probability modifiers

---

## What a workflow actually is

A **workflow** is a rule that says: *"under condition C, on schedule S, move amount A from source X to destination Y."*

The engine "expands" workflows into concrete monthly events when it runs the projection. If you have 4 workflows over a 5-year horizon, the engine computes ~240 events, sorts them by date, applies them month-by-month, and accrues interest in between.

Code-wise: see [`utils/workflow-engine.ts`](../../utils/workflow-engine.ts) for the expansion logic and [`utils/projection-engine.ts`](../../utils/projection-engine.ts) for the monthly rollup.

---

## Pattern 1 — Fixed amount, monthly

The simplest case. Every month on day D, move €X from A to B.

```
Name:        Rent
Schedule:    Monthly, day 1
Amount:      Fixed, 900 €
Source:      Compte Courant
Destination: External
```

Use this for: rent, subscriptions, fixed transfers.

---

## Pattern 2 — Percentage of source balance

```
Name:        Sweep idle cash to Livret A
Schedule:    Monthly, day 28
Amount:      Percent, 10% of source balance
Source:      Compte Courant
Destination: Livret A
```

On day 28 each month, the engine reads the current Compte Courant balance, takes 10%, and moves it. If the balance is small that month, the transfer is small. If it's large, the transfer is large.

Use this for: automatic savings sweeps, "always keep N% of liquid cash in regulated accounts."

> ⚠️ Percent on source uses the **balance at the moment the workflow fires**, after all earlier-in-month events. Workflow ordering by date matters.

---

## Pattern 3 — Quarterly / yearly schedule

URSSAF for freelancers. TVA. Yearly bonus.

```
Name:        URSSAF cotisations
Schedule:    Quarterly, day 25  (Jan / Apr / Jul / Oct)
Amount:      Fixed, 2 400 €     (your URSSAF estimate)
Source:      URSSAF buffer account
Destination: External
```

For an annual bonus:

```
Name:        Annual bonus
Schedule:    Yearly, December 15
Amount:      Fixed, 2 000 €
Source:      External
Destination: Compte Courant
```

---

## Pattern 4 — Custom dates

For events that don't follow a regular cadence — wedding budget across 3 specific months, scheduled gifts, planned big purchases.

```
Name:        Wedding payments
Schedule:    Custom dates: 2026-06-01, 2026-08-15, 2027-02-01
Amount:      Fixed, 5 000 € each
Source:      Wedding savings
Destination: External
```

The engine expands this to exactly three events on those dates. Anything else: nothing.

---

## Pattern 5 — Triggered chain

The most powerful pattern. "When workflow X fires, also fire workflow Y" — useful for routing income.

```
Workflow A:   Salary
              Schedule: Monthly, day 27
              Amount:   Fixed, 3 000 €
              Source:   External
              Destination: Compte Courant

Workflow B:   Save 20% of salary to Livret A
              Schedule: Triggered by Workflow A
              Amount:   Percent of trigger amount, 20%
              Source:   Compte Courant
              Destination: Livret A
```

Now whenever Salary lands, B automatically fires the same day, computes 20% of that month's salary, and moves it.

You can chain triggers: A → B → C. The engine resolves them in declaration order and prevents cycles.

Use this for: "every paycheck, do this routing", "when bonus comes in, save half", complex routing trees.

---

## Pattern 6 — Volatility & probability

Two optional modifiers on any workflow:

- **Volatility** (0–100%) — randomly perturbs the amount each occurrence. 20% volatility on a `1 000 €` workflow gives draws roughly in `[800 €, 1 200 €]` (uniform-ish). Use for "I spend on average X but it varies."
- **Probability** (0–100%) — chance that a given occurrence fires at all. 60% probability on a monthly workflow means roughly 60% of months it actually happens.

Both are deterministic: the projection uses a seeded RNG so re-running gives the same numbers. Switch the seed in `/settings` to see a different draw.

> 💡 Volatility / probability are not Monte Carlo (yet). They produce one realization per run. The infrastructure is in place for full Monte Carlo on the roadmap, but currently only one path is shown.

---

## Editing tips

- **Sort workflows by impact first**, not alphabetically. The list view shows monthly impact in the right column.
- **Tag workflows** (groceries, bills, fun) for the Insights view to slice by tag.
- **Archive instead of delete** — archived workflows stop firing but remain visible in history. Useful when a recurring expense ends but you still want to see it on past months.
- **Use percent + ceiling** to express realistic patterns: "Save 20% but don't exceed 200 €" requires two workflows or a custom calculation; we'll likely add a built-in ceiling field, see the [roadmap](../adr/README.md).

---

## Next

- [Tutorial 3](./03-compare-scenarios.md) — clone scenarios to compare alternatives.
- [Tutorial 4](./04-ai-loop.md) — let an LLM suggest improvements to your workflow set.
