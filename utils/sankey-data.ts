/**
 * Build Sankey nodes + links from the workflow network.
 *
 * Every enabled workflow becomes one link with a *monthly-equivalent*
 * value, so flows scheduled at different cadences (monthly / quarterly /
 * yearly) are visually comparable.
 *
 * Node taxonomy:
 *   - INCOME source     → virtual node "ext_in_<workflowId>" labelled by workflow name
 *   - Account            → "acc_<accountId>"
 *   - EXPENSE sink       → virtual node "ext_out_<workflowId>" labelled by workflow name
 *
 * Triggered-by chains: child workflows of a parent get their value resolved
 * recursively (% × parent monthly), and the link uses the parent's source.
 */
import type {
  Account,
  AmountMode,
  Schedule,
  Tag,
  Workflow,
} from "~/types/types";

export interface SankeyNode {
  /** Unique id used by d3-sankey. */
  id: string;
  /** Display label. */
  label: string;
  /** "external-in" | "account" | "external-out" */
  kind: "external-in" | "account" | "external-out";
  /** Optional account id (for account nodes). */
  accountId?: string;
  /** Optional CSS color hint (resolved later). */
  tone?: string;
}

export interface SankeyLink {
  /** Source node id. */
  source: string;
  /** Target node id. */
  target: string;
  /** Monthly-equivalent value in cents. */
  value: number;
  /** Source workflow id (for highlight & tooltip). */
  workflowId: string;
  workflowName: string;
  tagIds: string[];
}

export interface SankeyDataset {
  nodes: SankeyNode[];
  links: SankeyLink[];
}

// ─────────────────────────────────────────────────────────
//  Schedule → monthly factor
// ─────────────────────────────────────────────────────────

function monthlyFactor(s: Schedule): number {
  switch (s.type) {
    case "MONTHLY":
      return 1;
    case "QUARTERLY":
      return 1 / 3;
    case "YEARLY":
      return 1 / 12;
    case "CUSTOM_DATES":
      // Approximate: spread across 12 months.
      return Math.max(1, s.dates.length) / 12;
    case "TRIGGERED_BY":
      // Fires whenever its parent fires — same monthly cadence as parent.
      return 1;
  }
  return 0;
}

// ─────────────────────────────────────────────────────────
//  Workflow value resolver (handles trigger chains + percent)
// ─────────────────────────────────────────────────────────

/**
 * Compute the monthly-equivalent cents for a workflow.
 * For percent-of-trigger flows, recurses into the parent.
 * Cycles return 0 (defensive — workflow-engine also detects them).
 */
function resolveMonthlyCents(
  wf: Workflow,
  byId: Map<string, Workflow>,
  accounts: Account[],
  visited: Set<string>,
): number {
  if (visited.has(wf.id)) return 0;
  const next = new Set(visited);
  next.add(wf.id);

  const cadenceFactor = monthlyFactor(wf.schedule);

  if (wf.amount.type === "FIXED") {
    return Math.round(wf.amount.cents * cadenceFactor);
  }

  // PERCENT
  if (wf.amount.basis === "TRIGGER_AMOUNT") {
    if (wf.schedule.type !== "TRIGGERED_BY") return 0;
    const parent = byId.get(wf.schedule.workflowId);
    if (!parent) return 0;
    const parentMonthly = resolveMonthlyCents(parent, byId, accounts, next);
    return Math.round(parentMonthly * wf.amount.ratio);
  }

  // SOURCE_BALANCE — approximate using the current source balance.
  // Good enough for the Sankey overview; the projection engine recomputes
  // accurately month-by-month with live balances.
  if (!wf.fromAccountId) return 0;
  const src = accounts.find((a) => a.id === wf.fromAccountId);
  if (!src) return 0;
  return Math.round(
    Math.max(0, src.balanceCents) * wf.amount.ratio * cadenceFactor,
  );
}

// ─────────────────────────────────────────────────────────
//  Public API
// ─────────────────────────────────────────────────────────

export function buildSankey(
  workflows: Workflow[],
  accounts: Account[],
  _tags: Tag[],
): SankeyDataset {
  const enabled = workflows.filter((w) => w.enabled);
  const byId = new Map(workflows.map((w) => [w.id, w]));
  const nodes = new Map<string, SankeyNode>();
  const links: SankeyLink[] = [];

  for (const acc of accounts) {
    nodes.set(`acc_${acc.id}`, {
      id: `acc_${acc.id}`,
      label: acc.name,
      kind: "account",
      accountId: acc.id,
    });
  }

  for (const wf of enabled) {
    const value = resolveMonthlyCents(wf, byId, accounts, new Set());
    if (value <= 0) continue;

    let sourceId: string;
    let targetId: string;

    if (wf.kind === "INCOME") {
      sourceId = `ext_in_${wf.id}`;
      if (!nodes.has(sourceId)) {
        nodes.set(sourceId, {
          id: sourceId,
          label: wf.name,
          kind: "external-in",
        });
      }
      if (!wf.toAccountId) continue;
      targetId = `acc_${wf.toAccountId}`;
      if (!nodes.has(targetId)) continue;
    } else if (wf.kind === "EXPENSE") {
      if (!wf.fromAccountId) continue;
      sourceId = `acc_${wf.fromAccountId}`;
      if (!nodes.has(sourceId)) continue;
      targetId = `ext_out_${wf.id}`;
      if (!nodes.has(targetId)) {
        nodes.set(targetId, {
          id: targetId,
          label: wf.name,
          kind: "external-out",
        });
      }
    } else {
      // TRANSFER
      if (!wf.fromAccountId || !wf.toAccountId) continue;
      sourceId = `acc_${wf.fromAccountId}`;
      targetId = `acc_${wf.toAccountId}`;
      if (!nodes.has(sourceId) || !nodes.has(targetId)) continue;
    }

    links.push({
      source: sourceId,
      target: targetId,
      value,
      workflowId: wf.id,
      workflowName: wf.name,
      tagIds: wf.tagIds,
    });
  }

  // Drop account nodes that ended up isolated (no links touch them) — keeps
  // the diagram clean when only some accounts are involved.
  const touched = new Set<string>();
  for (const l of links) {
    touched.add(l.source);
    touched.add(l.target);
  }
  for (const id of [...nodes.keys()]) {
    if (!touched.has(id)) nodes.delete(id);
  }

  return {
    nodes: [...nodes.values()],
    links,
  };
}
