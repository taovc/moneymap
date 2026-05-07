/**
 * Demo data loader — populates a complete, realistic-looking scenario in
 * one click so visitors can poke around without entering anything.
 *
 * Profile: French salaried employee (SALARIE), ~€3 800 net income.
 * 3 cards, 7 accounts, ~10 workflows, 12 months of one-off transactions.
 *
 * Marker: every record gets a `[demo]` prefix in `notes` so we can find &
 * wipe them later without nuking user-created data.
 */
import { addDays, formatISO, subMonths } from "date-fns";
import { db, newId, toPlain } from "./db";
import type {
  Account,
  Card,
  Tag,
  Transaction,
  Workflow,
} from "~/types/types";

const DEMO_NOTE_TAG = "[demo]";

interface AccountSpec {
  key: string;
  cardKey: string;
  name: string;
  type: Account["type"];
  annualRate: number;
  ceilingCents?: number;
  taxOnInterest?: boolean;
  taxRate?: number;
  balanceCents: number;
}

interface CardSpec {
  key: string;
  name: string;
  bank: string;
  monogram: string;
  accentColor: string;
  order: number;
}

const CARDS: CardSpec[] = [
  {
    key: "bnp",
    name: "BNP Paribas",
    bank: "BNP Paribas",
    monogram: "BNP",
    accentColor: "--color-mcs-tone-pine",
    order: 0,
  },
  {
    key: "bourso",
    name: "Boursorama",
    bank: "Boursorama Banque",
    monogram: "BO",
    accentColor: "--color-mcs-tone-onyx",
    order: 1,
  },
  {
    key: "tr",
    name: "Trade Republic",
    bank: "Trade Republic",
    monogram: "TR",
    accentColor: "--color-mcs-tone-violet",
    order: 2,
  },
];

const ACCOUNTS: AccountSpec[] = [
  {
    key: "bnp-cc",
    cardKey: "bnp",
    name: "Compte courant",
    type: "CURRENT",
    annualRate: 0,
    balanceCents: 4_85000, // €4 850
  },
  {
    key: "bnp-livreta",
    cardKey: "bnp",
    name: "Livret A",
    type: "LIVRET_A",
    annualRate: 0.03,
    ceilingCents: 22_950_00,
    balanceCents: 18_60000, // €18 600
  },
  {
    key: "bnp-ldds",
    cardKey: "bnp",
    name: "LDDS",
    type: "LDDS",
    annualRate: 0.03,
    ceilingCents: 12_000_00,
    balanceCents: 7_20000, // €7 200
  },
  {
    key: "bourso-cc",
    cardKey: "bourso",
    name: "Compte chèques",
    type: "CURRENT",
    annualRate: 0,
    balanceCents: 1_30000, // €1 300
  },
  {
    key: "bourso-pea",
    cardKey: "bourso",
    name: "PEA",
    type: "PEA",
    annualRate: 0.06,
    ceilingCents: 150_000_00,
    taxOnInterest: true,
    taxRate: 0.172, // PS only after 5y
    balanceCents: 12_40000, // €12 400
  },
  {
    key: "tr-cash",
    cardKey: "tr",
    name: "Compte Cash",
    type: "SAVINGS",
    annualRate: 0.04,
    taxOnInterest: true,
    taxRate: 0.30, // PFU
    balanceCents: 6_80000, // €6 800
  },
  {
    key: "bnp-mortgage",
    cardKey: "bnp",
    name: "Prêt immobilier",
    type: "DEBT",
    annualRate: 0.038,
    balanceCents: -148_00000, // -€148 000
  },
];

interface WorkflowSpec {
  key: string;
  name: string;
  kind: Workflow["kind"];
  schedule:
    | { type: "MONTHLY"; dayOfMonth: number }
    | { type: "TRIGGERED_BY"; parentKey: string };
  amount:
    | { type: "FIXED"; cents: number }
    | {
        type: "PERCENT";
        ratio: number;
        basis: "TRIGGER_AMOUNT" | "SOURCE_BALANCE";
      };
  fromKey?: string;
  toKey?: string;
  tags?: string[];
}

const WORKFLOWS: WorkflowSpec[] = [
  // 工资到帐
  {
    key: "salary",
    name: "工资入账",
    kind: "INCOME",
    schedule: { type: "MONTHLY", dayOfMonth: 5 },
    amount: { type: "FIXED", cents: 3_80000 },
    toKey: "bnp-cc",
    tags: ["工资"],
  },
  // 工资到了 → 自动 8% 转 Livret A（200 € 左右）
  {
    key: "salary-to-livreta",
    name: "工资 → Livret A 自动",
    kind: "TRANSFER",
    schedule: { type: "TRIGGERED_BY", parentKey: "salary" },
    amount: { type: "PERCENT", ratio: 0.08, basis: "TRIGGER_AMOUNT" },
    fromKey: "bnp-cc",
    toKey: "bnp-livreta",
    tags: ["储蓄"],
  },
  // 工资到了 → 5% 转 LDDS
  {
    key: "salary-to-ldds",
    name: "工资 → LDDS 自动",
    kind: "TRANSFER",
    schedule: { type: "TRIGGERED_BY", parentKey: "salary" },
    amount: { type: "PERCENT", ratio: 0.05, basis: "TRIGGER_AMOUNT" },
    fromKey: "bnp-cc",
    toKey: "bnp-ldds",
    tags: ["储蓄"],
  },
  // 房贷月供
  {
    key: "mortgage",
    name: "房贷月供",
    kind: "EXPENSE",
    schedule: { type: "MONTHLY", dayOfMonth: 7 },
    amount: { type: "FIXED", cents: 1_05000 },
    fromKey: "bnp-cc",
    toKey: "bnp-mortgage", // pays toward debt
    tags: ["住房"],
  },
  // 水电气
  {
    key: "utilities",
    name: "水电气网",
    kind: "EXPENSE",
    schedule: { type: "MONTHLY", dayOfMonth: 12 },
    amount: { type: "FIXED", cents: 18000 },
    fromKey: "bnp-cc",
    tags: ["住房"],
  },
  // 食物
  {
    key: "food",
    name: "餐饮 / 食品",
    kind: "EXPENSE",
    schedule: { type: "MONTHLY", dayOfMonth: 28 },
    amount: { type: "FIXED", cents: 60000 },
    fromKey: "bnp-cc",
    tags: ["餐饮"],
  },
  // 交通
  {
    key: "transport",
    name: "交通 (Navigo)",
    kind: "EXPENSE",
    schedule: { type: "MONTHLY", dayOfMonth: 1 },
    amount: { type: "FIXED", cents: 8650 },
    fromKey: "bnp-cc",
    tags: ["交通"],
  },
  // 订阅
  {
    key: "subs",
    name: "订阅 (Netflix / Spotify…)",
    kind: "EXPENSE",
    schedule: { type: "MONTHLY", dayOfMonth: 18 },
    amount: { type: "FIXED", cents: 4500 },
    fromKey: "bnp-cc",
    tags: ["订阅"],
  },
  // PEA DCA 每月定投
  {
    key: "pea-dca",
    name: "PEA 月定投",
    kind: "TRANSFER",
    schedule: { type: "MONTHLY", dayOfMonth: 15 },
    amount: { type: "FIXED", cents: 25000 },
    fromKey: "bourso-cc",
    toKey: "bourso-pea",
    tags: ["投资"],
  },
  // BNP CC 每月转一点到 Boursorama 给 PEA 储备
  {
    key: "bnp-to-bourso",
    name: "BNP → Bourso 月转",
    kind: "TRANSFER",
    schedule: { type: "MONTHLY", dayOfMonth: 13 },
    amount: { type: "FIXED", cents: 30000 },
    fromKey: "bnp-cc",
    toKey: "bourso-cc",
    tags: ["内部转账"],
  },
];

const TAG_LABELS = [
  "工资",
  "储蓄",
  "住房",
  "餐饮",
  "交通",
  "订阅",
  "投资",
  "内部转账",
  "医疗",
  "娱乐",
];

interface TxSpec {
  monthsAgo: number;
  day: number;
  kind: Transaction["kind"];
  fromKey?: string;
  toKey?: string;
  cents: number;
  label: string;
  tags: string[];
}

// 12 months of irregular real-life transactions — sprinkled around the
// recurring workflows. Adds texture so insights / month-by-month look real.
const TRANSACTIONS: TxSpec[] = [
  { monthsAgo: 0, day: 22, kind: "EXPENSE", fromKey: "bnp-cc", cents: 11500, label: "周末聚餐", tags: ["娱乐"] },
  { monthsAgo: 1, day: 8, kind: "EXPENSE", fromKey: "bnp-cc", cents: 6800, label: "牙医", tags: ["医疗"] },
  { monthsAgo: 1, day: 19, kind: "EXPENSE", fromKey: "bourso-cc", cents: 4200, label: "Amazon", tags: [] },
  { monthsAgo: 2, day: 14, kind: "INCOME", toKey: "bnp-cc", cents: 25000, label: "副业收入", tags: ["工资"] },
  { monthsAgo: 2, day: 26, kind: "EXPENSE", fromKey: "bnp-cc", cents: 32000, label: "机票（回国）", tags: ["娱乐"] },
  { monthsAgo: 3, day: 3, kind: "EXPENSE", fromKey: "bnp-cc", cents: 8900, label: "理发 + 美容", tags: ["娱乐"] },
  { monthsAgo: 4, day: 10, kind: "EXPENSE", fromKey: "bourso-cc", cents: 19500, label: "电脑维修", tags: [] },
  { monthsAgo: 5, day: 21, kind: "INCOME", toKey: "bnp-cc", cents: 80000, label: "圣诞奖金", tags: ["工资"] },
  { monthsAgo: 5, day: 28, kind: "EXPENSE", fromKey: "bnp-cc", cents: 28500, label: "圣诞礼物", tags: ["娱乐"] },
  { monthsAgo: 6, day: 5, kind: "EXPENSE", fromKey: "bnp-cc", cents: 12000, label: "保险年缴", tags: ["住房"] },
  { monthsAgo: 7, day: 12, kind: "EXPENSE", fromKey: "bnp-cc", cents: 7800, label: "医疗 (mutuelle 不报)", tags: ["医疗"] },
  { monthsAgo: 8, day: 17, kind: "INCOME", toKey: "bnp-cc", cents: 45000, label: "退税", tags: ["工资"] },
  { monthsAgo: 9, day: 23, kind: "EXPENSE", fromKey: "bnp-cc", cents: 14500, label: "电费补差", tags: ["住房"] },
  { monthsAgo: 10, day: 6, kind: "EXPENSE", fromKey: "bourso-cc", cents: 9900, label: "书 / 课程", tags: [] },
  { monthsAgo: 11, day: 29, kind: "EXPENSE", fromKey: "bnp-cc", cents: 22000, label: "短途旅行", tags: ["娱乐"] },
];

/**
 * Detect whether the database currently contains demo data (any record
 * whose notes start with our marker). Cheap — checks cards table only.
 */
export async function hasDemoData(): Promise<boolean> {
  const cards = await db().cards.toArray();
  return cards.some((c) => c.notes?.startsWith(DEMO_NOTE_TAG));
}

/**
 * Wipe all `[demo]`-tagged records, leaving user-created data alone.
 */
export async function clearDemoData(): Promise<void> {
  const d = db();
  await d.transaction(
    "rw",
    [d.cards, d.accounts, d.workflows, d.transactions, d.tags],
    async () => {
      const demoCards = (await d.cards.toArray()).filter((c) =>
        c.notes?.startsWith(DEMO_NOTE_TAG),
      );
      const demoCardIds = new Set(demoCards.map((c) => c.id));
      const demoAccounts = (await d.accounts.toArray()).filter(
        (a) => demoCardIds.has(a.cardId) || a.notes?.startsWith(DEMO_NOTE_TAG),
      );
      const demoAccountIds = new Set(demoAccounts.map((a) => a.id));

      const allWorkflows = await d.workflows.toArray();
      const demoWorkflowIds = allWorkflows
        .filter((w) => w.notes?.startsWith(DEMO_NOTE_TAG))
        .map((w) => w.id);

      const allTxs = await d.transactions.toArray();
      const demoTxIds = allTxs
        .filter((t) => t.note?.startsWith(DEMO_NOTE_TAG))
        .map((t) => t.id);

      await Promise.all([
        d.cards.bulkDelete([...demoCardIds]),
        d.accounts.bulkDelete([...demoAccountIds]),
        d.workflows.bulkDelete(demoWorkflowIds),
        d.transactions.bulkDelete(demoTxIds),
      ]);
    },
  );
}

/**
 * Load the canonical demo dataset into the active scenario. Idempotent
 * in spirit — running it twice creates duplicates, so callers should
 * call `clearDemoData()` first if they want a fresh load.
 */
export async function loadDemoData(scenarioId: string): Promise<void> {
  const d = db();
  const now = new Date().toISOString();
  const today = now.slice(0, 10);

  // 1. Tags first
  const existingTags = await d.tags.toArray();
  const existingLabels = new Set(existingTags.map((t) => t.label));
  const tagIdByLabel = new Map<string, string>();
  for (const t of existingTags) tagIdByLabel.set(t.label, t.id);

  const newTags: Tag[] = [];
  for (const label of TAG_LABELS) {
    if (existingLabels.has(label)) continue;
    const tag: Tag = {
      id: newId("tag"),
      label,
      createdAt: now,
    };
    newTags.push(tag);
    tagIdByLabel.set(label, tag.id);
  }
  if (newTags.length > 0) {
    await d.tags.bulkAdd(toPlain(newTags));
  }

  // 2. Cards
  const cardIdByKey = new Map<string, string>();
  const cardRecords: Card[] = CARDS.map((c) => {
    const id = newId("card");
    cardIdByKey.set(c.key, id);
    return {
      id,
      name: c.name,
      bank: c.bank,
      monogram: c.monogram,
      accentColor: c.accentColor,
      order: c.order,
      notes: `${DEMO_NOTE_TAG} 示例数据`,
      createdAt: now,
      updatedAt: now,
    };
  });
  await d.cards.bulkAdd(toPlain(cardRecords));

  // 3. Accounts
  const accountIdByKey = new Map<string, string>();
  const accountRecords: Account[] = ACCOUNTS.map((a, i) => {
    const id = newId("acc");
    accountIdByKey.set(a.key, id);
    return {
      id,
      cardId: cardIdByKey.get(a.cardKey)!,
      name: a.name,
      type: a.type,
      annualRate: a.annualRate,
      ceilingCents: a.ceilingCents,
      taxOnInterest: a.taxOnInterest,
      taxRate: a.taxRate,
      balanceCents: a.balanceCents,
      balanceAsOf: now,
      order: i,
      notes: `${DEMO_NOTE_TAG} 示例数据`,
      createdAt: now,
      updatedAt: now,
    };
  });
  await d.accounts.bulkAdd(toPlain(accountRecords));

  // 4. Workflows — parents (non-TRIGGERED_BY) first to wire children
  const workflowIdByKey = new Map<string, string>();
  const ordered = [
    ...WORKFLOWS.filter((w) => w.schedule.type !== "TRIGGERED_BY"),
    ...WORKFLOWS.filter((w) => w.schedule.type === "TRIGGERED_BY"),
  ];
  const workflowRecords: Workflow[] = [];
  for (const [i, wf] of ordered.entries()) {
    const id = newId("wf");
    workflowIdByKey.set(wf.key, id);
    let schedule: Workflow["schedule"];
    if (wf.schedule.type === "MONTHLY") {
      schedule = { type: "MONTHLY", dayOfMonth: wf.schedule.dayOfMonth };
    } else {
      const parentId = workflowIdByKey.get(wf.schedule.parentKey);
      if (!parentId) continue;
      schedule = { type: "TRIGGERED_BY", workflowId: parentId };
    }
    workflowRecords.push({
      id,
      scenarioId,
      name: wf.name,
      enabled: true,
      kind: wf.kind,
      schedule,
      amount: wf.amount,
      fromAccountId: wf.fromKey ? accountIdByKey.get(wf.fromKey) : undefined,
      toAccountId: wf.toKey ? accountIdByKey.get(wf.toKey) : undefined,
      tagIds: (wf.tags ?? [])
        .map((l) => tagIdByLabel.get(l))
        .filter((id): id is string => !!id),
      startDate: today,
      notes: `${DEMO_NOTE_TAG} 示例数据`,
      order: i,
      createdAt: now,
      updatedAt: now,
    });
  }
  await d.workflows.bulkAdd(toPlain(workflowRecords));

  // 5. One-off transactions (12 months back)
  const txRecords: Transaction[] = TRANSACTIONS.map((t) => {
    const baseDate = subMonths(new Date(), t.monthsAgo);
    baseDate.setDate(t.day);
    return {
      id: newId("tx"),
      scenarioId,
      date: formatISO(baseDate, { representation: "date" }),
      kind: t.kind,
      fromAccountId: t.fromKey ? accountIdByKey.get(t.fromKey) : undefined,
      toAccountId: t.toKey ? accountIdByKey.get(t.toKey) : undefined,
      amountCents: t.cents,
      tagIds: t.tags
        .map((l) => tagIdByLabel.get(l))
        .filter((id): id is string => !!id),
      label: t.label,
      note: `${DEMO_NOTE_TAG}`,
      createdAt: now,
      updatedAt: now,
    };
  });
  await d.transactions.bulkAdd(toPlain(txRecords));
}
