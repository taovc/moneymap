/**
 * moneymap — Core domain types.
 *
 * All monetary values are stored in EUR cents (integer) to avoid float drift.
 * Helpers in `utils/money.ts` convert between cents <-> display.
 *
 * Dates are ISO strings (YYYY-MM-DD); `date-fns` handles parsing.
 */

// ─────────────────────────────────────────────
//   Account hierarchy
// ─────────────────────────────────────────────

export type AccountType =
  | "CURRENT" //  活期
  | "SAVINGS" //  普通储蓄
  | "LIVRET_A" //  Livret A (FR, 3%, ceiling 22 950)
  | "LDDS" //  Livret de Développement Durable (FR, 3%, ceiling 12 000)
  | "LEP" //  Livret d'Épargne Populaire (FR, 5%, ceiling 10 000)
  | "PEA" //  Plan d'Épargne en Actions (FR stocks)
  | "ASSURANCE_VIE" //  Assurance vie
  | "CTO" //  Compte-titres ordinaire
  | "CRYPTO" //  Crypto wallet
  | "DEBT" //  Loan / mortgage (negative)
  | "OTHER";

/** Bank card / institution — top level container. */
export interface Card {
  id: string;
  name: string; //  "BNP", "Boursorama", custom
  bank?: string; //  Bank brand if different from name
  /** Card face tone — CSS variable name e.g. "--color-mcs-tone-onyx" */
  accentColor: string;
  /** 2-3 letter abbreviation shown in the corner of the card and in lists. */
  monogram?: string;
  order: number;
  notes?: string;
  /**
   * Optional ownership: when set, this card is private to the given
   * scenario sandbox; when undefined the card is shared across every
   * scenario (the default — preserves the v1 behaviour).
   */
  scenarioId?: string;
  createdAt: string; // ISO datetime
  updatedAt: string;
}

/** Sub-account inside a card. */
export interface Account {
  id: string;
  cardId: string;
  name: string; //  "Compte courant", "Livret A"
  type: AccountType;
  /** Annual interest rate as decimal — 0.03 = 3%. Negative for debt. */
  annualRate: number;
  /** Optional regulatory ceiling in cents (Livret A: 2 295 000). */
  ceilingCents?: number;
  /**
   * Whether the (positive) interest accrued by this account is subject to
   * tax (PFU / PS / custom). Default false. Negative interest (debt) is
   * NEVER taxed regardless of this flag — you pay it, you don't earn it.
   */
  taxOnInterest?: boolean;
  /**
   * Effective tax rate on positive interest as decimal — 0.30 = 30% PFU,
   * 0.172 = 17.2% PS only (PEA ≥5 yrs), 0.247 ≈ Assurance vie ≥8 yrs.
   * Only applied when `taxOnInterest === true`.
   */
  taxRate?: number;
  /** Current balance in cents (manually maintained snapshot). */
  balanceCents: number;
  /** ISO datetime when balance was last reconciled by user. */
  balanceAsOf: string;
  notes?: string;
  order: number;
  archived?: boolean;
  /**
   * Optional ownership: when set, this account is private to the given
   * scenario sandbox; when undefined the account is shared across every
   * scenario. Always inherits from its parent card if the card is scoped.
   */
  scenarioId?: string;
  /**
   * 预留资金（mirror）— 当此字段非空时，该账户被视为另一账户的"心理预留池"：
   *  · 物理资金不独立，不重复计入总资产 / 投影
   *  · 利息计在 mirrored 主账户上（创建时表单强制 annualRate=0）
   *  · 仍然能作为 workflow 的 from / to，引擎不需要特殊处理
   * 用于：URSSAF / TVA / 年报税计提 / 任何"留着不动"的钱。
   */
  mirrorOfAccountId?: string;
  /**
   * 仅 mirror 账户：用户期望预留到的目标金额（cents）。
   * 配合 reserveDeadline 显示进度条；可选。
   */
  reserveTargetCents?: number;
  /**
   * 仅 mirror 账户：目标截止日期（ISO YYYY-MM-DD）。可选。
   */
  reserveDeadline?: string;
  createdAt: string;
  updatedAt: string;
}

// ─────────────────────────────────────────────
//   Tags & scenarios
// ─────────────────────────────────────────────

export type TagCategory =
  | "INCOME"
  | "HOUSING"
  | "FOOD"
  | "TRANSPORT"
  | "TAX"
  | "SOCIAL_CHARGES"
  | "INVESTING"
  | "SUBSCRIPTION"
  | "LEISURE"
  | "HEALTH"
  | "OTHER";

export interface Tag {
  id: string;
  label: string;
  category?: TagCategory;
  /** Accent token name from the palette */
  accentColor?: string;
  emoji?: string;
  createdAt: string;
}

/** A scenario is an isolated sandbox. The "real" scenario is the user's real ledger. */
export interface Scenario {
  id: string;
  name: string;
  isReal: boolean;
  /** Source scenario this was cloned from (for what-if comparisons). */
  baseScenarioId?: string;
  /**
   * How this scenario sees cards/accounts:
   *   - "shared" (default): all globally-shared cards/accounts are visible,
   *     plus any cards/accounts pinned to this scenario.
   *   - "isolated": only cards/accounts pinned to this scenario are visible
   *     — globally-shared ones are hidden. Use this for "完全独立沙盒".
   * Undefined behaves as "shared" so legacy data keeps working.
   */
  accountIsolation?: "shared" | "isolated";
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

// ─────────────────────────────────────────────
//   One-shot transactions
// ─────────────────────────────────────────────

export type TransactionKind = "INCOME" | "EXPENSE" | "TRANSFER";

export interface Transaction {
  id: string;
  scenarioId: string;
  date: string; // ISO date
  kind: TransactionKind;
  /** null = external counterparty (income source for INCOME, payee for EXPENSE) */
  fromAccountId?: string;
  toAccountId?: string;
  /** Amount in cents — always positive; direction inferred from kind/from/to. */
  amountCents: number;
  tagIds: string[];
  /** Free-text label shown in lists. */
  label?: string;
  note?: string;
  /** If generated by a workflow execution, link back. */
  generatedBy?: { workflowId: string; cycleKey: string };
  createdAt: string;
  updatedAt: string;
}

// ─────────────────────────────────────────────
//   Recurring workflows (the engine's heart)
// ─────────────────────────────────────────────

export type ScheduleType =
  | "MONTHLY"
  | "QUARTERLY"
  | "YEARLY"
  | "CUSTOM_DATES"
  | "TRIGGERED_BY";

export interface MonthlySchedule {
  type: "MONTHLY";
  /** 1-31; 31 means "last day of month". */
  dayOfMonth: number;
}

export interface QuarterlySchedule {
  type: "QUARTERLY";
  /** Month within the quarter (1, 2 or 3). */
  monthInQuarter: 1 | 2 | 3;
  dayOfMonth: number;
}

export interface YearlySchedule {
  type: "YEARLY";
  month: number; // 1-12
  dayOfMonth: number;
}

export interface CustomDatesSchedule {
  type: "CUSTOM_DATES";
  /** Specific ISO dates this fires on (sorted asc). */
  dates: string[];
}

/** Fires every time another workflow fires (e.g. "when salary lands"). */
export interface TriggeredBySchedule {
  type: "TRIGGERED_BY";
  workflowId: string;
}

export type Schedule =
  | MonthlySchedule
  | QuarterlySchedule
  | YearlySchedule
  | CustomDatesSchedule
  | TriggeredBySchedule;

export type AmountMode =
  | { type: "FIXED"; cents: number }
  | {
      type: "PERCENT";
      /** 0-1 (0.256 = 25.6%) */
      ratio: number;
      /** What the percentage applies to */
      basis: "TRIGGER_AMOUNT" | "SOURCE_BALANCE";
    };

export interface Workflow {
  id: string;
  scenarioId: string;
  name: string;
  enabled: boolean;
  kind: TransactionKind; //  reuses the same enum
  schedule: Schedule;
  amount: AmountMode;
  fromAccountId?: string; //  null = external
  toAccountId?: string; //  null = external
  tagIds: string[];
  /** Inclusive ISO date the rule starts firing. */
  startDate: string;
  /** Optional inclusive ISO date the rule stops. */
  endDate?: string;
  /**
   * Optional fallback account: once `toAccountId` reaches a "natural
   * endpoint" (DEBT cleared to ≥ 0, or savings hits its ceiling), the
   * projection engine redirects this flow to here instead. Lets long-term
   * simulations handle pivots like "after the loan is paid, redirect the
   * monthly payment into PEA" automatically.
   */
  redirectAfterCleared?: string;
  /**
   * Amount jitter as decimal — 0.10 = ±10%. Each fired event multiplies
   * its amount by a random factor in [1 − v, 1 + v]. Used to model
   * irregular paychecks, variable bills, etc. 0 (default) = deterministic.
   */
  volatility?: number;
  /**
   * Firing probability as decimal — 0.05 = fires 5% of scheduled times.
   * Used for "rare events": unemployment month, surprise bonus, medical
   * emergency. Default 1 (always fires when scheduled).
   */
  probability?: number;
  notes?: string;
  order: number;
  createdAt: string;
  updatedAt: string;
}

// ─────────────────────────────────────────────
//   Stock DCA (dollar-cost averaging)
// ─────────────────────────────────────────────

export interface DCAPlan {
  id: string;
  scenarioId: string;
  name: string; //  "ETF World monthly"
  enabled: boolean;
  /** Account the contribution leaves from. */
  fromAccountId: string;
  /** Brokerage account the position lives in (a CTO/PEA). */
  positionAccountId: string;
  /** Monthly contribution in cents. */
  monthlyCents: number;
  /** Expected annual return as decimal — 0.07 = 7%. */
  expectedAnnualReturn: number;
  /** Optional volatility for Monte-Carlo (future). */
  expectedVolatility?: number;
  startDate: string;
  endDate?: string;
  createdAt: string;
  updatedAt: string;
}

// ─────────────────────────────────────────────
//   User profile (optional, feeds AI export)
// ─────────────────────────────────────────────

export type FrenchStatus =
  | "PARTICULIER" //  Individual
  | "SALARIE" //  Employee
  | "AUTO_ENTREPRENEUR" //  Micro-enterprise
  | "FREELANCE_BNC" //  Independent (non-commercial profit)
  | "GERANT_SARL" //  Company manager
  | "TNS" //  Independent (non-employee)
  | "ETUDIANT" //  Student
  | "RETRAITE" //  Retired
  | "OTHER";

export type AutoEntrepreneurCategory =
  | "BIC_VENTE" //  Sales of goods
  | "BIC_SERVICES" //  Commercial services
  | "BNC"; //  Liberal profession

export type MaritalStatus =
  | "CELIBATAIRE"
  | "PACSE"
  | "MARIE"
  | "DIVORCE"
  | "VEUF";

export interface UserProfile {
  /** Singleton ID "main" — only one profile per device */
  id: string;
  /** Display name. Used to derive the avatar initial in the top bar. */
  displayName?: string;
  status?: FrenchStatus;
  birthYear?: number;
  marital?: MaritalStatus;
  childrenCount?: number;
  /** Only meaningful when status = AUTO_ENTREPRENEUR */
  autoEntrepreneurCategory?: AutoEntrepreneurCategory;
  /** Free-form note about user's situation, fed verbatim into AI export. */
  freeNote?: string;
  preferredCurrency: "EUR";
  preferredLocale: "zh" | "en" | "fr";
  updatedAt: string;
}

// ─────────────────────────────────────────────
//   Goals (target net worth at a horizon)
// ─────────────────────────────────────────────

/**
 * A target the user wants to hit by `targetDate`. The projection page
 * draws a reference line at `targetCents` and reverse-calcs how much
 * extra monthly saving is needed to land on it.
 */
export interface Goal {
  id: string;
  scenarioId: string;
  name: string;
  /** Target wealth (in cents) the user wants by `targetDate`. */
  targetCents: number;
  /** ISO date — when the target should be reached. */
  targetDate: string;
  /** Optional emoji shown in the UI. */
  emoji?: string;
  /** When false, hide on chart but keep in DB. */
  enabled: boolean;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

// ─────────────────────────────────────────────
//   App-level state
// ─────────────────────────────────────────────

/**
 * How "总资产" (total wealth) is computed across the app.
 *
 * - cashflow: only sums asset accounts (excludes DEBT). Default.
 *             Useful for "what cash do I really have right now?"
 * - total:    full net worth — sums everything including negative debt.
 *             Useful for "what's my overall financial position?"
 */
export type WealthMode = "cashflow" | "total";

export interface AppState {
  /** Currently selected scenario ID. */
  activeScenarioId: string;
  /** Whether dark mode is on (always true in v1). */
  darkMode: boolean;
  /** Schema version for migrations. */
  schemaVersion: number;
  /** Total-display mode. Defaults to "cashflow". */
  wealthMode?: WealthMode;
  /**
   * Inflation-adjusted wealth display. When true, projection charts add a
   * second "real purchasing power" line discounted by `inflationRate` per
   * year. Default false (nominal only).
   */
  showInflationAdjusted?: boolean;
  /**
   * Annual inflation rate as decimal (0.02 = 2%). Used only when
   * `showInflationAdjusted` is true. Default 0.02.
   */
  inflationRate?: number;
  updatedAt: string;
}

// ─────────────────────────────────────────────
//   Projection result types (computed, not persisted)
// ─────────────────────────────────────────────

export interface AccountSnapshot {
  accountId: string;
  /** Balance in cents at this point in time. */
  balanceCents: number;
}

export interface ProjectionPoint {
  date: string; //  ISO date
  totalCents: number;
  perAccount: AccountSnapshot[];
}

export interface ProjectionResult {
  scenarioId: string;
  startDate: string;
  endDate: string;
  points: ProjectionPoint[];
  /** Aggregate executed events (workflow firings, DCA contributions). */
  events: ProjectionEvent[];
}

export interface ProjectionEvent {
  date: string;
  type: "WORKFLOW" | "DCA" | "INTEREST" | "CEILING_HIT";
  workflowId?: string;
  accountId?: string;
  amountCents?: number;
  note?: string;
}
