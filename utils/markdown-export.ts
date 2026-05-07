/**
 * AI-friendly markdown report builder.
 *
 * Sections are independently togglable; missing data is gracefully omitted
 * (e.g. an empty profile won't print an "## 我的身份" header at all).
 *
 * The intent is to feed this directly into ChatGPT / Claude / whatever
 * with a question like "我应该如何节税" — the model receives enough
 * structured context to give targeted advice.
 */
import type {
  Account,
  AutoEntrepreneurCategory,
  Card,
  FrenchStatus,
  MaritalStatus,
  Tag,
  Transaction,
  UserProfile,
  Workflow,
} from "~/types/types";
import { ACCOUNT_TYPE_META } from "~/utils/account-templates";
import { describeAmount, describeSchedule } from "~/utils/workflow-engine";
import type { ProjectionResult } from "~/utils/projection-engine";
import { totalByMode, type WealthMode } from "~/utils/wealth";
import { isAssetAccount } from "~/utils/wealth";

export type ExportSection =
  | "profile"
  | "accounts"
  | "workflows"
  | "transactions"
  | "projection"
  | "tagBreakdown"
  | "question";

export const ALL_SECTIONS: ExportSection[] = [
  "profile",
  "accounts",
  "workflows",
  "transactions",
  "projection",
  "tagBreakdown",
  "question",
];

export const SECTION_LABELS: Record<ExportSection, string> = {
  profile: "我的身份",
  accounts: "账户结构",
  workflows: "经常性资金流（workflow）",
  transactions: "一次性交易（手动记账）",
  projection: "未来 N 个月预测",
  tagBreakdown: "支出分类（按 tag）",
  question: "我想问 AI 的问题",
};

export interface ExportInput {
  profile: UserProfile | null;
  cards: Card[];
  accounts: Account[];
  workflows: Workflow[];
  transactions: Transaction[];
  tags: Tag[];
  projection: ProjectionResult;
  wealthMode: WealthMode;
  /** Free-text user question appended at the bottom. */
  question: string;
  /** Number of recent transactions to include. */
  transactionLimit?: number;
}

export interface ExportConfig {
  sections: Record<ExportSection, boolean>;
}

// ─────────────────────────────────────────────
//  Localised labels
// ─────────────────────────────────────────────

const STATUS_LABEL: Record<FrenchStatus, string> = {
  PARTICULIER: "Particulier (个人)",
  SALARIE: "Salarié (雇员)",
  AUTO_ENTREPRENEUR: "Auto-entrepreneur (微企业)",
  FREELANCE_BNC: "Freelance BNC",
  GERANT_SARL: "Gérant SARL (公司经理)",
  TNS: "TNS (独立工作者)",
  ETUDIANT: "Étudiant (学生)",
  RETRAITE: "Retraité (退休)",
  OTHER: "Autre",
};

const MARITAL_LABEL: Record<MaritalStatus, string> = {
  CELIBATAIRE: "Célibataire (单身)",
  PACSE: "Pacsé",
  MARIE: "Marié (已婚)",
  DIVORCE: "Divorcé (离婚)",
  VEUF: "Veuf (丧偶)",
};

const AE_CATEGORY_LABEL: Record<AutoEntrepreneurCategory, string> = {
  BIC_VENTE: "BIC · Vente de marchandises",
  BIC_SERVICES: "BIC · Prestations de services",
  BNC: "BNC · Profession libérale",
};

// ─────────────────────────────────────────────
//  Formatters
// ─────────────────────────────────────────────

function fmtEur(cents: number): string {
  return (cents / 100).toLocaleString("fr-FR", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function fmtPct(rate: number): string {
  const r = rate * 100;
  return `${r.toFixed(r % 1 === 0 ? 0 : 2)}%`;
}

function ratesAndCeiling(a: Account): string {
  let rate: string;
  if (a.annualRate === 0) {
    rate = "—";
  } else if (a.taxOnInterest && a.taxRate && a.taxRate > 0) {
    const net = a.annualRate * (1 - a.taxRate);
    rate = `毛 ${fmtPct(a.annualRate)} − 税 ${fmtPct(a.taxRate)} → 净 **${fmtPct(net)}**`;
  } else {
    rate = fmtPct(a.annualRate);
  }
  const ceiling = a.ceilingCents
    ? `${fmtEur(a.ceilingCents)}（上限）`
    : "—";
  return `${rate} · ${ceiling}`;
}

// ─────────────────────────────────────────────
//  Section builders
// ─────────────────────────────────────────────

function buildProfile(p: UserProfile | null): string {
  if (!p) {
    return `## ${SECTION_LABELS.profile}\n\n_暂无 — 在 /settings 里填法国身份 / 出生年 / 婚姻 / 子女数等，AI 建议会更针对你_\n`;
  }
  const lines: string[] = [];
  if (p.status) lines.push(`- 状态：${STATUS_LABEL[p.status]}`);
  if (p.status === "AUTO_ENTREPRENEUR" && p.autoEntrepreneurCategory) {
    lines.push(`- 营业类别：${AE_CATEGORY_LABEL[p.autoEntrepreneurCategory]}`);
  }
  if (p.birthYear) {
    const age = new Date().getFullYear() - p.birthYear;
    lines.push(`- 出生年：${p.birthYear}（约 ${age} 岁）`);
  }
  if (p.marital) lines.push(`- 婚姻：${MARITAL_LABEL[p.marital]}`);
  if (p.childrenCount !== undefined) {
    lines.push(`- 子女：${p.childrenCount} 名`);
  }
  if (p.freeNote?.trim()) {
    lines.push("- 备注：");
    for (const line of p.freeNote.trim().split(/\n+/)) {
      lines.push(`  > ${line}`);
    }
  }
  if (lines.length === 0) {
    return `## ${SECTION_LABELS.profile}\n\n_暂无 — 在 /settings 里填法国身份 / 出生年 / 婚姻 / 子女数等，AI 建议会更针对你_\n`;
  }
  return `## ${SECTION_LABELS.profile}\n\n${lines.join("\n")}\n`;
}

function buildAccounts(
  cards: Card[],
  accounts: Account[],
  mode: WealthMode,
): string {
  if (accounts.length === 0) {
    return `## ${SECTION_LABELS.accounts}\n\n_暂无账户 — 先去 /cards 添加银行卡和子账户_\n`;
  }

  const cardOrder = new Map(cards.map((c, i) => [c.id, i]));
  const accountsByCard = new Map<string, Account[]>();
  for (const a of accounts) {
    const list = accountsByCard.get(a.cardId) ?? [];
    list.push(a);
    accountsByCard.set(a.cardId, list);
  }

  const balances: Record<string, number> = {};
  for (const a of accounts) balances[a.id] = a.balanceCents;
  const total = totalByMode(balances, accounts, mode);
  const totalAll = totalByMode(balances, accounts, "total");
  const debtTotal = accounts
    .filter((a) => a.type === "DEBT")
    .reduce((s, a) => s + a.balanceCents, 0);

  const lines: string[] = [];
  lines.push(`### 概览`);
  lines.push("");
  lines.push(
    `- 现金流（不含贷款）：**${fmtEur(totalByMode(balances, accounts, "cashflow"))}**`,
  );
  lines.push(`- 净资产（含贷款）：**${fmtEur(totalAll)}**`);
  if (debtTotal !== 0) {
    lines.push(`- 贷款余额：${fmtEur(debtTotal)}（负值表示欠款）`);
  }
  lines.push("");

  // Per-card breakdown table
  lines.push(`### 账户列表`);
  lines.push("");
  lines.push(`| 卡 | 账户 | 类型 | 余额 | 利率 / 上限 |`);
  lines.push(`|---|---|---|---:|---|`);

  const sortedCards = [...cards].sort(
    (a, b) => (cardOrder.get(a.id) ?? 0) - (cardOrder.get(b.id) ?? 0),
  );

  for (const card of sortedCards) {
    const cardAccounts = accountsByCard.get(card.id) ?? [];
    if (cardAccounts.length === 0) continue;
    cardAccounts.sort((a, b) => a.order - b.order);
    for (const a of cardAccounts) {
      const meta = ACCOUNT_TYPE_META[a.type];
      lines.push(
        `| ${card.bank ?? card.name} | ${a.name} | ${meta.label} | ${fmtEur(a.balanceCents)} | ${ratesAndCeiling(a)} |`,
      );
    }
  }

  return `## ${SECTION_LABELS.accounts}\n\n${lines.join("\n")}\n`;
}

function buildWorkflows(
  workflows: Workflow[],
  accounts: Account[],
  tags: Tag[],
): string {
  const active = workflows.filter((w) => w.enabled);
  if (active.length === 0) {
    return `## ${SECTION_LABELS.workflows}\n\n_暂无启用中的资金流（${workflows.length} 条全部已禁用或为空）_\n`;
  }

  const accName = (id: string | undefined) =>
    id ? accounts.find((a) => a.id === id)?.name ?? "未知" : "外部";
  const tagName = (id: string) =>
    tags.find((t) => t.id === id)?.label ?? "";
  const wfName = (id: string) =>
    workflows.find((w) => w.id === id)?.name ?? "";

  const lines: string[] = [];
  for (const w of active) {
    const path = `${accName(w.fromAccountId)} → ${accName(w.toAccountId)}`;
    const tagPart = w.tagIds.length
      ? ` · 🏷 ${w.tagIds.map(tagName).filter(Boolean).join(", ")}`
      : "";
    lines.push(
      `- **${w.name}** (${kindLabel(w.kind)}) · ${describeSchedule(w.schedule, wfName)} · ${describeAmount(w.amount)} · ${path}${tagPart}`,
    );
  }
  return `## ${SECTION_LABELS.workflows}\n\n${lines.join("\n")}\n`;
}

function buildTransactions(
  transactions: Transaction[],
  accounts: Account[],
  tags: Tag[],
  limit: number,
): string {
  const recent = transactions.slice(0, limit);
  if (recent.length === 0) {
    return `## ${SECTION_LABELS.transactions}\n\n_暂无 — 你目前只有「经常性资金流」(workflow)，没有手动记录过一次性收入 / 支出 / 转账。要记一笔可以去 /flows 切到「一次性交易」标签_\n`;
  }
  const accName = (id: string | undefined) =>
    id ? accounts.find((a) => a.id === id)?.name ?? "未知" : "外部";
  const tagName = (id: string) =>
    tags.find((t) => t.id === id)?.label ?? "";

  const lines: string[] = [];
  lines.push(`| 日期 | 类型 | 说明 | 金额 | 账户路径 | 标签 |`);
  lines.push(`|---|---|---|---:|---|---|`);
  for (const tx of recent) {
    const sign =
      tx.kind === "INCOME" ? "+" : tx.kind === "EXPENSE" ? "−" : "";
    lines.push(
      `| ${tx.date} | ${kindLabel(tx.kind)} | ${tx.label ?? ""} | ${sign}${fmtEur(tx.amountCents)} | ${accName(tx.fromAccountId)} → ${accName(tx.toAccountId)} | ${tx.tagIds.map(tagName).filter(Boolean).join(", ")} |`,
    );
  }
  return `## ${SECTION_LABELS.transactions}\n\n${lines.join("\n")}\n`;
}

function buildProjection(
  projection: ProjectionResult,
  accounts: Account[],
  mode: WealthMode,
): string {
  if (projection.snapshots.length < 2) {
    return `## ${SECTION_LABELS.projection}\n\n_暂无 — 没有可投影的数据_\n`;
  }

  const start = projection.snapshots[0];
  const end = projection.snapshots[projection.snapshots.length - 1];
  const months = projection.snapshots.length - 1;

  const startTotal = totalByMode(start.balances, accounts, mode);
  const endTotal = totalByMode(end.balances, accounts, mode);
  const interestTotal = projection.snapshots.reduce(
    (s, snap) => s + snap.interestCents,
    0,
  );
  const inflowTotal = projection.snapshots.reduce(
    (s, snap) => s + snap.inflowCents,
    0,
  );
  const outflowTotal = projection.snapshots.reduce(
    (s, snap) => s + snap.outflowCents,
    0,
  );

  const lines: string[] = [];
  lines.push(`基于当前账户、利率、和已启用的资金流，未来 ${months} 个月：`);
  lines.push("");
  lines.push(
    `- **${mode === "cashflow" ? "现金流" : "总资产"}** 从 ${fmtEur(startTotal)} 变为 **${fmtEur(endTotal)}**（净 ${fmtEur(endTotal - startTotal)}）`,
  );
  lines.push(`- 期内总入账：${fmtEur(inflowTotal)}`);
  lines.push(`- 期内总支出：${fmtEur(outflowTotal)}`);
  if (interestTotal !== 0) {
    lines.push(`- 期内利息总和：${fmtEur(interestTotal)}（含储蓄收益与贷款利息）`);
  }

  // Debt progress
  const debtAccounts = accounts.filter((a) => a.type === "DEBT");
  if (debtAccounts.length > 0) {
    lines.push("");
    lines.push(`### 贷款进度`);
    for (const acc of debtAccounts) {
      const sBal = start.balances[acc.id] ?? 0;
      const eBal = end.balances[acc.id] ?? 0;
      lines.push(
        `- **${acc.name}**：${fmtEur(sBal)} → ${fmtEur(eBal)}${eBal >= 0 ? "（已还清）" : ""}`,
      );
    }
  }

  return `## ${SECTION_LABELS.projection}（${months} 个月）\n\n${lines.join("\n")}\n`;
}

function buildTagBreakdown(
  workflows: Workflow[],
  transactions: Transaction[],
  tags: Tag[],
): string {
  const stub = `## ${SECTION_LABELS.tagBreakdown}\n\n_暂无可统计 — 只统计带 tag 且为「每月固定金额」的支出 workflow（PERCENT / 季度 / 年度的不在内）_\n`;
  if (tags.length === 0) return stub;
  const monthlyByTag: Record<string, number> = {};

  // Estimate monthly outflow per tag from MONTHLY workflows + recent expense transactions
  for (const w of workflows) {
    if (!w.enabled) continue;
    if (w.kind !== "EXPENSE") continue;
    if (w.amount.type !== "FIXED") continue; //  skip percent for tag estimate
    if (w.schedule.type !== "MONTHLY") continue;
    for (const tagId of w.tagIds) {
      monthlyByTag[tagId] = (monthlyByTag[tagId] ?? 0) + w.amount.cents;
    }
  }

  const entries = Object.entries(monthlyByTag);
  if (entries.length === 0) return stub;

  entries.sort((a, b) => b[1] - a[1]);
  const tagName = (id: string) =>
    tags.find((t) => t.id === id)?.label ?? "(未命名 tag)";
  const total = entries.reduce((s, [, v]) => s + v, 0);

  const lines: string[] = [];
  lines.push(`基于已启用的「每月固定金额」支出 workflow：`);
  lines.push("");
  for (const [tagId, cents] of entries) {
    const pct = ((cents / total) * 100).toFixed(0);
    lines.push(`- 🏷 **${tagName(tagId)}**：${fmtEur(cents)}/月（${pct}%）`);
  }
  return `## ${SECTION_LABELS.tagBreakdown}\n\n${lines.join("\n")}\n`;
}

function buildQuestion(question: string): string {
  const trimmed = question.trim();
  if (!trimmed) {
    return `## ${SECTION_LABELS.question}\n\n_暂无 — 在左侧文本框写一句你想问的_\n`;
  }
  return `## ${SECTION_LABELS.question}\n\n${trimmed}\n`;
}

function kindLabel(k: "INCOME" | "EXPENSE" | "TRANSFER"): string {
  if (k === "INCOME") return "收入";
  if (k === "EXPENSE") return "支出";
  return "转账";
}

// ─────────────────────────────────────────────
//  Main
// ─────────────────────────────────────────────

export function buildMarkdown(
  input: ExportInput,
  config: ExportConfig,
): string {
  const sections = config.sections;
  const parts: string[] = [];

  parts.push("# 个人财务现状（moneymap 导出 · FR 语境）\n");
  parts.push(
    `*导出于 ${new Date().toLocaleString("fr-FR")} · 总资产显示模式：**${input.wealthMode === "cashflow" ? "现金流（不含贷款）" : "总资产（含贷款）"}***\n`,
  );

  if (sections.profile) parts.push(buildProfile(input.profile));
  if (sections.accounts)
    parts.push(buildAccounts(input.cards, input.accounts, input.wealthMode));
  if (sections.workflows)
    parts.push(buildWorkflows(input.workflows, input.accounts, input.tags));
  if (sections.transactions)
    parts.push(
      buildTransactions(
        input.transactions,
        input.accounts,
        input.tags,
        input.transactionLimit ?? 30,
      ),
    );
  if (sections.projection)
    parts.push(buildProjection(input.projection, input.accounts, input.wealthMode));
  if (sections.tagBreakdown)
    parts.push(buildTagBreakdown(input.workflows, input.transactions, input.tags));
  if (sections.question) parts.push(buildQuestion(input.question));

  return parts.join("\n");
}
