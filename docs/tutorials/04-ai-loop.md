# Tutorial 4 — AI loop with ChatGPT or Claude

> moneymap doesn't have a built-in LLM — by design ([ADR-0006](../adr/0006-ai-external-loop.md)). Instead, the app prepares a focused prompt and parses the LLM's response back into a diff. Bring your own ChatGPT / Claude tab.

By the end you'll be able to:

- Export your scenario as YAML + a tuned prompt
- Get optimization suggestions from any LLM
- Preview the changes (3 tabs: text diff, Sankey, curve)
- Accept and apply, with workflow IDs preserved cleanly

Time: ~5 minutes per round.

---

## Why this design

The alternative would be: ship moneymap with an OpenAI / Anthropic key embedded, charge users for tokens, run a proxy backend.

We chose not to because:

- **Privacy.** Your scenario YAML is your financial life. Sending it through our proxy means we can read it. Sending it through *your own* ChatGPT / Claude tab means only you and OpenAI / Anthropic see it — same as if you'd typed it manually, no extra trust party.
- **Cost.** We don't want to charge for tokens or eat the bill ourselves. Most users already have a paid LLM subscription.
- **Local-first.** Adding a proxy backend breaks [ADR-0001](../adr/0001-pure-local-no-backend.md). We keep the app shippable as static files anywhere.
- **Model freedom.** You pick the LLM that works best — GPT-5, Claude Opus, or whatever's current. You're not locked to whatever we hardcoded.

The cost is one extra copy-paste step. We think it's worth it.

---

## Step 1 — Open the AI loop drawer

Go to **`/export`**. Find the **"Optimize with AI"** button (it might be labeled "AI 优化" / "Optimiser avec l'IA" depending on locale).

A drawer opens with three sections:

1. **Your scenario as YAML** — a clean, human-readable representation
2. **Prompt** — pre-tuned system + user instructions
3. **Optional question box** — if there's a specific thing you want optimized

---

## Step 2 — Add a question (optional but recommended)

The default prompt asks for "general optimization." You'll get more useful answers with a specific question:

- "I have 8 000 € sitting in Compte Courant earning nothing. What should I do?"
- "Should I prioritize PEA or Assurance vie given my situation?"
- "Am I over-saving in Livret A?"
- "Look at my workflow set for redundancy or contradictions."

Type into the question box. The prompt updates live.

---

## Step 3 — Copy and paste into your LLM

Click **"Copy"**. A button confirms the clipboard copy.

Open ChatGPT, Claude, or any LLM that handles long context. Paste. Wait.

> ⚠️ **Long context matters**. The prompt + your YAML can be 5–10k tokens. Make sure your model handles it (GPT-5, Claude Opus / Sonnet, Gemini 2.5 all do). Free-tier ChatGPT might truncate.

---

## Step 4 — Read the LLM's response

A good response will have three parts:

1. **A complete YAML block** with the proposed new workflow set
2. **A "rationale" multi-line string field** on each changed workflow explaining why
3. **A free-form summary** at the bottom: strategy, action items, things you should do manually

The prompt asks the LLM to **preserve workflow IDs** for unchanged workflows so the diff stays clean. New workflows get an `id: new-...` prefix. Deleted ones simply don't appear in the output.

If the response looks weird (no YAML, partial YAML, ID changes everywhere), the LLM didn't follow the format. Just ask it: "please reformat strictly per the spec." That usually fixes it.

---

## Step 5 — Paste back

Back in moneymap, the same drawer has an **"Apply YAML"** input. Paste the LLM's full response (or just the YAML block — the parser is forgiving).

You'll see three preview tabs:

- **Diff** — text-level diff: what's added (green), changed (yellow), removed (red). Each changed workflow shows the LLM's `rationale:` field as the explanation.
- **Sankey** — cash flow Sankey before vs. after.
- **Curve** — projection curve before vs. after, on the same chart.

Spend a minute looking at all three. The Sankey is great for spotting routing changes. The curve is great for the headline impact.

---

## Step 6 — Decide & apply

Three buttons:

- **Apply** — commits the changes to the active scenario. Old workflows are replaced with the new set.
- **Apply as new scenario** — creates a clone and applies there. Recommended if you want to preserve the original.
- **Cancel** — throw away the suggestion.

> 💡 The first time you do this, **always apply as new scenario**. You can always promote later. You can never recover the original from `apply` once committed (well — you can, from the JSON backup you took at the end of [Tutorial 1](./01-getting-started.md), right?).

---

## Working with the prompt directly

The prompt is in [`utils/ai-prompts.ts`](../../utils/ai-prompts.ts) (`buildOptimisePrompt`). You can:

- Read it to understand what the LLM is being asked
- Tweak it for your project (e.g. fork moneymap and change the optimization priorities)
- Use it standalone if you just want the YAML representation without the app

Things the prompt asks the LLM to consider:

- Maximize buffer interest (prefer Livret A / LEP / LDDS up to ceilings)
- Don't squash savings cycles (a buffer that flows in then out monthly is a feature, not redundancy)
- Suggest opening new account types only as text recommendations, not as YAML inserts (since opening an account is a real-world action)
- Preserve IDs for diff hygiene ([ADR-0007](../adr/0007-yaml-roundtrip-id-preservation.md))

---

## Iteration tips

- Run the loop **multiple times with different questions**. The first round catches the obvious things. Round two ("now look at debt strategy") catches more.
- **Try multiple LLMs** for divergent thinking. Claude tends to be more conservative, GPT more aggressive about reallocation. Useful to see both.
- **Keep a "before AI" scenario** — clone before applying. Six months later you can compare what the AI suggested with what actually happened.

---

## Next

- [Tutorial 5](./05-self-host.md) — deploy moneymap to your own domain.
