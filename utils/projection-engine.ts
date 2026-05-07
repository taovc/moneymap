/**
 * Month-level simulation step function — pure, deterministic, no IO.
 *
 * The simulator UI calls `stepMonth()` once per tick, feeding the previous
 * state in and getting the next snapshot + executed events + warnings out.
 *
 * Conventions
 * -----------
 * Balance signs:
 *   · Saving / current accounts: positive
 *   · Debt accounts (DEBT type):  negative (= you owe that much)
 *
 * Interest:
 *   monthly_interest = balance × (annualRate / 12)
 *   Same formula handles all 4 sign combinations naturally — no special
 *   branch for DEBT. A negative balance × positive rate yields negative
 *   interest, pushing the debt deeper.
 *
 * Order of operations within a month:
 *   1. Enumerate all events in this month, sorted by date asc:
 *        · One-shot Transactions whose date falls in this month
 *        · Workflow expansions (recurring + triggered chains)
 *   2. Apply each event to balances; emit warnings on side-effects.
 *   3. End-of-month: compute interest on every account's
 *      *post-event* balance and add it.
 *   4. Return the new snapshot.
 */
import {
  addMonths,
  endOfMonth,
  format,
  isWithinInterval,
  parseISO,
  startOfMonth,
} from "date-fns";
import type {
  Account,
  Transaction,
  Workflow,
} from "~/types/types";
import { expandWorkflows, type ExpandedEvent } from "./workflow-engine";

// ─────────────────────────────────────────────────────────
//  Types
// ─────────────────────────────────────────────────────────

export type SimulationStatus = "idle" | "running" | "paused" | "done";

export interface SimulationCursor {
  /** ISO YYYY-MM of the **next** month to step. After done, points past horizon. */
  nextMonth: string;
}

export interface BalanceMap {
  [accountId: string]: number; //  cents
}

export interface SimulationOptions {
  /** Horizon months from start. Default: 12. */
  horizonMonths: number;
  /** Auto-pause flags. */
  pauseOnDebtCleared: boolean;
  pauseOnOverdraft: boolean;
  pauseOnMissingAccount: boolean;
}

export const DEFAULT_OPTIONS: SimulationOptions = {
  horizonMonths: 12,
  pauseOnDebtCleared: true,
  pauseOnOverdraft: true,
  pauseOnMissingAccount: true,
};

export type WarningType =
  | "DEBT_CLEARED"
  | "ACCOUNT_OVERDRAFT"
  | "MISSING_ACCOUNT"
  | "CEILING_REACHED"; //  informational only

export interface Warning {
  type: WarningType;
  /** "block" causes auto-pause, "info" is informational only. */
  severity: "block" | "info";
  message: string;
  accountId?: string;
  workflowId?: string;
  /** Action hints for the UI to render quick-fix buttons. */
  suggestions?: WarningSuggestion[];
}

export interface WarningSuggestion {
  kind: "DISABLE_WORKFLOW" | "EDIT_WORKFLOW" | "IGNORE";
  workflowId?: string;
  label: string;
}

/** A single applied event with before/after balances. */
export interface ExecutedEvent {
  date: string; //  YYYY-MM-DD
  source: "WORKFLOW" | "TRANSACTION" | "INTEREST";
  /**
   * If non-empty, the original target account name BEFORE redirect kicked
   * in. Set when the workflow has `redirectAfterCleared` and the original
   * target hit its endpoint (DEBT ≥ 0 / savings at ceiling).
   */
  redirectedFrom?: string;
  workflowId?: string;
  transactionId?: string;
  accountId?: string; //  for INTEREST source
  fromAccountId?: string;
  toAccountId?: string;
  amountCents: number;
  /** Signed: positive for INCOME/INTEREST gain, negative for EXPENSE/INTEREST loss. */
  net: { [accountId: string]: number };
  label: string;
}

export interface MonthSnapshot {
  /** ISO YYYY-MM of the month this snapshot represents. */
  month: string;
  /** Balances at month-end (after events + interest). */
  balances: BalanceMap;
  /** All events that fired this month, in date order. */
  events: ExecutedEvent[];
  /** Warnings emitted during this month. */
  warnings: Warning[];
  /** Sum of all positive money inflows this month. */
  inflowCents: number;
  /** Sum of all negative outflows. */
  outflowCents: number;
  /** Total interest accrued (signed; negative for debt growth). */
  interestCents: number;
}

export interface StepResult {
  snapshot: MonthSnapshot;
  /** True when at least one warning has severity "block". */
  shouldAutoPause: boolean;
}

// ─────────────────────────────────────────────────────────
//  Helpers
// ─────────────────────────────────────────────────────────

const ISO_MONTH = (d: Date) => format(d, "yyyy-MM");

function monthBounds(monthIso: string): { from: Date; to: Date } {
  // monthIso = "YYYY-MM"
  const probe = parseISO(`${monthIso}-15`);
  return { from: startOfMonth(probe), to: endOfMonth(probe) };
}

function isDebt(accounts: Account[], id: string | undefined): boolean {
  if (!id) return false;
  return accounts.find((a) => a.id === id)?.type === "DEBT";
}

function isLiquid(accounts: Account[], id: string | undefined): boolean {
  if (!id) return false;
  const t = accounts.find((a) => a.id === id)?.type;
  return t === "CURRENT" || t === "SAVINGS";
}

// ─────────────────────────────────────────────────────────
//  Public: build initial state
// ─────────────────────────────────────────────────────────

/** Snapshot the current account balances as the simulation's t=0 state. */
export function initialBalances(accounts: Account[]): BalanceMap {
  const map: BalanceMap = {};
  for (const a of accounts) map[a.id] = a.balanceCents;
  return map;
}

export function nextCursor(monthIso: string): string {
  const { from } = monthBounds(monthIso);
  return ISO_MONTH(addMonths(from, 1));
}

export function previousCursor(monthIso: string): string {
  const { from } = monthBounds(monthIso);
  return ISO_MONTH(addMonths(from, -1));
}

// ─────────────────────────────────────────────────────────
//  Public: stepMonth
// ─────────────────────────────────────────────────────────

export function stepMonth(args: {
  /** Month to compute (YYYY-MM). */
  month: string;
  /** Balances coming in from end of previous month (or initial state). */
  balancesIn: BalanceMap;
  accounts: Account[];
  workflows: Workflow[];
  transactions: Transaction[];
  options: SimulationOptions;
  /** Pluggable RNG so Monte-Carlo runs can drive jitter / probability. */
  rng?: () => number;
}): StepResult {
  const {
    month,
    balancesIn,
    accounts,
    workflows,
    transactions,
    options,
    rng = Math.random,
  } = args;
  const { from, to } = monthBounds(month);

  // 1. Collect events
  const events: TimedEvent[] = [];

  // 1a. One-shot transactions falling in this month
  for (const tx of transactions) {
    const d = parseISO(tx.date);
    if (!isWithinInterval(d, { start: from, end: to })) continue;
    events.push({
      date: tx.date,
      source: "TRANSACTION",
      transactionId: tx.id,
      kind: tx.kind,
      fromAccountId: tx.fromAccountId,
      toAccountId: tx.toAccountId,
      amountCents: tx.amountCents,
      label: tx.label ?? defaultLabelForKind(tx.kind),
    });
  }

  // 1b. Workflow expansions (handles TRIGGERED_BY chains and PERCENT)
  const expanded = expandWorkflows(workflows, from, to, rng);
  for (const ev of expanded) {
    events.push({
      date: ev.date,
      source: "WORKFLOW",
      workflowId: ev.workflowId,
      kind: ev.kind,
      fromAccountId: ev.fromAccountId,
      toAccountId: ev.toAccountId,
      amountCents: ev.amountCents,
      dynamicBasis: ev.dynamicBasis,
      label:
        workflows.find((w) => w.id === ev.workflowId)?.name ??
        defaultLabelForKind(ev.kind),
    });
  }

  // 2. Sort by date asc; tie-break by kind so income lands before transfers
  //    and expenses land last. Same-day transactions come before workflows.
  const kindOrder = (k: ExpandedEvent["kind"]) =>
    k === "INCOME" ? 0 : k === "TRANSFER" ? 1 : 2;
  events.sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    if (a.source !== b.source) {
      return a.source === "TRANSACTION" ? -1 : 1;
    }
    return kindOrder(a.kind) - kindOrder(b.kind);
  });

  // 3. Apply events
  const balances: BalanceMap = { ...balancesIn };
  const executed: ExecutedEvent[] = [];
  const warnings: Warning[] = [];

  let inflow = 0;
  let outflow = 0;

  for (const ev of events) {
    // Resolve dynamic SOURCE_BALANCE amounts using the live source balance.
    if (ev.dynamicBasis?.kind === "SOURCE_BALANCE") {
      const fromId = ev.fromAccountId;
      if (!fromId) {
        // No source — skip silently
        continue;
      }
      const sourceBalance = balances[fromId] ?? 0;
      let amt = Math.max(
        0,
        Math.round(sourceBalance * ev.dynamicBasis.ratio),
      );
      // Apply volatility (probability was already gated at expand-time).
      if (ev.workflowId) {
        const wf = workflows.find((w) => w.id === ev.workflowId);
        if (wf?.volatility && wf.volatility > 0) {
          const factor = 1 + (rng() * 2 - 1) * wf.volatility;
          amt = Math.max(0, Math.round(amt * factor));
        }
      }
      ev.amountCents = amt;
      if (ev.amountCents <= 0) continue;
    }

    // Auto-redirect: when this workflow's original target hit its natural
    // endpoint (debt cleared / savings at ceiling), swap to the fallback
    // account. The simulator's DEBT_CLEARED warning still fires the very
    // first time; subsequent months simply follow the redirect silently.
    let redirectedFromName: string | undefined;
    if (ev.workflowId && ev.toAccountId) {
      const wf = workflows.find((w) => w.id === ev.workflowId);
      if (wf?.redirectAfterCleared) {
        const original = accounts.find((a) => a.id === ev.toAccountId);
        if (original) {
          const currentBal = balances[original.id] ?? 0;
          const isDebtCleared =
            original.type === "DEBT" && currentBal >= 0;
          const isCeilingReached =
            original.ceilingCents !== undefined &&
            original.ceilingCents > 0 &&
            currentBal >= original.ceilingCents;
          if (isDebtCleared || isCeilingReached) {
            const fallback = accounts.find(
              (a) => a.id === wf.redirectAfterCleared,
            );
            if (fallback) {
              redirectedFromName = original.name;
              ev.toAccountId = fallback.id;
            }
          }
        }
      }
    }

    const { net, missing } = applyEvent(balances, ev);
    if (missing.length > 0) {
      warnings.push({
        type: "MISSING_ACCOUNT",
        severity: options.pauseOnMissingAccount ? "block" : "info",
        message: `「${ev.label}」引用的账户已不存在（${missing.join(", ")}）`,
        workflowId: ev.workflowId,
        suggestions: ev.workflowId
          ? [
              {
                kind: "EDIT_WORKFLOW",
                workflowId: ev.workflowId,
                label: "编辑这条 workflow",
              },
              {
                kind: "DISABLE_WORKFLOW",
                workflowId: ev.workflowId,
                label: "禁用这条 workflow",
              },
            ]
          : undefined,
      });
      continue;
    }

    // Detect debt cleared (was negative, now ≥ 0)
    if (ev.toAccountId && isDebt(accounts, ev.toAccountId)) {
      const before = balances[ev.toAccountId] - net[ev.toAccountId];
      const after = balances[ev.toAccountId];
      if (before < 0 && after >= 0) {
        warnings.push({
          type: "DEBT_CLEARED",
          severity: options.pauseOnDebtCleared ? "block" : "info",
          message: `贷款账户「${accountName(accounts, ev.toAccountId)}」已还清（${ev.date}）`,
          accountId: ev.toAccountId,
          workflowId: ev.workflowId,
          suggestions: ev.workflowId
            ? [
                {
                  kind: "DISABLE_WORKFLOW",
                  workflowId: ev.workflowId,
                  label: "禁用还款 workflow",
                },
                {
                  kind: "EDIT_WORKFLOW",
                  workflowId: ev.workflowId,
                  label: "改去其它账户",
                },
                { kind: "IGNORE", label: "继续（允许超额还款）" },
              ]
            : [{ kind: "IGNORE", label: "继续" }],
        });
      }
    }

    // Detect overdraft on liquid accounts (current/savings going negative)
    if (ev.fromAccountId && isLiquid(accounts, ev.fromAccountId)) {
      if (balances[ev.fromAccountId] < 0) {
        warnings.push({
          type: "ACCOUNT_OVERDRAFT",
          severity: options.pauseOnOverdraft ? "block" : "info",
          message: `账户「${accountName(accounts, ev.fromAccountId)}」透支了（${formatCents(
            balances[ev.fromAccountId],
          )}）`,
          accountId: ev.fromAccountId,
          workflowId: ev.workflowId,
          suggestions: ev.workflowId
            ? [
                {
                  kind: "DISABLE_WORKFLOW",
                  workflowId: ev.workflowId,
                  label: "禁用这条支出",
                },
                {
                  kind: "EDIT_WORKFLOW",
                  workflowId: ev.workflowId,
                  label: "调整 workflow",
                },
                { kind: "IGNORE", label: "继续（允许透支）" },
              ]
            : [{ kind: "IGNORE", label: "继续" }],
        });
      }
    }

    // Tally cash flow (only signed flows count)
    if (ev.kind === "INCOME") inflow += ev.amountCents;
    else if (ev.kind === "EXPENSE") outflow += ev.amountCents;

    executed.push({
      date: ev.date,
      source: ev.source,
      workflowId: ev.workflowId,
      transactionId: ev.transactionId,
      fromAccountId: ev.fromAccountId,
      toAccountId: ev.toAccountId,
      amountCents: ev.amountCents,
      net,
      label: redirectedFromName
        ? `${ev.label}（自动转向：${redirectedFromName} 已就位）`
        : ev.label,
      redirectedFrom: redirectedFromName,
    });
  }

  // 4. End-of-month interest accrual
  //    Tax: applied only to *positive* interest (you earned it).
  //    Negative interest (debt growth) is never taxed.
  let totalInterest = 0;
  for (const acc of accounts) {
    if (acc.annualRate === 0) continue;
    const before = balances[acc.id] ?? 0;
    const grossInterest = Math.round((before * acc.annualRate) / 12);
    if (grossInterest === 0) continue;

    let netInterest = grossInterest;
    let taxCents = 0;
    if (grossInterest > 0 && acc.taxOnInterest && acc.taxRate && acc.taxRate > 0) {
      taxCents = Math.round(grossInterest * acc.taxRate);
      netInterest = grossInterest - taxCents;
    }

    balances[acc.id] = before + netInterest;
    totalInterest += netInterest;

    executed.push({
      date: format(to, "yyyy-MM-dd"),
      source: "INTEREST",
      accountId: acc.id,
      amountCents: Math.abs(netInterest),
      net: { [acc.id]: netInterest },
      label:
        taxCents > 0
          ? `${acc.name} · 月末计息（毛 ${formatCents(grossInterest)} − 税 ${formatCents(taxCents)}）`
          : `${acc.name} · 月末计息`,
    });
  }

  // 5. Build snapshot
  const shouldAutoPause = warnings.some((w) => w.severity === "block");

  return {
    snapshot: {
      month,
      balances,
      events: executed,
      warnings,
      inflowCents: inflow,
      outflowCents: outflow,
      interestCents: totalInterest,
    },
    shouldAutoPause,
  };
}

// ─────────────────────────────────────────────────────────
//  Internals
// ─────────────────────────────────────────────────────────

interface TimedEvent {
  date: string;
  source: "WORKFLOW" | "TRANSACTION";
  workflowId?: string;
  transactionId?: string;
  kind: ExpandedEvent["kind"];
  fromAccountId?: string;
  toAccountId?: string;
  amountCents: number;
  /** Set on SOURCE_BALANCE workflows; resolved at apply time. */
  dynamicBasis?: ExpandedEvent["dynamicBasis"];
  label: string;
}

function applyEvent(
  balances: BalanceMap,
  ev: TimedEvent,
): { net: BalanceMap; missing: string[] } {
  const net: BalanceMap = {};
  const missing: string[] = [];
  if (ev.fromAccountId) {
    if (!(ev.fromAccountId in balances)) {
      missing.push(ev.fromAccountId);
    } else {
      balances[ev.fromAccountId] -= ev.amountCents;
      net[ev.fromAccountId] = -ev.amountCents;
    }
  }
  if (ev.toAccountId) {
    if (!(ev.toAccountId in balances)) {
      missing.push(ev.toAccountId);
    } else {
      balances[ev.toAccountId] += ev.amountCents;
      net[ev.toAccountId] = (net[ev.toAccountId] ?? 0) + ev.amountCents;
    }
  }
  return { net, missing };
}

function defaultLabelForKind(k: ExpandedEvent["kind"]): string {
  if (k === "INCOME") return "收入";
  if (k === "EXPENSE") return "支出";
  return "转账";
}

function accountName(accounts: Account[], id: string): string {
  return accounts.find((a) => a.id === id)?.name ?? "未知账户";
}

function formatCents(c: number): string {
  return `${(c / 100).toLocaleString("fr-FR", { minimumFractionDigits: 2 })} €`;
}

// ─────────────────────────────────────────────────────────
//  Aggregate helpers (for UI)
// ─────────────────────────────────────────────────────────

/**
 * Sum a balance map. When `accounts` is supplied, mirror accounts
 * (`mirrorOfAccountId` set) are skipped — their cents are conceptually
 * already accounted for in the parent account.
 */
export function totalBalanceCents(
  b: BalanceMap,
  accounts?: Account[],
): number {
  if (!accounts) {
    let total = 0;
    for (const v of Object.values(b)) total += v;
    return total;
  }
  let total = 0;
  for (const acc of accounts) {
    if (acc.mirrorOfAccountId) continue;
    total += b[acc.id] ?? 0;
  }
  return total;
}

// ─────────────────────────────────────────────────────────
//  Public: runProjection — batch (no animation) variant
// ─────────────────────────────────────────────────────────

export interface ProjectionResult {
  /** snapshots[0] = initial state (today); snapshots[N] = N-th month after */
  snapshots: MonthSnapshot[];
  /** Convenience: total cents at each month-end */
  totalSeries: number[];
  /** Per-account balance series (parallel to snapshots) */
  perAccount: { [accountId: string]: number[] };
}

/**
 * Run the simulation engine in non-interactive batch mode.
 * Always produces `horizonMonths + 1` snapshots (initial + N months).
 * Warnings are recorded but never auto-pause.
 */
export function runProjection(args: {
  horizonMonths: number;
  startMonth?: string; //  YYYY-MM, defaults to today
  accounts: Account[];
  workflows: Workflow[];
  transactions: Transaction[];
  options?: Partial<SimulationOptions>;
  /** Pluggable RNG for Monte-Carlo runs. Defaults to Math.random. */
  rng?: () => number;
}): ProjectionResult {
  const opts: SimulationOptions = {
    ...DEFAULT_OPTIONS,
    ...args.options,
    horizonMonths: args.horizonMonths,
    // Batch mode never auto-pauses
    pauseOnDebtCleared: false,
    pauseOnOverdraft: false,
    pauseOnMissingAccount: false,
  };

  const start =
    args.startMonth ?? format(new Date(), "yyyy-MM");
  const initialSnap: MonthSnapshot = {
    month: start,
    balances: initialBalances(args.accounts),
    events: [],
    warnings: [],
    inflowCents: 0,
    outflowCents: 0,
    interestCents: 0,
  };

  const snapshots: MonthSnapshot[] = [initialSnap];
  let cursor = nextCursor(start);

  for (let i = 0; i < args.horizonMonths; i++) {
    const prev = snapshots[snapshots.length - 1];
    const result = stepMonth({
      month: cursor,
      balancesIn: prev.balances,
      accounts: args.accounts,
      workflows: args.workflows,
      transactions: args.transactions,
      options: opts,
      rng: args.rng,
    });
    snapshots.push(result.snapshot);
    cursor = nextCursor(cursor);
  }

  // Build series — totalSeries excludes mirror accounts (they are
  // virtual-pocket views of the same physical money).
  const totalSeries = snapshots.map((s) =>
    totalBalanceCents(s.balances, args.accounts),
  );
  const perAccount: { [id: string]: number[] } = {};
  for (const a of args.accounts) {
    perAccount[a.id] = snapshots.map((s) => s.balances[a.id] ?? 0);
  }

  return { snapshots, totalSeries, perAccount };
}

// ─────────────────────────────────────────────────────────
//  Monte-Carlo: run N projections with jitter / probability,
//  then take percentile bands across the runs.
// ─────────────────────────────────────────────────────────

/**
 * Result of a Monte-Carlo run. Each totalAt[i] is the per-month total
 * across all runs at percentile p (so totalAt.p50[3] = the median total
 * at month 3 over all simulated runs).
 */
export interface MonteCarloResult {
  /** The deterministic mean run (rng = always 0.5) — used as the spine. */
  median: ProjectionResult;
  /** Total-wealth percentile bands. Each array length = horizon + 1. */
  totalP10: number[];
  totalP50: number[];
  totalP90: number[];
  /** Number of runs actually executed. */
  runs: number;
}

/**
 * Returns true when at least one workflow has volatility > 0 or
 * probability < 1. Lets the caller skip Monte-Carlo when nothing is
 * stochastic (faster + chart shows clean single line).
 */
export function hasStochasticElements(workflows: Workflow[]): boolean {
  return workflows.some(
    (w) =>
      (w.volatility !== undefined && w.volatility > 0) ||
      (w.probability !== undefined && w.probability < 1),
  );
}

/**
 * Run `runs` independent projections with the same input, take percentile
 * bands across the resulting totalSeries arrays. The "median" property is
 * a deterministic projection (rng frozen at 0.5) used as the chart's
 * primary line.
 */
export function runProjectionMonteCarlo(args: {
  horizonMonths: number;
  startMonth?: string;
  accounts: Account[];
  workflows: Workflow[];
  transactions: Transaction[];
  options?: Partial<SimulationOptions>;
  /** How many independent runs to do. Default 50. */
  runs?: number;
}): MonteCarloResult {
  const runs = args.runs ?? 50;

  // Deterministic median pass — used as the spine of the chart and for
  // event log / per-account series.
  const median = runProjection({
    ...args,
    rng: () => 0.5,
  });

  // Stochastic runs collect per-month totals.
  const totalsPerRun: number[][] = [];
  for (let i = 0; i < runs; i++) {
    const r = runProjection(args); //  Math.random
    totalsPerRun.push(r.totalSeries);
  }

  // Compute percentiles per month
  const months = median.totalSeries.length;
  const totalP10: number[] = new Array(months);
  const totalP50: number[] = new Array(months);
  const totalP90: number[] = new Array(months);

  for (let m = 0; m < months; m++) {
    const samples = totalsPerRun.map((ts) => ts[m] ?? 0).sort((a, b) => a - b);
    totalP10[m] = percentile(samples, 0.1);
    totalP50[m] = percentile(samples, 0.5);
    totalP90[m] = percentile(samples, 0.9);
  }

  return { median, totalP10, totalP50, totalP90, runs };
}

function percentile(sortedAsc: number[], p: number): number {
  if (sortedAsc.length === 0) return 0;
  const idx = Math.max(
    0,
    Math.min(sortedAsc.length - 1, Math.floor(sortedAsc.length * p)),
  );
  return sortedAsc[idx];
}
