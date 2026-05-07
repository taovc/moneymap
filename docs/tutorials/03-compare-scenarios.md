# Tutorial 3 — Compare scenarios

> Scenarios let you keep "current life" untouched while exploring alternatives. The most useful page in the app for actual decisions.

By the end you'll know how to:

- Clone the current scenario
- Diverge two paths ("stay the course" vs. "do X")
- See both curves on the same chart
- Decide which one to commit to (or stay in compare mode forever)

---

## What a scenario is

A scenario is a **named bundle** of:

- workflows
- one-off transactions
- goals

…sharing the same set of cards / accounts (those are global).

When you clone a scenario, the new one starts as a perfect copy and diverges only when you edit it. This is the right semantic for "what if I…" questions: same starting point, different futures.

> ⚙️ Implementation note: cards and accounts are intentionally global, not per-scenario. We tried per-scenario isolation in v1 and rolled it back — see [TROUBLESHOOTING.md §1](../TROUBLESHOOTING.md) for why. The user mental model is "same starting state, different futures."

---

## Step 1 — Find the scenario picker

Top bar, you'll see a small pill labelled with the active scenario name (default: "Default"). Click it to see the scenario menu.

If the pill isn't visible, you only have one scenario — clone-then-rename will create the second one and the pill appears.

---

## Step 2 — Clone the current scenario

In the scenario menu, click **"Clone current"**.

Name it something concrete, not generic:

- ✅ `Pay loan early`, `Switch to PEA`, `Quit job in 18 months`
- ❌ `Test`, `Scenario 2`, `New`

The clone becomes active immediately. You're now editing the clone, not the original. The pill updates.

---

## Step 3 — Diverge

This is where you actually change something. Some examples to make it concrete:

### Example A — "Pay off the loan early"

In the cloned scenario, on `/flows`:

- Add a new workflow: monthly extra repayment from `Compte Courant` to your loan account, 500 €/month.

That's it. The original scenario doesn't have this workflow; the clone does.

### Example B — "Switch from PEL to PEA"

- In the clone, archive the workflow that funds PEL.
- Add a new workflow that routes the same amount into your PEA.

### Example C — "Quit job in 18 months"

- In the clone, add a custom-dates workflow that zeroes out the salary on month 18 onward (or set salary to a lower freelance income from month 19).

---

## Step 4 — Compare on the projection page

Go to **`/projection`**.

In the toolbar, find the **"Compare with"** dropdown and pick the original scenario (or any other scenario you have).

You'll now see two curves on the same chart, color-coded by scenario. The legend tells you which is which. Hover any month to see both balances side by side.

What to look for:

- **Crossover point** — when does the alternative pull ahead (or fall behind)? If you're paying off a loan, the saved-interest pulls you ahead late; if you're maximizing PEA, the higher returns pull you ahead even later but more.
- **Worst-case month** — alternatives often cause a temporary dip (extra principal payments deplete liquid cash). If that dip is below your safety floor, the alternative is risky regardless of the long-term gain.
- **Steady-state delta** — the gap between curves at the horizon. That's the headline number.

---

## Step 5 — Decide

Three reasonable outcomes:

1. **Commit**: the alternative wins, switch the active scenario to the clone, possibly delete or archive the original.
2. **Reject**: the alternative loses or is too risky, switch back to the original, archive the clone (keep it as a record of the analysis).
3. **Keep both forever**: maintain "current" and "if everything goes well" as parallel scenarios for ongoing comparison. Many users do this.

> 💡 Goals are scenario-scoped too. If your goal is "100k by 2030", set it on the original. The compare view shows the goal line on both curves so you can see which scenario reaches it first.

---

## Common gotchas

### "I cloned but the curves are identical"

You haven't diverged yet. The clone starts as a perfect copy. Edit a workflow in the clone and the curves will separate.

### "The compare view shows €0 for one scenario"

Likely the workflow set is empty (you cleared it instead of cloning the existing). Re-clone from a populated scenario.

### "Cards / accounts changed in one scenario don't show in the other"

That's expected. Cards and accounts are global. Workflows / transactions / goals are per-scenario. If you want one-off scenario-only balance changes, model them as transactions instead.

### "Changing accounts or balances changes both scenarios"

See above. By design — you'd rarely want to compare two futures with different starting balances; that's not a what-if, it's two unrelated calculations. If you need it, export the original to JSON, change the balance, and import as a separate session.

---

## Next

- [Tutorial 4](./04-ai-loop.md) — get LLM-generated optimization suggestions for either scenario.
