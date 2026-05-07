/**
 * IndexedDB layer via Dexie.
 *
 * All tables are scoped to the local device — no remote sync. JSON
 * import/export gives users a way to back up or move between devices.
 */
import Dexie, { type Table } from "dexie";
import type {
  Account,
  AppState,
  Card,
  DCAPlan,
  Goal,
  Scenario,
  Tag,
  Transaction,
  UserProfile,
  Workflow,
} from "~/types/types";

const SCHEMA_VERSION = 3;
const APP_STATE_ID = "main";
const PROFILE_ID = "main";

class MCSDatabase extends Dexie {
  cards!: Table<Card, string>;
  accounts!: Table<Account, string>;
  scenarios!: Table<Scenario, string>;
  tags!: Table<Tag, string>;
  transactions!: Table<Transaction, string>;
  workflows!: Table<Workflow, string>;
  dcaPlans!: Table<DCAPlan, string>;
  profiles!: Table<UserProfile, string>;
  appState!: Table<AppState, string>;
  goals!: Table<Goal, string>;

  constructor() {
    super("mcs");
    // v1: original schema
    this.version(1).stores({
      cards: "id, order, createdAt",
      accounts: "id, cardId, type, order, archived",
      scenarios: "id, isReal, createdAt",
      tags: "id, label, category",
      transactions: "id, scenarioId, date, kind, fromAccountId, toAccountId",
      workflows: "id, scenarioId, enabled, kind, order",
      dcaPlans: "id, scenarioId, fromAccountId",
      profiles: "id",
      appState: "id",
    });
    // v2: add goals
    this.version(2).stores({
      cards: "id, order, createdAt",
      accounts: "id, cardId, type, order, archived",
      scenarios: "id, isReal, createdAt",
      tags: "id, label, category",
      transactions: "id, scenarioId, date, kind, fromAccountId, toAccountId",
      workflows: "id, scenarioId, enabled, kind, order",
      dcaPlans: "id, scenarioId, fromAccountId",
      profiles: "id",
      appState: "id",
      goals: "id, scenarioId, enabled, targetDate",
    });
    // v3: scenarioId on cards / accounts for isolated sandboxes
    this.version(3).stores({
      cards: "id, scenarioId, order, createdAt",
      accounts: "id, cardId, scenarioId, type, order, archived",
      scenarios: "id, isReal, createdAt",
      tags: "id, label, category",
      transactions: "id, scenarioId, date, kind, fromAccountId, toAccountId",
      workflows: "id, scenarioId, enabled, kind, order",
      dcaPlans: "id, scenarioId, fromAccountId",
      profiles: "id",
      appState: "id",
      goals: "id, scenarioId, enabled, targetDate",
    });
  }
}

let _db: MCSDatabase | null = null;

/** Get or initialise the database. Call only on the client side. */
export function db(): MCSDatabase {
  if (typeof window === "undefined") {
    throw new Error("db() called on the server — IndexedDB is browser-only");
  }
  if (!_db) {
    _db = new MCSDatabase();
  }
  return _db;
}

// ─────────────────────────────────────────────
//   First-run seed
// ─────────────────────────────────────────────

const nowIso = () => new Date().toISOString();
const todayIso = () => new Date().toISOString().slice(0, 10);

/** Generate a short-ish id (no need for full UUID for local-only data). */
export function newId(prefix = "id"): string {
  const rand = Math.random().toString(36).slice(2, 10);
  const ts = Date.now().toString(36);
  return `${prefix}_${ts}_${rand}`;
}

/**
 * Strip Vue reactive proxies (and any other non-cloneable wrappers) from a
 * value before it crosses into IndexedDB. Our data is plain-JSON, so a
 * single round-trip is enough — fast and side-effect-free.
 */
export function toPlain<T>(value: T): T {
  return JSON.parse(JSON.stringify(value));
}

export async function ensureSeeded(): Promise<void> {
  const d = db();
  const state = await d.appState.get(APP_STATE_ID);
  if (state) return;

  const realScenarioId = newId("sc");
  const ts = nowIso();

  await d.transaction(
    "rw",
    [d.scenarios, d.profiles, d.appState],
    async () => {
      await d.scenarios.add({
        id: realScenarioId,
        name: "真实账本",
        isReal: true,
        createdAt: ts,
        updatedAt: ts,
      });

      await d.profiles.add({
        id: PROFILE_ID,
        preferredCurrency: "EUR",
        preferredLocale: "zh",
        updatedAt: ts,
      });

      await d.appState.add({
        id: APP_STATE_ID,
        activeScenarioId: realScenarioId,
        darkMode: true,
        schemaVersion: SCHEMA_VERSION,
        wealthMode: "cashflow",
        showInflationAdjusted: false,
        inflationRate: 0.02,
        updatedAt: ts,
      });
    },
  );
}

// ─────────────────────────────────────────────
//   App state helpers
// ─────────────────────────────────────────────

export async function getAppState(): Promise<AppState | undefined> {
  return db().appState.get(APP_STATE_ID);
}

export async function patchAppState(patch: Partial<AppState>): Promise<void> {
  const d = db();
  const state = await d.appState.get(APP_STATE_ID);
  if (!state) throw new Error("App state missing — call ensureSeeded() first");
  await d.appState.put({ ...state, ...patch, updatedAt: nowIso() });
}

export async function getProfile(): Promise<UserProfile | undefined> {
  return db().profiles.get(PROFILE_ID);
}

// ─────────────────────────────────────────────
//   JSON import / export (full snapshot)
// ─────────────────────────────────────────────

export interface DatabaseSnapshot {
  schemaVersion: number;
  exportedAt: string;
  cards: Card[];
  accounts: Account[];
  scenarios: Scenario[];
  tags: Tag[];
  transactions: Transaction[];
  workflows: Workflow[];
  dcaPlans: DCAPlan[];
  profiles: UserProfile[];
  appState: AppState[];
  /** Added in schema v2 — optional in older snapshots. */
  goals?: Goal[];
}

export async function exportSnapshot(): Promise<DatabaseSnapshot> {
  const d = db();
  return {
    schemaVersion: SCHEMA_VERSION,
    exportedAt: nowIso(),
    cards: await d.cards.toArray(),
    accounts: await d.accounts.toArray(),
    scenarios: await d.scenarios.toArray(),
    tags: await d.tags.toArray(),
    transactions: await d.transactions.toArray(),
    workflows: await d.workflows.toArray(),
    dcaPlans: await d.dcaPlans.toArray(),
    profiles: await d.profiles.toArray(),
    appState: await d.appState.toArray(),
    goals: await d.goals.toArray(),
  };
}

export async function importSnapshot(snap: DatabaseSnapshot): Promise<void> {
  // We accept any snapshot whose schema is <= current; Dexie handles the
  // upgrade dance for native migration steps (v1 → v2 just adds an empty
  // goals table). Any *newer* file is rejected outright.
  if (snap.schemaVersion > SCHEMA_VERSION) {
    throw new Error(
      `Schema too new: file v${snap.schemaVersion}, app v${SCHEMA_VERSION}`,
    );
  }
  // Strip any Vue reactive proxies / non-cloneable wrappers before handing
  // the data to IndexedDB. The structured-clone algorithm rejects proxies.
  const plain = toPlain(snap);
  const d = db();
  await d.transaction(
    "rw",
    [
      d.cards,
      d.accounts,
      d.scenarios,
      d.tags,
      d.transactions,
      d.workflows,
      d.dcaPlans,
      d.profiles,
      d.appState,
      d.goals,
    ],
    async () => {
      await Promise.all([
        d.cards.clear(),
        d.accounts.clear(),
        d.scenarios.clear(),
        d.tags.clear(),
        d.transactions.clear(),
        d.workflows.clear(),
        d.dcaPlans.clear(),
        d.profiles.clear(),
        d.appState.clear(),
        d.goals.clear(),
      ]);
      await Promise.all([
        d.cards.bulkAdd(plain.cards),
        d.accounts.bulkAdd(plain.accounts),
        d.scenarios.bulkAdd(plain.scenarios),
        d.tags.bulkAdd(plain.tags),
        d.transactions.bulkAdd(plain.transactions),
        d.workflows.bulkAdd(plain.workflows),
        d.dcaPlans.bulkAdd(plain.dcaPlans),
        d.profiles.bulkAdd(plain.profiles),
        d.appState.bulkAdd(plain.appState),
        d.goals.bulkAdd(plain.goals ?? []),
      ]);
    },
  );
}

export async function wipeDatabase(): Promise<void> {
  await db().delete();
  _db = null;
}
