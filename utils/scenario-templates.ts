/**
 * Pre-built starter scenarios — one click and the user has a full working
 * model: cards + accounts + workflows. They land on the projection page
 * 30 seconds in, instead of after a 30-minute setup.
 *
 * The templates are intentionally simple — 1 card, 2-4 accounts, 3-5
 * workflows. Users can edit anything afterward.
 */
import type {
  AccountType,
  AmountMode,
  Schedule,
  TransactionKind,
} from "~/types/types";

export interface AccountSeed {
  name: string;
  type: AccountType;
  annualRate: number;
  ceilingCents?: number;
  balanceCents: number;
  taxOnInterest?: boolean;
  taxRate?: number;
  /** Semantic role for the onboarding wizard to override defaults. */
  role?: "cash" | "savings";
  /**
   * Mark this seed as a mirror (预留资金) of another seed in the same
   * template. Reference by the parent seed's `name`. The apply pass
   * resolves it to the parent's actual id once it's been created.
   */
  mirrorOfName?: string;
  /** Optional reserve target (cents). Only when mirrorOfName is set. */
  reserveTargetCents?: number;
  /** Optional reserve deadline (ISO date). Only when mirrorOfName is set. */
  reserveDeadline?: string;
}

export interface WorkflowSeed {
  /** Local key used to wire up TRIGGERED_BY children to parents. */
  key: string;
  name: string;
  kind: TransactionKind;
  /** Semantic role for the onboarding wizard to override defaults. */
  role?: "income" | "rent" | "living";
  schedule:
    | { type: "MONTHLY"; dayOfMonth: number }
    | { type: "QUARTERLY"; monthInQuarter: 1 | 2 | 3; dayOfMonth: number }
    | { type: "YEARLY"; month: number; dayOfMonth: number }
    | { type: "TRIGGERED_BY"; parentKey: string };
  amount:
    | { type: "FIXED"; cents: number }
    | {
        type: "PERCENT";
        ratio: number;
        basis: "TRIGGER_AMOUNT" | "SOURCE_BALANCE";
      };
  /** account local keys (matches AccountSeed.name) */
  fromAccount?: string;
  toAccount?: string;
  tags?: string[];
  volatility?: number;
  probability?: number;
}

export interface ScenarioTemplate {
  id: string;
  emoji: string;
  title: string;
  subtitle: string;
  description: string;
  cardName: string;
  cardBank: string;
  cardMonogram: string;
  cardTone: string;
  accounts: AccountSeed[];
  workflows: WorkflowSeed[];
  /** Recommended profile.status for first-time users */
  defaultStatus?: "PARTICULIER" | "SALARIE" | "AUTO_ENTREPRENEUR" | "ETUDIANT";
}

// ─────────────────────────────────────────────────────────
//  Template 1: 学生 / 工签新手
// ─────────────────────────────────────────────────────────

const STUDENT: ScenarioTemplate = {
  id: "student",
  emoji: "🎓",
  title: "学生 / 工签新手",
  subtitle: "刚到法国，账户简单，先建模看看",
  description:
    "活期 + Livret A 起步。月入 ~1 200 €（兼职 / 实习），月出 ~1 000 €（房租 + 生活）。",
  cardName: "BNP Paribas",
  cardBank: "BNP Paribas",
  cardMonogram: "BNP",
  cardTone: "--color-mcs-tone-pine",
  defaultStatus: "ETUDIANT",
  accounts: [
    {
      name: "活期账户",
      type: "CURRENT",
      annualRate: 0,
      balanceCents: 80_000,
      role: "cash",
    },
    {
      name: "Livret A",
      type: "LIVRET_A",
      annualRate: 0.03,
      ceilingCents: 2_295_000,
      balanceCents: 200_000,
      role: "savings",
    },
  ],
  workflows: [
    {
      key: "income",
      name: "兼职 / 实习",
      kind: "INCOME",
      role: "income",
      schedule: { type: "MONTHLY", dayOfMonth: 1 },
      amount: { type: "FIXED", cents: 120_000 },
      toAccount: "活期账户",
      tags: ["收入"],
      volatility: 0.15,
    },
    {
      key: "rent",
      name: "房租 / CAF 后",
      kind: "EXPENSE",
      role: "rent",
      schedule: { type: "MONTHLY", dayOfMonth: 5 },
      amount: { type: "FIXED", cents: 55_000 },
      fromAccount: "活期账户",
      tags: ["房租"],
    },
    {
      key: "living",
      name: "日常生活",
      kind: "EXPENSE",
      role: "living",
      schedule: { type: "MONTHLY", dayOfMonth: 15 },
      amount: { type: "FIXED", cents: 45_000 },
      fromAccount: "活期账户",
      tags: ["生活"],
      volatility: 0.2,
    },
    {
      key: "savings",
      name: "储蓄",
      kind: "TRANSFER",
      schedule: { type: "TRIGGERED_BY", parentKey: "income" },
      amount: { type: "PERCENT", ratio: 0.15, basis: "TRIGGER_AMOUNT" },
      fromAccount: "活期账户",
      toAccount: "Livret A",
      tags: ["储蓄"],
    },
  ],
};

// ─────────────────────────────────────────────────────────
//  Template 2: 雇员（Salarié）
// ─────────────────────────────────────────────────────────

const SALARIE: ScenarioTemplate = {
  id: "salarie",
  emoji: "💼",
  title: "雇员 Salarié",
  subtitle: "稳定工资 + 储蓄 + 投资三件套",
  description:
    "活期 + Livret A + LDDS + PEA。月入 ~3 000 €，月出 ~2 100 €，工资到账自动分流。",
  cardName: "Boursorama",
  cardBank: "Boursorama",
  cardMonogram: "BRS",
  cardTone: "--color-mcs-tone-coral",
  defaultStatus: "SALARIE",
  accounts: [
    {
      name: "活期账户",
      type: "CURRENT",
      annualRate: 0,
      balanceCents: 250_000,
      role: "cash",
    },
    {
      name: "Livret A",
      type: "LIVRET_A",
      annualRate: 0.03,
      ceilingCents: 2_295_000,
      balanceCents: 800_000,
      role: "savings",
    },
    {
      name: "LDDS",
      type: "LDDS",
      annualRate: 0.03,
      ceilingCents: 1_200_000,
      balanceCents: 300_000,
    },
    {
      name: "PEA",
      type: "PEA",
      annualRate: 0.06,
      ceilingCents: 15_000_000,
      taxOnInterest: true,
      taxRate: 0.172,
      balanceCents: 500_000,
    },
  ],
  workflows: [
    {
      key: "salary",
      name: "工资",
      kind: "INCOME",
      role: "income",
      schedule: { type: "MONTHLY", dayOfMonth: 1 },
      amount: { type: "FIXED", cents: 300_000 },
      toAccount: "活期账户",
      tags: ["工资"],
      volatility: 0.05,
    },
    {
      key: "rent",
      name: "房租",
      kind: "EXPENSE",
      role: "rent",
      schedule: { type: "MONTHLY", dayOfMonth: 5 },
      amount: { type: "FIXED", cents: 110_000 },
      fromAccount: "活期账户",
      tags: ["房租"],
    },
    {
      key: "living",
      name: "日常 + 订阅",
      kind: "EXPENSE",
      role: "living",
      schedule: { type: "MONTHLY", dayOfMonth: 10 },
      amount: { type: "FIXED", cents: 80_000 },
      fromAccount: "活期账户",
      tags: ["生活"],
      volatility: 0.15,
    },
    {
      key: "save_a",
      name: "Livret A 储蓄",
      kind: "TRANSFER",
      schedule: { type: "TRIGGERED_BY", parentKey: "salary" },
      amount: { type: "PERCENT", ratio: 0.15, basis: "TRIGGER_AMOUNT" },
      fromAccount: "活期账户",
      toAccount: "Livret A",
      tags: ["储蓄"],
    },
    {
      key: "invest",
      name: "PEA 月定投",
      kind: "TRANSFER",
      schedule: { type: "TRIGGERED_BY", parentKey: "salary" },
      amount: { type: "PERCENT", ratio: 0.1, basis: "TRIGGER_AMOUNT" },
      fromAccount: "活期账户",
      toAccount: "PEA",
      tags: ["投资"],
    },
    {
      key: "bonus",
      name: "年终奖（12 月）",
      kind: "INCOME",
      schedule: { type: "YEARLY", month: 12, dayOfMonth: 20 },
      amount: { type: "FIXED", cents: 400_000 },
      toAccount: "活期账户",
      tags: ["奖金"],
      probability: 0.85,
      volatility: 0.3,
    },
  ],
};

// ─────────────────────────────────────────────────────────
//  Template 3: Auto-entrepreneur
// ─────────────────────────────────────────────────────────

const AUTO_ENTREPRENEUR: ScenarioTemplate = {
  id: "auto-entrepreneur",
  emoji: "🚀",
  title: "Auto-entrepreneur",
  subtitle: "自由职业，收入波动 + 季度税",
  description:
    "活期 + Livret A + PEA。月入波动 ±25%，季度交 URSSAF，年度报 IR。",
  cardName: "Qonto",
  cardBank: "Qonto",
  cardMonogram: "QTO",
  cardTone: "--color-mcs-tone-lilac",
  defaultStatus: "AUTO_ENTREPRENEUR",
  accounts: [
    {
      name: "Pro 活期",
      type: "CURRENT",
      annualRate: 0,
      balanceCents: 600_000,
      role: "cash",
    },
    {
      name: "URSSAF 预留",
      type: "OTHER",
      annualRate: 0,
      balanceCents: 110_000,
      mirrorOfName: "Pro 活期",
      reserveTargetCents: 360_000,
    },
    {
      name: "TVA 预留",
      type: "OTHER",
      annualRate: 0,
      balanceCents: 50_000,
      mirrorOfName: "Pro 活期",
    },
    {
      name: "年报预留",
      type: "OTHER",
      annualRate: 0,
      balanceCents: 90_000,
      mirrorOfName: "Pro 活期",
      reserveTargetCents: 350_000,
    },
    {
      name: "Livret A",
      type: "LIVRET_A",
      annualRate: 0.03,
      ceilingCents: 2_295_000,
      balanceCents: 1_500_000,
      role: "savings",
    },
    {
      name: "PEA",
      type: "PEA",
      annualRate: 0.06,
      ceilingCents: 15_000_000,
      taxOnInterest: true,
      taxRate: 0.172,
      balanceCents: 800_000,
    },
  ],
  workflows: [
    {
      key: "revenue",
      name: "客户回款",
      kind: "INCOME",
      role: "income",
      schedule: { type: "MONTHLY", dayOfMonth: 28 },
      amount: { type: "FIXED", cents: 450_000 },
      toAccount: "Pro 活期",
      tags: ["收入"],
      volatility: 0.25,
    },
    {
      key: "urssaf",
      name: "URSSAF（季度）",
      kind: "EXPENSE",
      schedule: { type: "QUARTERLY", monthInQuarter: 1, dayOfMonth: 5 },
      amount: { type: "FIXED", cents: 360_000 },
      fromAccount: "URSSAF 预留",
      tags: ["税"],
    },
    {
      key: "urssaf_reserve",
      name: "URSSAF 计提 22%",
      kind: "TRANSFER",
      schedule: { type: "TRIGGERED_BY", parentKey: "revenue" },
      amount: { type: "PERCENT", ratio: 0.22, basis: "TRIGGER_AMOUNT" },
      fromAccount: "Pro 活期",
      toAccount: "URSSAF 预留",
      tags: ["税"],
    },
    {
      key: "tva_reserve",
      name: "TVA 计提 20%",
      kind: "TRANSFER",
      schedule: { type: "TRIGGERED_BY", parentKey: "revenue" },
      amount: { type: "PERCENT", ratio: 0.2, basis: "TRIGGER_AMOUNT" },
      fromAccount: "Pro 活期",
      toAccount: "TVA 预留",
      tags: ["税"],
    },
    {
      key: "ir_reserve",
      name: "年报税月度计提",
      kind: "TRANSFER",
      schedule: { type: "MONTHLY", dayOfMonth: 28 },
      amount: { type: "FIXED", cents: 30_000 },
      fromAccount: "Pro 活期",
      toAccount: "年报预留",
      tags: ["税"],
    },
    {
      key: "rent",
      name: "房租",
      kind: "EXPENSE",
      role: "rent",
      schedule: { type: "MONTHLY", dayOfMonth: 5 },
      amount: { type: "FIXED", cents: 90_000 },
      fromAccount: "Pro 活期",
      tags: ["房租"],
    },
    {
      key: "living",
      name: "日常开销",
      kind: "EXPENSE",
      role: "living",
      schedule: { type: "MONTHLY", dayOfMonth: 15 },
      amount: { type: "FIXED", cents: 70_000 },
      fromAccount: "Pro 活期",
      tags: ["生活"],
      volatility: 0.2,
    },
    {
      key: "savings",
      name: "Livret A 月供",
      kind: "TRANSFER",
      schedule: { type: "MONTHLY", dayOfMonth: 1 },
      amount: { type: "FIXED", cents: 50_000 },
      fromAccount: "Pro 活期",
      toAccount: "Livret A",
      tags: ["储蓄"],
    },
    {
      key: "ir_yearly",
      name: "IR 年度结算",
      kind: "EXPENSE",
      schedule: { type: "YEARLY", month: 9, dayOfMonth: 15 },
      amount: { type: "FIXED", cents: 350_000 },
      fromAccount: "年报预留",
      tags: ["税"],
      probability: 1,
    },
  ],
};

export const SCENARIO_TEMPLATES: ScenarioTemplate[] = [
  STUDENT,
  SALARIE,
  AUTO_ENTREPRENEUR,
];

export function findScenarioTemplate(
  id: string,
): ScenarioTemplate | undefined {
  return SCENARIO_TEMPLATES.find((t) => t.id === id);
}
