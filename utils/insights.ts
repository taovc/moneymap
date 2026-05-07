/**
 * Spending breakdown + optimization hints.
 *
 * Two outputs:
 *   - `monthlyTagBreakdown` : per-tag monthly outflow (for the donut chart)
 *   - `generateInsights`    : auto-detected optimization opportunities
 *                             (idle cash, ceiling reached, debt progress, …)
 */
import type {
  Account,
  AmountMode,
  Schedule,
  Tag,
  Workflow,
} from "~/types/types";
import { ACCOUNT_TYPE_META } from "~/utils/account-templates";
import type { ProjectionResult } from "~/utils/projection-engine";

// ─────────────────────────────────────────────────────────
//  Schedule → monthly factor (mirrors sankey-data.ts)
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
      return Math.max(1, s.dates.length) / 12;
    case "TRIGGERED_BY":
      return 1;
  }
  return 0;
}

function resolveMonthlyCents(
  wf: Workflow,
  byId: Map<string, Workflow>,
  visited: Set<string>,
): number {
  if (visited.has(wf.id)) return 0;
  visited = new Set(visited);
  visited.add(wf.id);

  const cadenceFactor = monthlyFactor(wf.schedule);

  if (wf.amount.type === "FIXED") {
    return Math.round(wf.amount.cents * cadenceFactor);
  }
  if (wf.amount.basis === "TRIGGER_AMOUNT") {
    if (wf.schedule.type !== "TRIGGERED_BY") return 0;
    const parent = byId.get(wf.schedule.workflowId);
    if (!parent) return 0;
    return Math.round(
      resolveMonthlyCents(parent, byId, visited) * wf.amount.ratio,
    );
  }
  return 0; // SOURCE_BALANCE — skip
}

// ─────────────────────────────────────────────────────────
//  Tag breakdown
// ─────────────────────────────────────────────────────────

export interface TagSlice {
  tagId: string | null; //  null = "未分类"
  label: string;
  /** Monthly equivalent cents. */
  cents: number;
  /** 0–1 share of total. */
  share: number;
  /** CSS color hint. */
  color: string;
}

const PALETTE_TONES = [
  "--color-mcs-tone-mint",
  "--color-mcs-tone-sky",
  "--color-mcs-tone-lilac",
  "--color-mcs-tone-sand",
  "--color-mcs-tone-coral",
  "--color-mcs-tone-ocean",
  "--color-mcs-tone-pine",
  "--color-mcs-tone-plum",
  "--color-mcs-tone-graphite",
  "--color-mcs-tone-slate",
];

/** Compute monthly EXPENSE outflow grouped by tag (skips internal transfers). */
export function monthlyTagBreakdown(
  workflows: Workflow[],
  tags: Tag[],
): TagSlice[] {
  const byId = new Map(workflows.map((w) => [w.id, w]));
  const totals: Record<string, number> = {};
  let untagged = 0;
  let total = 0;

  for (const wf of workflows) {
    if (!wf.enabled) continue;
    if (wf.kind !== "EXPENSE") continue;
    const monthly = resolveMonthlyCents(wf, byId, new Set());
    if (monthly <= 0) continue;
    total += monthly;
    if (wf.tagIds.length === 0) {
      untagged += monthly;
      continue;
    }
    // Split equally across multiple tags so the chart stays consistent.
    const share = monthly / wf.tagIds.length;
    for (const tagId of wf.tagIds) {
      totals[tagId] = (totals[tagId] ?? 0) + share;
    }
  }

  const slices: TagSlice[] = Object.entries(totals)
    .map(([tagId, cents], i) => ({
      tagId,
      label: tags.find((t) => t.id === tagId)?.label ?? "未命名 tag",
      cents: Math.round(cents),
      share: total > 0 ? cents / total : 0,
      color: `var(${PALETTE_TONES[i % PALETTE_TONES.length]})`,
    }))
    .sort((a, b) => b.cents - a.cents);

  if (untagged > 0) {
    slices.push({
      tagId: null,
      label: "未分类",
      cents: untagged,
      share: total > 0 ? untagged / total : 0,
      color: `var(--color-mcs-stroke-2)`,
    });
  }

  return slices;
}

// ─────────────────────────────────────────────────────────
//  Insights — auto-detected optimization opportunities
// ─────────────────────────────────────────────────────────

export type InsightSeverity = "info" | "tip" | "warning";

export interface Insight {
  id: string;
  severity: InsightSeverity;
  title: string;
  body: string;
  /** Optional value highlighted in the body (e.g. an amount). */
  highlightCents?: number;
  /** Tag for visual category. */
  category: "idle" | "ceiling" | "debt" | "yield" | "burn" | "fund";
  /** Optional action: what to do about it. */
  actionLabel?: string;
  /** Optional payload for actions (route or callback id). */
  actionRoute?: string;
}

export function generateInsights(args: {
  accounts: Account[];
  workflows: Workflow[];
  projection: ProjectionResult;
}): Insight[] {
  const { accounts, workflows, projection } = args;
  const insights: Insight[] = [];

  // ── 1. Idle cash on 0% accounts ──
  // Skip mirror (预留资金) accounts entirely — their physical money lives
  // in the parent account, which is already evaluated by this rule on its
  // own merits. Reporting both as "idle" double-counts the same cash.
  const idleThreshold = 100_000; //  €1 000
  for (const acc of accounts) {
    if (acc.mirrorOfAccountId) continue;
    if (acc.type !== "CURRENT" && acc.type !== "OTHER") continue;
    if (acc.annualRate >= 0.005) continue; //  not "idle" if already earning
    if (acc.balanceCents < idleThreshold) continue;
    insights.push({
      id: `idle-${acc.id}`,
      severity: "tip",
      category: "idle",
      title: `账户「${acc.name}」闲置 ${formatCents(acc.balanceCents)}`,
      body: `当前利率 ${formatRate(acc.annualRate)}，建议挪一部分到高利率账户（如 Livret A 3% / LDDS 3% / LEP 5%）。`,
      highlightCents: acc.balanceCents,
      actionLabel: "去管理账户",
      actionRoute: "/cards",
    });
  }

  // ── 2. Saving accounts approaching ceiling ──
  for (const acc of accounts) {
    if (acc.mirrorOfAccountId) continue;
    if (!acc.ceilingCents) continue;
    if (acc.balanceCents <= 0) continue;
    const ratio = acc.balanceCents / acc.ceilingCents;
    if (ratio < 0.85) continue;
    insights.push({
      id: `ceiling-${acc.id}`,
      severity: ratio >= 1 ? "warning" : "info",
      category: "ceiling",
      title:
        ratio >= 1
          ? `「${acc.name}」已达上限`
          : `「${acc.name}」接近上限（${(ratio * 100).toFixed(0)}%）`,
      body:
        ratio >= 1
          ? `按法规可继续累积利息，但本金不能再存入。后续 workflow 可能会 overflow，考虑导向其它储蓄账户。`
          : `离上限 ${formatCents(acc.ceilingCents - acc.balanceCents)}，再存满后请把流向调到其它账户。`,
      highlightCents: acc.ceilingCents - acc.balanceCents,
      actionLabel: "调整 workflow",
      actionRoute: "/flows",
    });
  }

  // ── 3. Debt progress / clearing forecast ──
  for (const acc of accounts) {
    if (acc.type !== "DEBT") continue;
    if (acc.balanceCents >= 0) continue;
    const series = projection.perAccount[acc.id] ?? [];
    let clearMonth = -1;
    for (let i = 0; i < series.length; i++) {
      if (series[i] >= 0) {
        clearMonth = i;
        break;
      }
    }
    if (clearMonth > 0) {
      const targetMonth = projection.snapshots[clearMonth]?.month ?? "?";
      insights.push({
        id: `debt-${acc.id}`,
        severity: "info",
        category: "debt",
        title: `「${acc.name}」预计 ${targetMonth} 还清`,
        body: `按当前还款 workflow 节奏，债务将在 ${clearMonth} 个月后归零（剩余 ${formatCents(-acc.balanceCents)}）。还清后记得把还款 workflow 改去其它储蓄账户。`,
        actionLabel: "去 Simulator 推演",
        actionRoute: "/simulator",
      });
    } else if (clearMonth === -1 && series.length > 1) {
      const last = series[series.length - 1];
      const first = series[0];
      const change = last - first;
      if (change <= 0) {
        insights.push({
          id: `debt-${acc.id}`,
          severity: "warning",
          category: "debt",
          title: `「${acc.name}」债务未在减少`,
          body: `${projection.snapshots.length - 1} 个月后预计仍在 ${formatCents(last)}（净变化 ${formatCents(change, true)}）。检查是否缺少还款 workflow，或还款金额不足以覆盖月利息。`,
          actionLabel: "查看 workflow",
          actionRoute: "/flows",
        });
      }
    }
  }

  // ── 4. Yield over 12 months ──
  const horizon = projection.snapshots.length - 1;
  if (horizon >= 12) {
    const totalInterest = projection.snapshots
      .slice(1, 13)
      .reduce((s, x) => s + x.interestCents, 0);
    if (totalInterest > 50_00) {
      insights.push({
        id: "yield-12m",
        severity: "info",
        category: "yield",
        title: `未来 12 个月利息收益约 ${formatCents(totalInterest, true)}`,
        body: `基于当前账户配置和利率，未来一年储蓄利息加贷款利息合计约 ${formatCents(totalInterest, true)}。提高高利率账户余额可放大正贡献。`,
        highlightCents: totalInterest,
      });
    }
  }

  // ── 5. Burn rate (monthly outflow vs inflow over first 12 months) ──
  if (horizon >= 3) {
    const window = projection.snapshots.slice(1, Math.min(13, horizon + 1));
    const inflow = window.reduce((s, x) => s + x.inflowCents, 0);
    const outflow = window.reduce((s, x) => s + x.outflowCents, 0);
    if (inflow > 0 && outflow / inflow >= 0.9 && window.length >= 3) {
      insights.push({
        id: "burn",
        severity: "warning",
        category: "burn",
        title: `支出占收入 ${(((outflow / inflow) * 100) | 0)}%`,
        body: `未来 ${window.length} 个月，固定支出几乎吃掉所有收入。储蓄空间被压缩——考虑减少订阅 / 重谈房贷 / 提高收入。`,
      });
    }
  }

  // ── X. Stale balance reconciliation reminder ──
  // Skip mirror accounts — their "balance" is user-driven psychological
  // tracking, not a real bank balance to reconcile.
  const staleAccounts = accounts.filter((a) => {
    if (a.mirrorOfAccountId) return false;
    if (!a.balanceAsOf) return false;
    const days = Math.floor(
      (Date.now() - new Date(a.balanceAsOf).getTime()) / 86_400_000,
    );
    return days >= 30;
  });
  if (staleAccounts.length > 0) {
    insights.push({
      id: "stale-balance",
      severity: "warning",
      category: "burn",
      title: `${staleAccounts.length} 个账户的余额已 30+ 天没更新`,
      body: `投影基于"最后一次记录"的余额，太久没刷新会和现实漂移。去 Settings 用 CSV 导入或手动刷新余额。`,
      actionLabel: "去对账",
      actionRoute: "/settings",
    });
  }

  // ── 6. Emergency fund (3× monthly expense in liquid savings) ──
  const liquidCents = accounts
    .filter((a) =>
      ["CURRENT", "SAVINGS", "LIVRET_A", "LDDS", "LEP"].includes(a.type),
    )
    .reduce((s, a) => s + Math.max(0, a.balanceCents), 0);
  const monthlyOut = projection.snapshots[1]?.outflowCents ?? 0;
  const required = monthlyOut * 3;
  if (monthlyOut > 0 && liquidCents < required) {
    insights.push({
      id: "fund",
      severity: "tip",
      category: "fund",
      title: `应急金不足（建议 ≥ 3 个月支出）`,
      body: `当前流动储蓄 ${formatCents(liquidCents)}，月度支出 ${formatCents(monthlyOut)}，建议至少存够 ${formatCents(required)}。`,
      highlightCents: required - liquidCents,
    });
  }

  return insights;
}

// ─────────────────────────────────────────────────────────
//  Helpers
// ─────────────────────────────────────────────────────────

function formatCents(c: number, signed = false): string {
  return (c / 100).toLocaleString("fr-FR", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
    signDisplay: signed ? "always" : "auto",
  });
}

function formatRate(r: number): string {
  const v = r * 100;
  return `${v.toFixed(v % 1 === 0 ? 0 : 2)}%`;
}

