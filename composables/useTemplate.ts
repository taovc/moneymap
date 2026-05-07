/**
 * Apply a starter template to the current scenario:
 * - Creates one card
 * - Seeds N accounts under it
 * - Seeds M workflows wired up (TRIGGERED_BY parents are remapped to
 *   actual ids after creation)
 *
 * If the user already has data, we add the template alongside (we don't
 * wipe). The first-run flow on the home page is what calls this when
 * everything is empty.
 */
import type { Schedule } from "~/types/types";
import {
  findScenarioTemplate,
  type ScenarioTemplate,
  type WorkflowSeed,
} from "~/utils/scenario-templates";

/**
 * Optional overrides applied during template seeding. Lets the onboarding
 * wizard collect a few key numbers from the user without requiring them
 * to edit the data after the fact.
 */
export interface TemplateOverrides {
  monthlyIncomeCents?: number;
  monthlyRentCents?: number;
  monthlyLivingCents?: number;
  cashBalanceCents?: number;
  savingsBalanceCents?: number;
}

export function useTemplate() {
  const cards = useCards();
  const accounts = useAccounts();
  const tags = useTags();
  const workflows = useWorkflows();
  const profile = useProfile();
  const scenario = useScenario();

  /**
   * Apply the template under a freshly-created card. Returns nothing —
   * the caller refreshes the relevant stores afterwards.
   *
   * `overrides` lets the wizard inject user-supplied numbers; the function
   * routes each override to the matching seed by `role`.
   */
  async function apply(
    templateId: string,
    overrides: TemplateOverrides = {},
  ): Promise<void> {
    const tpl = findScenarioTemplate(templateId);
    if (!tpl) throw new Error(`Template not found: ${templateId}`);

    // Make sure scenario is booted (so we have an active scenarioId)
    await scenario.boot();

    // 1. Create the card
    const card = await cards.create({
      name: tpl.cardName,
      bank: tpl.cardBank,
      accentColor: tpl.cardTone,
      monogram: tpl.cardMonogram,
    });

    // 2. Seed accounts; build name → id map.
    //    Independent accounts go first so mirror accounts can resolve their
    //    parent's id when they're created in pass 2.
    const accountIdByName = new Map<string, string>();
    const independents = tpl.accounts.filter((a) => !a.mirrorOfName);
    const mirrors = tpl.accounts.filter((a) => a.mirrorOfName);

    for (const a of independents) {
      let balanceCents = a.balanceCents;
      if (a.role === "cash" && overrides.cashBalanceCents !== undefined) {
        balanceCents = overrides.cashBalanceCents;
      } else if (
        a.role === "savings" &&
        overrides.savingsBalanceCents !== undefined
      ) {
        balanceCents = overrides.savingsBalanceCents;
      }
      const created = await accounts.create({
        cardId: card.id,
        name: a.name,
        type: a.type,
        annualRate: a.annualRate,
        ceilingCents: a.ceilingCents,
        taxOnInterest: a.taxOnInterest,
        taxRate: a.taxRate,
        balanceCents,
      });
      accountIdByName.set(a.name, created.id);
    }

    for (const a of mirrors) {
      const parentId = accountIdByName.get(a.mirrorOfName!);
      if (!parentId) continue; // parent didn't seed — skip silently
      const created = await accounts.create({
        cardId: card.id,
        name: a.name,
        type: a.type,
        annualRate: 0,
        balanceCents: a.balanceCents,
        mirrorOfAccountId: parentId,
        reserveTargetCents: a.reserveTargetCents,
        reserveDeadline: a.reserveDeadline,
      });
      accountIdByName.set(a.name, created.id);
    }

    // 3. Seed tags (deduped, persisted on first reference)
    const tagIdByLabel = new Map<string, string>();
    const allLabels = new Set<string>();
    for (const wf of tpl.workflows) {
      for (const t of wf.tags ?? []) allLabels.add(t);
    }
    for (const label of allLabels) {
      const tag = await tags.ensure(label);
      tagIdByLabel.set(label, tag.id);
    }

    // 4. Seed workflows in topological order (parents first), wiring
    //    TRIGGERED_BY children to actual parent ids.
    const wfIdByKey = new Map<string, string>();
    const ordered = topoSort(tpl.workflows);
    const today = new Date().toISOString().slice(0, 10);

    for (const seed of ordered) {
      const schedule = buildSchedule(seed, wfIdByKey);
      if (!schedule) continue; // parent not seeded — skip

      // Override amount when the wizard supplied a value for this role
      let amount = seed.amount;
      if (
        amount.type === "FIXED" &&
        seed.role === "income" &&
        overrides.monthlyIncomeCents !== undefined
      ) {
        amount = { type: "FIXED", cents: overrides.monthlyIncomeCents };
      } else if (
        amount.type === "FIXED" &&
        seed.role === "rent" &&
        overrides.monthlyRentCents !== undefined
      ) {
        amount = { type: "FIXED", cents: overrides.monthlyRentCents };
      } else if (
        amount.type === "FIXED" &&
        seed.role === "living" &&
        overrides.monthlyLivingCents !== undefined
      ) {
        amount = { type: "FIXED", cents: overrides.monthlyLivingCents };
      }

      const created = await workflows.create({
        name: seed.name,
        enabled: true,
        kind: seed.kind,
        schedule,
        amount,
        fromAccountId: seed.fromAccount
          ? accountIdByName.get(seed.fromAccount)
          : undefined,
        toAccountId: seed.toAccount
          ? accountIdByName.get(seed.toAccount)
          : undefined,
        tagIds: (seed.tags ?? [])
          .map((t) => tagIdByLabel.get(t))
          .filter((id): id is string => !!id),
        startDate: today,
        volatility: seed.volatility,
        probability: seed.probability,
      });
      wfIdByKey.set(seed.key, created.id);
    }

    // 5. Update profile with the template's recommended status
    if (tpl.defaultStatus) {
      await profile.update({ status: tpl.defaultStatus });
    }
  }

  return { apply };
}

/**
 * Topological sort: parents (non-TRIGGERED_BY) first, then children
 * grouped by their parent's position. Cycles are broken by insertion
 * order — engine has its own cycle guard if anything sneaks through.
 */
function topoSort(seeds: WorkflowSeed[]): WorkflowSeed[] {
  const result: WorkflowSeed[] = [];
  const visited = new Set<string>();

  function visit(seed: WorkflowSeed) {
    if (visited.has(seed.key)) return;
    visited.add(seed.key);
    if (seed.schedule.type === "TRIGGERED_BY") {
      const parent = seeds.find((s) => s.key === seed.schedule.parentKey);
      if (parent) visit(parent);
    }
    result.push(seed);
  }

  for (const s of seeds) visit(s);
  return result;
}

function buildSchedule(
  seed: WorkflowSeed,
  wfIdByKey: Map<string, string>,
): Schedule | null {
  switch (seed.schedule.type) {
    case "MONTHLY":
      return { type: "MONTHLY", dayOfMonth: seed.schedule.dayOfMonth };
    case "QUARTERLY":
      return {
        type: "QUARTERLY",
        monthInQuarter: seed.schedule.monthInQuarter,
        dayOfMonth: seed.schedule.dayOfMonth,
      };
    case "YEARLY":
      return {
        type: "YEARLY",
        month: seed.schedule.month,
        dayOfMonth: seed.schedule.dayOfMonth,
      };
    case "TRIGGERED_BY": {
      const parentId = wfIdByKey.get(seed.schedule.parentKey);
      if (!parentId) return null;
      return { type: "TRIGGERED_BY", workflowId: parentId };
    }
  }
  return null;
}
