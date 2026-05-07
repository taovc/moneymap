/**
 * Life-event seeds — pre-built workflow recipes for common life changes
 * (unemployment, baby, house purchase, salary raise, early retirement,
 * medical emergency). Picking one and filling 2-3 fields wires up several
 * workflows at once on the user's existing scenario.
 *
 * Differs from `scenario-templates.ts` (full first-time setup with cards
 * + accounts): life-events drop into an existing model and only create
 * workflows.
 */
import { addMonths } from "date-fns";
import type { TransactionKind } from "~/types/types";

// ─────────────────────────────────────────────
//   Field declarations (UI-driven form)
// ─────────────────────────────────────────────

export type LifeEventFieldKind =
  | "amount" //  EUR amount → cents
  | "duration-months" //  whole months
  | "account" //  any non-debt account
  | "date"; //  ISO YYYY-MM-DD

export interface LifeEventField {
  key: string;
  label: string;
  kind: LifeEventFieldKind;
  defaultCents?: number;
  defaultMonths?: number;
  defaultDateOffset?: "today" | "next-month-1st";
  hint?: string;
}

// ─────────────────────────────────────────────
//   Output shape — what the composable feeds to useWorkflows().create()
// ─────────────────────────────────────────────

export interface BuiltWorkflow {
  name: string;
  kind: TransactionKind;
  schedule:
    | { type: "MONTHLY"; dayOfMonth: number }
    | { type: "YEARLY"; month: number; dayOfMonth: number }
    | { type: "CUSTOM_DATES"; dates: string[] };
  amountCents: number;
  fromAccountId?: string;
  toAccountId?: string;
  startDate: string;
  endDate?: string;
  volatility?: number;
  probability?: number;
  notes?: string;
}

export interface LifeEventBuildContext {
  /** Resolved param values keyed by field.key */
  params: Record<string, number | string>;
}

export interface LifeEvent {
  id: string;
  emoji: string;
  title: string;
  subtitle: string;
  /** Long-form summary shown in the picker once the event is selected. */
  description: string;
  /** Tone/category — controls accent color in the UI grid. */
  tone:
    | "danger" //  unemployment, medical
    | "positive" //  raise, retirement
    | "warning" //  house, baby
    | "info"; //  default
  fields: LifeEventField[];
  build: (ctx: LifeEventBuildContext) => BuiltWorkflow[];
}

// ─────────────────────────────────────────────
//   Helpers
// ─────────────────────────────────────────────

function isoAddMonths(date: string, months: number): string {
  const d = new Date(`${date}T00:00:00`);
  return addMonths(d, months).toISOString().slice(0, 10);
}

function dayOf(date: string): number {
  const d = Number(date.slice(8, 10));
  return d > 0 && d <= 31 ? d : 1;
}

function monthOf(date: string): number {
  const m = Number(date.slice(5, 7));
  return m >= 1 && m <= 12 ? m : 1;
}

// ─────────────────────────────────────────────
//   Catalog
// ─────────────────────────────────────────────

export const LIFE_EVENTS: LifeEvent[] = [
  {
    id: "unemployment",
    emoji: "📉",
    title: "失业",
    subtitle: "ARE 失业津贴 (chômage) 阶段",
    description:
      "建一条月度津贴入账的 workflow，覆盖你预计失业的期数。原工资 workflow 不会被自动停掉——你可以手动暂停或加 endDate。",
    tone: "danger",
    fields: [
      {
        key: "monthly",
        label: "失业津贴 (月)",
        kind: "amount",
        defaultCents: 150_000,
        hint: "ARE 一般为原工资的 ~57%",
      },
      {
        key: "duration",
        label: "持续月数",
        kind: "duration-months",
        defaultMonths: 6,
      },
      {
        key: "toAccount",
        label: "到账账户",
        kind: "account",
        hint: "通常是日常活期账户",
      },
      {
        key: "startDate",
        label: "起始日期",
        kind: "date",
        defaultDateOffset: "next-month-1st",
      },
    ],
    build: ({ params }) => {
      const start = String(params.startDate);
      const months = Number(params.duration);
      const end = isoAddMonths(start, months);
      return [
        {
          name: "失业津贴 (chômage)",
          kind: "INCOME",
          schedule: { type: "MONTHLY", dayOfMonth: dayOf(start) },
          amountCents: Number(params.monthly),
          toAccountId: String(params.toAccount),
          startDate: start,
          endDate: end,
          notes: "由「生活事件」生成，原工资 workflow 需手动暂停",
        },
      ];
    },
  },

  {
    id: "baby",
    emoji: "👶",
    title: "生孩子",
    subtitle: "Naissance + CAF + 育儿支出",
    description:
      "生成 3 条：一次性出生津贴、月度家庭津贴 (CAF)、月度育儿额外开销。",
    tone: "warning",
    fields: [
      {
        key: "birthBonus",
        label: "一次性出生津贴",
        kind: "amount",
        defaultCents: 100_000,
        hint: "Prime à la naissance ~ 1 066 €",
      },
      {
        key: "monthlyAllowance",
        label: "月度家庭津贴",
        kind: "amount",
        defaultCents: 20_000,
      },
      {
        key: "monthlyExtra",
        label: "月度育儿支出",
        kind: "amount",
        defaultCents: 30_000,
        hint: "尿布 / 奶粉 / 托儿费等",
      },
      {
        key: "cashAccount",
        label: "活期账户",
        kind: "account",
      },
      {
        key: "startDate",
        label: "预计出生 / 起始日期",
        kind: "date",
        defaultDateOffset: "next-month-1st",
      },
    ],
    build: ({ params }) => {
      const start = String(params.startDate);
      const cashAccount = String(params.cashAccount);
      return [
        {
          name: "出生津贴 (Naissance)",
          kind: "INCOME",
          schedule: { type: "CUSTOM_DATES", dates: [start] },
          amountCents: Number(params.birthBonus),
          toAccountId: cashAccount,
          startDate: start,
        },
        {
          name: "家庭津贴 (CAF)",
          kind: "INCOME",
          schedule: { type: "MONTHLY", dayOfMonth: 5 },
          amountCents: Number(params.monthlyAllowance),
          toAccountId: cashAccount,
          startDate: start,
        },
        {
          name: "育儿支出",
          kind: "EXPENSE",
          schedule: { type: "MONTHLY", dayOfMonth: 10 },
          amountCents: Number(params.monthlyExtra),
          fromAccountId: cashAccount,
          startDate: start,
          volatility: 0.15,
        },
      ];
    },
  },

  {
    id: "buy-house",
    emoji: "🏠",
    title: "买房",
    subtitle: "首付 + 月供",
    description: "一次性首付 + 月供 workflow。月供按你输入的月数自动设 endDate。",
    tone: "warning",
    fields: [
      {
        key: "downPayment",
        label: "首付金额",
        kind: "amount",
        defaultCents: 5_000_000,
      },
      {
        key: "monthlyMortgage",
        label: "月供 (含保险)",
        kind: "amount",
        defaultCents: 120_000,
      },
      {
        key: "duration",
        label: "贷款月数",
        kind: "duration-months",
        defaultMonths: 240,
        hint: "20 年 = 240 / 25 年 = 300",
      },
      {
        key: "cashAccount",
        label: "出资账户",
        kind: "account",
      },
      {
        key: "startDate",
        label: "签约 / 首付日期",
        kind: "date",
        defaultDateOffset: "today",
      },
    ],
    build: ({ params }) => {
      const start = String(params.startDate);
      const months = Number(params.duration);
      const firstPay = isoAddMonths(start, 1);
      const lastPay = isoAddMonths(firstPay, months - 1);
      const cashAccount = String(params.cashAccount);
      return [
        {
          name: "首付",
          kind: "EXPENSE",
          schedule: { type: "CUSTOM_DATES", dates: [start] },
          amountCents: Number(params.downPayment),
          fromAccountId: cashAccount,
          startDate: start,
        },
        {
          name: "月供",
          kind: "EXPENSE",
          schedule: { type: "MONTHLY", dayOfMonth: dayOf(firstPay) },
          amountCents: Number(params.monthlyMortgage),
          fromAccountId: cashAccount,
          startDate: firstPay,
          endDate: lastPay,
        },
      ];
    },
  },

  {
    id: "medical",
    emoji: "🏥",
    title: "医疗紧急",
    subtitle: "罕见但金额波动大",
    description:
      "建一条年度低概率支出（默认每年 10% 概率发生 + ±50% 浮动），用 Monte-Carlo 模拟尾部风险。",
    tone: "danger",
    fields: [
      {
        key: "expected",
        label: "预期金额",
        kind: "amount",
        defaultCents: 50_000,
      },
      {
        key: "probability",
        label: "年发生概率 (%)",
        kind: "duration-months",
        defaultMonths: 10,
        hint: "10 = 10%; 20 = 20%",
      },
      {
        key: "cashAccount",
        label: "出资账户",
        kind: "account",
      },
      {
        key: "startDate",
        label: "起始日期",
        kind: "date",
        defaultDateOffset: "today",
      },
    ],
    build: ({ params }) => {
      const start = String(params.startDate);
      const probPercent = Number(params.probability);
      return [
        {
          name: "医疗紧急 (random)",
          kind: "EXPENSE",
          schedule: {
            type: "YEARLY",
            month: monthOf(start),
            dayOfMonth: dayOf(start),
          },
          amountCents: Number(params.expected),
          fromAccountId: String(params.cashAccount),
          startDate: start,
          probability: Math.max(0, Math.min(1, probPercent / 100)),
          volatility: 0.5,
          notes: "只在 Monte-Carlo / 随机模式生效",
        },
      ];
    },
  },

  {
    id: "salary-raise",
    emoji: "📈",
    title: "涨薪",
    subtitle: "月度差额",
    description:
      "建一条月度增量收入。原工资 workflow 不动——这条只补差额，方便对比前后。",
    tone: "positive",
    fields: [
      {
        key: "delta",
        label: "每月差额",
        kind: "amount",
        defaultCents: 20_000,
      },
      {
        key: "toAccount",
        label: "到账账户",
        kind: "account",
      },
      {
        key: "startDate",
        label: "生效日期",
        kind: "date",
        defaultDateOffset: "next-month-1st",
      },
    ],
    build: ({ params }) => {
      const start = String(params.startDate);
      return [
        {
          name: "加薪后差额",
          kind: "INCOME",
          schedule: { type: "MONTHLY", dayOfMonth: dayOf(start) },
          amountCents: Number(params.delta),
          toAccountId: String(params.toAccount),
          startDate: start,
        },
      ];
    },
  },

  {
    id: "early-retirement",
    emoji: "🌅",
    title: "提前退休",
    subtitle: "月度退休金",
    description:
      "建一条月度退休金入账。原工资 workflow 不会被自动停掉——你可以给它加 endDate 与本条同步。",
    tone: "positive",
    fields: [
      {
        key: "monthly",
        label: "月度退休金",
        kind: "amount",
        defaultCents: 150_000,
      },
      {
        key: "toAccount",
        label: "到账账户",
        kind: "account",
      },
      {
        key: "startDate",
        label: "退休日期",
        kind: "date",
        defaultDateOffset: "next-month-1st",
      },
    ],
    build: ({ params }) => {
      const start = String(params.startDate);
      return [
        {
          name: "退休金",
          kind: "INCOME",
          schedule: { type: "MONTHLY", dayOfMonth: dayOf(start) },
          amountCents: Number(params.monthly),
          toAccountId: String(params.toAccount),
          startDate: start,
        },
      ];
    },
  },
];

export function findLifeEvent(id: string): LifeEvent | undefined {
  return LIFE_EVENTS.find((e) => e.id === id);
}
