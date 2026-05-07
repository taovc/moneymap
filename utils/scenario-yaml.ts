/**
 * Scenario ↔ YAML round-trip.
 *
 * The "AI optimization loop":
 *   1. User exports the active scenario as YAML
 *   2. Pastes it into ChatGPT/Claude alongside an instruction prompt
 *   3. AI returns an optimized YAML
 *   4. User pastes it back; we parse, validate, diff, then apply
 *      (replaces all workflows + transactions in the active scenario;
 *       accounts/cards/tags are reference-only, never modified by import).
 *
 * Why YAML and not JSON: AI can annotate decisions with `# rationale: …`
 * comments inline, and the format is much more skim-friendly when pasted
 * into a chat window. js-yaml handles both.
 */
import yaml from "js-yaml";
import type {
  Account,
  AccountType,
  AmountMode,
  Card,
  Schedule,
  Tag,
  TransactionKind,
  UserProfile,
  Workflow,
  Transaction,
} from "~/types/types";

// ─────────────────────────────────────────────
//   YAML schema (forward-stable)
// ─────────────────────────────────────────────

export interface ScenarioYaml {
  version: 1;
  exported_at?: string;
  scenario: {
    name: string;
    is_real?: boolean;
  };
  profile?: {
    status?: string;
    birth_year?: number;
    marital?: string;
    children?: number;
    auto_entrepreneur_category?: string;
    free_note?: string;
  };
  wealth_mode?: "cashflow" | "total";
  horizon_months?: number;
  cards: CardYaml[];
  tags?: { id: string; label: string }[];
  workflows: WorkflowYaml[];
  transactions?: TransactionYaml[];
}

export interface CardYaml {
  id: string;
  name: string;
  bank?: string;
  monogram?: string;
  accounts: AccountYaml[];
}

export interface AccountYaml {
  id: string;
  name: string;
  type: AccountType;
  /** EUR amount (decimal). */
  balance: number;
  /** Annual rate as decimal (0.03 = 3%). */
  rate: number;
  /** Optional ceiling in EUR. */
  ceiling?: number;
  tax_on_interest?: boolean;
  /** Tax rate as decimal (0.30 = 30%). */
  tax_rate?: number;
  notes?: string;
}

export type ScheduleYaml =
  | { type: "monthly"; day: number }
  | { type: "quarterly"; month_in_quarter: 1 | 2 | 3; day: number }
  | { type: "yearly"; month: number; day: number }
  | { type: "custom_dates"; dates: string[] }
  | { type: "triggered_by"; parent: string };

export type AmountYaml =
  | { fixed_eur: number }
  | { percent_of_trigger: number }
  | { percent_of_source: number };

export interface WorkflowYaml {
  id: string;
  name: string;
  kind: TransactionKind;
  enabled?: boolean;
  schedule?: ScheduleYaml;
  amount: AmountYaml;
  from?: string;
  to?: string;
  tags?: string[];
  start_date?: string;
  end_date?: string;
  redirect_after_cleared?: string;
  volatility?: number;
  probability?: number;
  notes?: string;
  /** AI-supplied reason for adding / changing this workflow. Only ever
   * present in YAML returned by an AI optimisation pass — we don't
   * serialise it on export. Surfaced in the import diff UI. */
  rationale?: string;
  /** Convenience: nest TRIGGERED_BY children under the parent. Each
   * child inherits `schedule: { type: triggered_by, parent: <this id> }`. */
  children?: WorkflowYaml[];
}

export interface TransactionYaml {
  id?: string;
  date: string;
  kind: TransactionKind;
  amount_eur: number;
  from?: string;
  to?: string;
  label?: string;
  note?: string;
  tags?: string[];
}

// ─────────────────────────────────────────────
//   Export
// ─────────────────────────────────────────────

export interface SerializeInput {
  scenarioName: string;
  isRealScenario: boolean;
  profile: UserProfile | null;
  wealthMode: "cashflow" | "total";
  horizonMonths: number;
  cards: Card[];
  accounts: Account[];
  tags: Tag[];
  workflows: Workflow[];
  transactions: Transaction[];
}

/**
 * Build the YAML object tree (un-stringified). Splitting build vs stringify
 * lets callers attach extra notes (e.g. AI prompt) before serialization.
 */
export function buildScenarioYaml(input: SerializeInput): ScenarioYaml {
  const accountsByCard = new Map<string, Account[]>();
  for (const a of input.accounts) {
    const list = accountsByCard.get(a.cardId) ?? [];
    list.push(a);
    accountsByCard.set(a.cardId, list);
  }

  const cards: CardYaml[] = input.cards
    .slice()
    .sort((a, b) => a.order - b.order)
    .map((c) => ({
      id: c.id,
      name: c.name,
      ...(c.bank ? { bank: c.bank } : {}),
      ...(c.monogram ? { monogram: c.monogram } : {}),
      accounts: (accountsByCard.get(c.id) ?? [])
        .sort((a, b) => a.order - b.order)
        .map<AccountYaml>((a) => ({
          id: a.id,
          name: a.name,
          type: a.type,
          balance: round2(a.balanceCents / 100),
          rate: a.annualRate,
          ...(a.ceilingCents !== undefined
            ? { ceiling: round2(a.ceilingCents / 100) }
            : {}),
          ...(a.taxOnInterest ? { tax_on_interest: true } : {}),
          ...(a.taxRate !== undefined ? { tax_rate: a.taxRate } : {}),
          ...(a.notes ? { notes: a.notes } : {}),
        })),
    }));

  // Group workflows: top-level (non-TRIGGERED_BY) with their children nested.
  const childrenByParent = new Map<string, Workflow[]>();
  for (const w of input.workflows) {
    if (w.schedule.type === "TRIGGERED_BY") {
      const parent = (w.schedule as { workflowId: string }).workflowId;
      const list = childrenByParent.get(parent) ?? [];
      list.push(w);
      childrenByParent.set(parent, list);
    }
  }
  const seen = new Set<string>();
  const toYamlWorkflow = (w: Workflow): WorkflowYaml => {
    seen.add(w.id);
    const node: WorkflowYaml = {
      id: w.id,
      name: w.name,
      kind: w.kind,
      enabled: w.enabled,
      amount: amountToYaml(w.amount),
    };
    if (w.schedule.type !== "TRIGGERED_BY") {
      node.schedule = scheduleToYaml(w.schedule);
    }
    if (w.fromAccountId) node.from = w.fromAccountId;
    if (w.toAccountId) node.to = w.toAccountId;
    if (w.tagIds.length) node.tags = [...w.tagIds];
    if (w.startDate) node.start_date = w.startDate;
    if (w.endDate) node.end_date = w.endDate;
    if (w.redirectAfterCleared) node.redirect_after_cleared = w.redirectAfterCleared;
    if (w.volatility !== undefined) node.volatility = w.volatility;
    if (w.probability !== undefined) node.probability = w.probability;
    if (w.notes) node.notes = w.notes;
    const kids = childrenByParent.get(w.id);
    if (kids && kids.length > 0) {
      node.children = kids
        .sort((a, b) => a.order - b.order)
        .map(toYamlWorkflow);
    }
    return node;
  };

  const topLevel = input.workflows
    .filter((w) => w.schedule.type !== "TRIGGERED_BY")
    .sort((a, b) => a.order - b.order);

  const workflows = topLevel.map(toYamlWorkflow);

  // Orphan TRIGGERED_BY children whose parent isn't in the same scenario
  for (const w of input.workflows) {
    if (seen.has(w.id)) continue;
    workflows.push(toYamlWorkflow(w));
  }

  const out: ScenarioYaml = {
    version: 1,
    exported_at: new Date().toISOString(),
    scenario: {
      name: input.scenarioName,
      is_real: input.isRealScenario,
    },
    wealth_mode: input.wealthMode,
    horizon_months: input.horizonMonths,
    cards,
    tags: input.tags.length
      ? input.tags.map((t) => ({ id: t.id, label: t.label }))
      : undefined,
    workflows,
    transactions: input.transactions.length
      ? input.transactions.slice(0, 100).map<TransactionYaml>((t) => ({
          ...(t.id ? { id: t.id } : {}),
          date: t.date,
          kind: t.kind,
          amount_eur: round2(t.amountCents / 100),
          ...(t.fromAccountId ? { from: t.fromAccountId } : {}),
          ...(t.toAccountId ? { to: t.toAccountId } : {}),
          ...(t.label ? { label: t.label } : {}),
          ...(t.note ? { note: t.note } : {}),
          ...(t.tagIds.length ? { tags: [...t.tagIds] } : {}),
        }))
      : undefined,
  };

  if (input.profile) {
    const p = input.profile;
    const prof: NonNullable<ScenarioYaml["profile"]> = {};
    if (p.status) prof.status = p.status;
    if (p.birthYear !== undefined) prof.birth_year = p.birthYear;
    if (p.marital) prof.marital = p.marital;
    if (p.childrenCount !== undefined) prof.children = p.childrenCount;
    if (p.autoEntrepreneurCategory) prof.auto_entrepreneur_category = p.autoEntrepreneurCategory;
    if (p.freeNote) prof.free_note = p.freeNote;
    if (Object.keys(prof).length > 0) out.profile = prof;
  }

  return out;
}

export function serializeScenarioYaml(input: SerializeInput): string {
  const tree = buildScenarioYaml(input);
  return yaml.dump(tree, {
    indent: 2,
    lineWidth: 100,
    noRefs: true,
    sortKeys: false,
  });
}

function scheduleToYaml(s: Schedule): ScheduleYaml {
  switch (s.type) {
    case "MONTHLY":
      return { type: "monthly", day: s.dayOfMonth };
    case "QUARTERLY":
      return {
        type: "quarterly",
        month_in_quarter: s.monthInQuarter,
        day: s.dayOfMonth,
      };
    case "YEARLY":
      return { type: "yearly", month: s.month, day: s.dayOfMonth };
    case "CUSTOM_DATES":
      return { type: "custom_dates", dates: [...s.dates] };
    case "TRIGGERED_BY":
      return { type: "triggered_by", parent: s.workflowId };
  }
}

function amountToYaml(a: AmountMode): AmountYaml {
  if (a.type === "FIXED") return { fixed_eur: round2(a.cents / 100) };
  if (a.basis === "TRIGGER_AMOUNT") return { percent_of_trigger: a.ratio };
  return { percent_of_source: a.ratio };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

// ─────────────────────────────────────────────
//   Import — parse + validate
// ─────────────────────────────────────────────

export interface ParsedScenario {
  yaml: ScenarioYaml;
  /** Workflows already flattened (children unwrapped) and their schedules
   * canonicalised. Pass these straight to useWorkflows().create(). */
  workflows: WorkflowParseResult[];
  transactions: TransactionParseResult[];
  /** Warnings the caller can surface in the diff UI. Non-fatal. */
  warnings: string[];
}

export interface WorkflowParseResult {
  /** Original yaml id (only meaningful for cross-reference resolution). */
  yamlId: string;
  name: string;
  kind: TransactionKind;
  enabled: boolean;
  schedule: Schedule;
  amount: AmountMode;
  fromAccountId?: string;
  toAccountId?: string;
  tagIds: string[];
  startDate: string;
  endDate?: string;
  redirectAfterCleared?: string;
  volatility?: number;
  probability?: number;
  notes?: string;
  /** AI's per-workflow rationale, displayed in the diff UI; merged into
   * the workflow's `notes` field on apply for traceability. */
  rationale?: string;
  /** Parent's yamlId (only set for nested children). */
  parentYamlId?: string;
}

export interface TransactionParseResult {
  date: string;
  kind: TransactionKind;
  amountCents: number;
  fromAccountId?: string;
  toAccountId?: string;
  label?: string;
  note?: string;
  tagIds: string[];
}

/**
 * Parse a YAML string and validate against the user's current accounts +
 * tags. Throws on hard schema errors; returns warnings for soft issues
 * (e.g. orphan TRIGGERED_BY parent).
 */
export function parseScenarioYaml(
  text: string,
  context: {
    accounts: Account[];
    tags: Tag[];
  },
): ParsedScenario {
  let raw: unknown;
  try {
    raw = yaml.load(text);
  } catch (err) {
    throw new Error(
      `YAML 解析失败：${(err as Error).message}\n请检查缩进、字符串引号、或粘贴是否完整`,
    );
  }

  if (!raw || typeof raw !== "object") {
    throw new Error("YAML 顶层必须是一个对象");
  }
  const obj = raw as Partial<ScenarioYaml>;
  if (obj.version !== 1) {
    throw new Error(
      `不支持的 schema 版本：${obj.version ?? "(missing)"}（期望 1）`,
    );
  }
  if (!Array.isArray(obj.workflows)) {
    throw new Error("缺少 workflows 数组");
  }

  const accountIds = new Set(context.accounts.map((a) => a.id));
  const tagIds = new Set(context.tags.map((t) => t.id));
  const warnings: string[] = [];

  // First pass: collect all yaml ids (for cross-reference checks)
  const yamlIds = new Set<string>();
  function collectIds(list: WorkflowYaml[]) {
    for (const w of list) {
      if (yamlIds.has(w.id)) {
        throw new Error(`workflow id 重复：${w.id}`);
      }
      yamlIds.add(w.id);
      if (w.children) collectIds(w.children);
    }
  }
  collectIds(obj.workflows);

  // Second pass: flatten + validate
  const flat: WorkflowParseResult[] = [];

  function visit(w: WorkflowYaml, parentId?: string) {
    const accountResolve = (id: string | undefined, label: string) => {
      if (!id) return undefined;
      if (!accountIds.has(id)) {
        throw new Error(
          `workflow「${w.name}」的 ${label} 引用了不存在的账户 id「${id}」。请先在 /cards 创建该账户，或检查 YAML`,
        );
      }
      return id;
    };

    const tagResolve = (ids: string[] | undefined): string[] => {
      if (!ids || ids.length === 0) return [];
      const out: string[] = [];
      for (const id of ids) {
        if (!tagIds.has(id)) {
          warnings.push(
            `workflow「${w.name}」引用了未知 tag id「${id}」(已忽略)`,
          );
          continue;
        }
        out.push(id);
      }
      return out;
    };

    // Schedule
    let schedule: Schedule;
    if (parentId) {
      // Nested child → triggered by parent (regardless of explicit schedule)
      schedule = { type: "TRIGGERED_BY", workflowId: parentId };
    } else if (w.schedule) {
      schedule = scheduleFromYaml(w.schedule, w.name, yamlIds);
    } else {
      throw new Error(`workflow「${w.name}」缺少 schedule`);
    }

    // Amount
    if (!w.amount) throw new Error(`workflow「${w.name}」缺少 amount`);
    const amount = amountFromYaml(w.amount, w.name);

    flat.push({
      yamlId: w.id,
      name: w.name.trim() || "(未命名)",
      kind: w.kind,
      enabled: w.enabled ?? true,
      schedule,
      amount,
      fromAccountId: accountResolve(w.from, "from"),
      toAccountId: accountResolve(w.to, "to"),
      tagIds: tagResolve(w.tags),
      startDate: w.start_date ?? new Date().toISOString().slice(0, 10),
      endDate: w.end_date,
      redirectAfterCleared: accountResolve(
        w.redirect_after_cleared,
        "redirect_after_cleared",
      ),
      volatility: w.volatility,
      probability: w.probability,
      notes: w.notes,
      rationale: w.rationale?.trim() || undefined,
      parentYamlId: parentId,
    });

    if (w.children) {
      for (const child of w.children) {
        visit(child, w.id);
      }
    }
  }

  for (const w of obj.workflows) visit(w);

  // Transactions
  const txs: TransactionParseResult[] = [];
  if (obj.transactions) {
    for (const t of obj.transactions) {
      const accountResolve = (id: string | undefined) => {
        if (!id) return undefined;
        if (!accountIds.has(id)) {
          throw new Error(
            `transaction (${t.date}) 引用了不存在的账户 id「${id}」`,
          );
        }
        return id;
      };
      txs.push({
        date: t.date,
        kind: t.kind,
        amountCents: Math.round(t.amount_eur * 100),
        fromAccountId: accountResolve(t.from),
        toAccountId: accountResolve(t.to),
        label: t.label,
        note: t.note,
        tagIds: (t.tags ?? []).filter((id) => tagIds.has(id)),
      });
    }
  }

  return { yaml: obj as ScenarioYaml, workflows: flat, transactions: txs, warnings };
}

function scheduleFromYaml(
  s: ScheduleYaml,
  ctx: string,
  yamlIds: Set<string>,
): Schedule {
  switch (s.type) {
    case "monthly":
      return { type: "MONTHLY", dayOfMonth: clampDay(s.day) };
    case "quarterly":
      if (![1, 2, 3].includes(s.month_in_quarter)) {
        throw new Error(`schedule (${ctx}) month_in_quarter 必须是 1 / 2 / 3`);
      }
      return {
        type: "QUARTERLY",
        monthInQuarter: s.month_in_quarter,
        dayOfMonth: clampDay(s.day),
      };
    case "yearly":
      if (s.month < 1 || s.month > 12) {
        throw new Error(`schedule (${ctx}) month 必须是 1–12`);
      }
      return { type: "YEARLY", month: s.month, dayOfMonth: clampDay(s.day) };
    case "custom_dates":
      return { type: "CUSTOM_DATES", dates: [...s.dates] };
    case "triggered_by":
      if (!yamlIds.has(s.parent)) {
        throw new Error(
          `schedule (${ctx}) triggered_by 引用了不存在的 workflow id「${s.parent}」`,
        );
      }
      // workflowId here is still the yaml id; resolved in second-pass
      // remap when actually creating workflows in DB.
      return { type: "TRIGGERED_BY", workflowId: s.parent };
  }
  throw new Error(`schedule (${ctx}) type 无法识别`);
}

/**
 * Materialise parsed workflows into engine-ready Workflow[] objects so we
 * can run them through `runProjection` / `buildSankey` BEFORE the user
 * commits the import. Unknown / new yamlIds get temporary db ids; existing
 * yaml ids that match real db workflows are preserved (so the resulting
 * sankey graph identifies "same workflow" across before/after).
 */
export function materialiseWorkflows(
  parsed: WorkflowParseResult[],
  scenarioId: string,
  existingIds: Set<string>,
): import("~/types/types").Workflow[] {
  const idMap = new Map<string, string>();
  for (const w of parsed) {
    idMap.set(w.yamlId, existingIds.has(w.yamlId) ? w.yamlId : `tmp-${w.yamlId}`);
  }
  const ts = new Date().toISOString();
  return parsed.map((w, i) => {
    let schedule: Schedule = w.schedule;
    if (schedule.type === "TRIGGERED_BY") {
      const parent = idMap.get(schedule.workflowId) ?? schedule.workflowId;
      schedule = { ...schedule, workflowId: parent };
    }
    return {
      id: idMap.get(w.yamlId)!,
      scenarioId,
      name: w.name,
      enabled: w.enabled,
      kind: w.kind,
      schedule,
      amount: w.amount,
      fromAccountId: w.fromAccountId,
      toAccountId: w.toAccountId,
      tagIds: w.tagIds,
      startDate: w.startDate,
      endDate: w.endDate,
      redirectAfterCleared: w.redirectAfterCleared,
      volatility: w.volatility,
      probability: w.probability,
      notes: w.notes,
      order: i,
      createdAt: ts,
      updatedAt: ts,
    };
  });
}

function clampDay(d: number): number {
  if (!Number.isFinite(d)) return 1;
  return Math.max(1, Math.min(31, Math.round(d)));
}

function amountFromYaml(a: AmountYaml, ctx: string): AmountMode {
  if ("fixed_eur" in a) {
    return { type: "FIXED", cents: Math.round(a.fixed_eur * 100) };
  }
  if ("percent_of_trigger" in a) {
    return {
      type: "PERCENT",
      ratio: a.percent_of_trigger,
      basis: "TRIGGER_AMOUNT",
    };
  }
  if ("percent_of_source" in a) {
    return {
      type: "PERCENT",
      ratio: a.percent_of_source,
      basis: "SOURCE_BALANCE",
    };
  }
  throw new Error(
    `amount (${ctx}) 必须是 fixed_eur / percent_of_trigger / percent_of_source 三选一`,
  );
}
