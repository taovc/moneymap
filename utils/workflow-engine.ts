/**
 * Workflow expansion engine.
 *
 * Given a list of workflows + a time window, returns the concrete events
 * (date + amount + accounts) those workflows produce. Used by:
 *   - the projection page (12M timeline)
 *   - the Sankey resource flow chart
 *   - the AI export markdown generator
 *
 * Supports:
 *   - MONTHLY / QUARTERLY / YEARLY / CUSTOM_DATES / TRIGGERED_BY schedules
 *   - FIXED / PERCENT amount modes
 *   - PERCENT.basis = TRIGGER_AMOUNT (depends on trigger event)
 *   - PERCENT.basis = SOURCE_BALANCE (depends on running balance — best-effort)
 *
 * Returns events sorted by date; circular triggers are detected and dropped.
 */
import {
  addMonths,
  addYears,
  format,
  isAfter,
  isBefore,
  isEqual,
  parseISO,
} from "date-fns";
import type {
  Schedule,
  TransactionKind,
  Workflow,
} from "~/types/types";

export interface ExpandedEvent {
  workflowId: string;
  date: string; //  ISO date
  kind: TransactionKind;
  fromAccountId?: string;
  toAccountId?: string;
  amountCents: number;
  tagIds: string[];
  /** For percent flows, the parent event id (workflowId+date). */
  triggeredBy?: string;
  /**
   * When set, the consumer (stepMonth) must recompute amountCents at apply
   * time using the source account's then-current balance. Needed for
   * `PERCENT.basis === "SOURCE_BALANCE"` flows since their value depends
   * on the running balance, not on a static parent amount.
   */
  dynamicBasis?: { kind: "SOURCE_BALANCE"; ratio: number };
}

const ISO = (d: Date) => format(d, "yyyy-MM-dd");

/** Clamp to last day of month if the requested day exceeds the month length. */
function dateInMonth(year: number, month0: number, day: number): Date {
  const lastDay = new Date(year, month0 + 1, 0).getDate();
  return new Date(year, month0, Math.min(day, lastDay));
}

/**
 * Yield trigger dates for a NON-TRIGGERED schedule across [from, to].
 * Triggered schedules are resolved later (they piggy-back on parent events).
 */
function* enumerateBaseDates(
  schedule: Schedule,
  from: Date,
  to: Date,
): Generator<Date> {
  switch (schedule.type) {
    case "MONTHLY": {
      let cur = dateInMonth(from.getFullYear(), from.getMonth(), schedule.dayOfMonth);
      if (cur < from) cur = addMonths(cur, 1);
      while (cur <= to) {
        yield cur;
        cur = addMonths(cur, 1);
        cur = dateInMonth(cur.getFullYear(), cur.getMonth(), schedule.dayOfMonth);
      }
      return;
    }
    case "QUARTERLY": {
      // Fires on quarter boundaries: Jan/Apr/Jul/Oct + monthInQuarter offset (1,2,3 → +0,+1,+2)
      const quarters = [0, 3, 6, 9];
      for (let y = from.getFullYear(); y <= to.getFullYear() + 1; y++) {
        for (const qStart of quarters) {
          const month0 = qStart + (schedule.monthInQuarter - 1);
          const d = dateInMonth(y, month0, schedule.dayOfMonth);
          if (d >= from && d <= to) yield d;
        }
      }
      return;
    }
    case "YEARLY": {
      for (let y = from.getFullYear(); y <= to.getFullYear() + 1; y++) {
        const d = dateInMonth(y, schedule.month - 1, schedule.dayOfMonth);
        if (d >= from && d <= to) yield d;
      }
      return;
    }
    case "CUSTOM_DATES": {
      for (const iso of schedule.dates) {
        const d = parseISO(iso);
        if (d >= from && d <= to) yield d;
      }
      return;
    }
    case "TRIGGERED_BY":
      // Resolved during the second pass.
      return;
  }
}

function isWithinWindow(
  d: Date,
  startDate: string,
  endDate?: string,
): boolean {
  const start = parseISO(startDate);
  if (isBefore(d, start) && !isEqual(d, start)) return false;
  if (endDate) {
    const end = parseISO(endDate);
    if (isAfter(d, end) && !isEqual(d, end)) return false;
  }
  return true;
}

/**
 * Expand all workflows over [from, to] into concrete events.
 * Visit base events first, then resolve TRIGGERED_BY recursively (with cycle guard).
 */
export function expandWorkflows(
  workflows: Workflow[],
  from: Date,
  to: Date,
  rng: () => number = Math.random,
): ExpandedEvent[] {
  const enabled = workflows.filter((w) => w.enabled);
  const byId = new Map(enabled.map((w) => [w.id, w]));
  const events: ExpandedEvent[] = [];

  // Pass 1: base schedules.
  for (const wf of enabled) {
    if (wf.schedule.type === "TRIGGERED_BY") continue;
    for (const d of enumerateBaseDates(wf.schedule, from, to)) {
      if (!isWithinWindow(d, wf.startDate, wf.endDate)) continue;
      const event = makeEvent(wf, d, /* triggerAmt */ undefined, rng);
      if (event) events.push(event);
    }
  }

  // Pass 2: resolve triggered workflows.
  const queue: ExpandedEvent[] = [...events];
  const seen = new Set<string>();
  while (queue.length > 0) {
    const parent = queue.shift()!;
    for (const wf of enabled) {
      if (wf.schedule.type !== "TRIGGERED_BY") continue;
      if (wf.schedule.workflowId !== parent.workflowId) continue;
      const date = parseISO(parent.date);
      if (!isWithinWindow(date, wf.startDate, wf.endDate)) continue;
      const key = `${wf.id}#${parent.date}#${parent.workflowId}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const child = makeEvent(wf, date, parent.amountCents, rng);
      if (child) {
        child.triggeredBy = `${parent.workflowId}#${parent.date}`;
        events.push(child);
        queue.push(child);
      }
    }
  }

  return events.sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * Apply per-event jitter and probability gating. Returns null if the event
 * is filtered out by probability. Returns the (possibly-jittered) cents
 * otherwise.
 *
 * `rng` is a pluggable source so tests / batched Monte-Carlo runs can
 * inject deterministic randomness.
 */
function jitterAndGate(
  cents: number,
  wf: Workflow,
  rng: () => number,
): number | null {
  // Probability gating
  const p = wf.probability;
  if (p !== undefined && p < 1) {
    if (rng() > p) return null;
  }
  // Volatility — uniform in [1 − v, 1 + v]
  const v = wf.volatility;
  if (v !== undefined && v > 0) {
    const factor = 1 + (rng() * 2 - 1) * v;
    return Math.max(0, Math.round(cents * factor));
  }
  return cents;
}

function makeEvent(
  wf: Workflow,
  d: Date,
  triggerAmtCents: number | undefined,
  rng: () => number = Math.random,
): ExpandedEvent | null {
  // SOURCE_BALANCE flows: emit the event as a placeholder, the projection
  // engine will fill in the actual amount based on the live source balance.
  if (
    wf.amount.type === "PERCENT" &&
    wf.amount.basis === "SOURCE_BALANCE"
  ) {
    // Probability gate still applies; jitter is applied in stepMonth after
    // resolving the live source balance.
    if (wf.probability !== undefined && wf.probability < 1) {
      if (rng() > wf.probability) return null;
    }
    return {
      workflowId: wf.id,
      date: ISO(d),
      kind: wf.kind,
      fromAccountId: wf.fromAccountId,
      toAccountId: wf.toAccountId,
      amountCents: 0,
      tagIds: wf.tagIds,
      dynamicBasis: { kind: "SOURCE_BALANCE", ratio: wf.amount.ratio },
    };
  }

  const amt = resolveAmount(wf, triggerAmtCents);
  if (amt === null) return null;
  const final = jitterAndGate(amt, wf, rng);
  if (final === null) return null;
  return {
    workflowId: wf.id,
    date: ISO(d),
    kind: wf.kind,
    fromAccountId: wf.fromAccountId,
    toAccountId: wf.toAccountId,
    amountCents: final,
    tagIds: wf.tagIds,
  };
}

function resolveAmount(
  wf: Workflow,
  triggerAmtCents: number | undefined,
): number | null {
  switch (wf.amount.type) {
    case "FIXED":
      return Math.max(0, Math.round(wf.amount.cents));
    case "PERCENT": {
      if (wf.amount.basis === "TRIGGER_AMOUNT") {
        if (triggerAmtCents === undefined) {
          // Triggered schedule with PERCENT-of-trigger requires a parent —
          // skip if the parent never fired.
          return null;
        }
        return Math.round(triggerAmtCents * wf.amount.ratio);
      }
      // SOURCE_BALANCE handled via the dynamic-basis path in makeEvent.
      return null;
    }
  }
}

/** Pretty-print a schedule for list rows. */
export function describeSchedule(s: Schedule, byWorkflowName?: (id: string) => string): string {
  switch (s.type) {
    case "MONTHLY":
      return `每月 ${s.dayOfMonth} 日`;
    case "QUARTERLY":
      return `每季度第 ${s.monthInQuarter} 个月，${s.dayOfMonth} 日`;
    case "YEARLY":
      return `每年 ${s.month} 月 ${s.dayOfMonth} 日`;
    case "CUSTOM_DATES":
      return `${s.dates.length} 个自定日期`;
    case "TRIGGERED_BY":
      return `由「${byWorkflowName?.(s.workflowId) ?? "其他流"}」触发`;
  }
  return "";
}

export function describeAmount(a: import("~/types/types").AmountMode): string {
  if (a.type === "FIXED") {
    const eur = a.cents / 100;
    return `${eur.toLocaleString("fr-FR", { minimumFractionDigits: 2 })} €`;
  }
  const pct = (a.ratio * 100).toFixed(a.ratio * 100 % 1 === 0 ? 0 : 1);
  const basis =
    a.basis === "TRIGGER_AMOUNT" ? "父级那一笔" : "源账户当前余额";
  return `${pct}% × ${basis}`;
}
