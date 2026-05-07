# Tutorial 1 — Getting started

By the end of this tutorial you will have:

- moneymap running locally (or installed as a PWA from a deployed instance)
- Your real cards and accounts modeled with current balances
- One recurring monthly income and one monthly outflow defined
- A 5-year projection chart on screen

Time: ~10 minutes.

---

## 1. Run the app

Two options. Pick one.

### Option A — Local dev

```bash
git clone https://github.com/taovc/moneymap.git
cd moneymap
pnpm install
pnpm dev
```

Open `http://localhost:3000`.

### Option B — Use a deployed instance

If a maintainer or you have already deployed it, just open the URL. On mobile / desktop you'll see an "install app" prompt — accept it to add moneymap to your dock / home screen as a real PWA. From here on it works offline.

---

## 2. Pick a starting template

On first visit you'll see an onboarding wizard with three presets:

| Preset            | Who it's for                                        | What it preloads                                                       |
| ----------------- | --------------------------------------------------- | ---------------------------------------------------------------------- |
| **Student**       | Étudiant in France, low income, mostly Livret A      | One bank card, current account + Livret A                              |
| **Employee**      | Salaried in France with a few savings accounts      | One bank card, current + Livret A + LDDS                               |
| **Self-employed** | Freelancer / micro-entrepreneur with URSSAF / TVA    | Two cards, separate buffer accounts for URSSAF and TVA                  |

Pick the closest one. You can change anything afterwards. If none fit, pick "Empty" — you'll add accounts manually.

> 💡 None of these touch the network. They're just sets of pre-filled `Card` and `Account` records that get written to your IndexedDB.

---

## 3. Model your real cards

Go to **`/cards`**.

A card represents a physical bank or platform — for example "BoursoBank", "Crédit Agricole", "Revolut". Underneath each card sit one or more **accounts** (Compte Courant, Livret A, LDDS, PEA, Assurance vie, etc.).

Click **"+ New card"**, fill in:

- **Name** — free-form, e.g. "BoursoBank"
- **Color / icon** — purely cosmetic, picks an accent color from the design palette

Then under that card click **"+ Add account"**. For each account:

- **Type** — pick from the dropdown. Selecting `Livret A` will preload the rate (3% net, 22 950 € ceiling) and the no-tax flag.
- **Current balance** — what's actually in there today. Best practice: open the bank app, copy the balance.
- **Annual rate** — for savings accounts, the regulated rate. For PEL / Assurance vie / brokerage, your actual one.
- **Ceiling** — for regulated accounts (Livret A, LDDS, LEP, etc.) so the projection stops accruing interest above the cap.
- **Tax on interest** — `none` for regulated French accounts, `PFU 30%` for typical taxable accounts, custom rate for the rest.

Repeat for every real account you want to model. **Don't include money you don't actually have** — the more accurate the starting balance, the more useful the projection.

### Debt / loan accounts

You can also model debts as accounts with a negative balance. Set:

- **Negative balance** (e.g. -45 000 € for a 45k mortgage)
- **Annual rate** = the loan's interest rate
- **Tax on interest** = none

The projection engine treats negative balance + positive rate as compounding debt, which is exactly what a loan is.

---

## 4. Define one recurring inflow and one outflow

Go to **`/flows`**.

We'll define two recurring flows to give the projection something to roll forward.

### Income — salary

Click **"+ New workflow"**:

- **Name**: `Salary`
- **Schedule**: Monthly, day 27
- **Amount type**: Fixed, e.g. `3 000 €`
- **Source**: External (incoming)
- **Destination**: your `Compte Courant` account on the BoursoBank card

Save.

### Outflow — rent

- **Name**: `Rent`
- **Schedule**: Monthly, day 1
- **Amount type**: Fixed, e.g. `900 €`
- **Source**: your `Compte Courant`
- **Destination**: External (outgoing)

Save.

> 💡 You don't have to be exhaustive. Add the recurring flows you can name in 30 seconds. You can add the rest later as you remember them.

---

## 5. See your projection

Go to **`/projection`**.

You should see a curve representing your total wealth (or cashflow, depending on the toggle in the top bar) for the next 60 months. Hover any point to see the breakdown by account.

Try the **horizon** dropdown (1 / 3 / 5 / 10 years) to zoom out or in. Try the **per-account** toggle to see one curve per account stacked.

If the curve doesn't move (or moves in the wrong direction), it usually means:

- You have inflows but no outflows (or vice versa) — go back to `/flows` and balance them.
- An account ceiling is hit — the projection caps interest at the regulated ceiling. Use the per-account view to find which one.
- The horizon is too short — Livret A interest is monthly but in cents; one year shows a barely-visible bump.

---

## 6. Backup

Go to **`/settings`** → **Export JSON**.

A `moneymap-<timestamp>.json` file downloads. Save it somewhere you trust. This is your full database — if you switch browsers or wipe local storage, importing this file restores everything.

> 💡 The app never sends this file anywhere. The only way it leaves your machine is if you upload / share it yourself.

---

## Next steps

- [Tutorial 2](./02-workflows.md) — go deeper on workflows: percentages, triggered chains, custom dates.
- [Tutorial 3](./03-compare-scenarios.md) — clone your scenario and compare "stay the course" vs "what if I…".
