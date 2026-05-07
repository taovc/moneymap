/**
 * One-shot transaction list + CRUD, scoped to the active scenario.
 */
import type { Transaction, TransactionKind } from "~/types/types";
import { db, newId, toPlain } from "~/utils/db";

interface NewTransactionInput {
  date: string;
  kind: TransactionKind;
  fromAccountId?: string;
  toAccountId?: string;
  amountCents: number;
  tagIds: string[];
  label?: string;
  note?: string;
}

export function useTransactions() {
  const scenario = useScenario();
  const transactions = useState<Transaction[]>("transactions:list", () => []);
  const loaded = useState<boolean>("transactions:loaded", () => false);

  async function refresh() {
    await scenario.boot();
    const sid = scenario.activeScenarioId.value;
    if (!sid) {
      transactions.value = [];
      return;
    }
    const all = await db()
      .transactions.where("scenarioId")
      .equals(sid)
      .toArray();
    transactions.value = all.sort((a, b) => b.date.localeCompare(a.date));
    loaded.value = true;
  }

  async function create(input: NewTransactionInput): Promise<Transaction> {
    const sid = scenario.activeScenarioId.value;
    if (!sid) throw new Error("No active scenario");
    const ts = new Date().toISOString();
    const next: Transaction = toPlain({
      id: newId("tx"),
      scenarioId: sid,
      date: input.date,
      kind: input.kind,
      fromAccountId: input.fromAccountId,
      toAccountId: input.toAccountId,
      amountCents: input.amountCents,
      tagIds: input.tagIds,
      label: input.label?.trim() || undefined,
      note: input.note?.trim() || undefined,
      createdAt: ts,
      updatedAt: ts,
    });
    await db().transactions.add(next);
    await applyToBalances(next);
    await refresh();
    return next;
  }

  async function update(
    id: string,
    patch: Partial<NewTransactionInput>,
  ): Promise<void> {
    const existing = await db().transactions.get(id);
    if (!existing) return;
    // Reverse the old balance impact, apply new.
    await applyToBalances(existing, /* reverse */ true);
    const updated: Transaction = toPlain({
      ...existing,
      ...patch,
      label: patch.label !== undefined ? patch.label.trim() || undefined : existing.label,
      note: patch.note !== undefined ? patch.note.trim() || undefined : existing.note,
      tagIds: patch.tagIds ?? existing.tagIds,
      updatedAt: new Date().toISOString(),
    });
    await db().transactions.put(updated);
    await applyToBalances(updated);
    await refresh();
  }

  async function remove(id: string): Promise<void> {
    const existing = await db().transactions.get(id);
    if (!existing) return;
    await applyToBalances(existing, /* reverse */ true);
    await db().transactions.delete(id);
    await refresh();
  }

  function find(id: string): Transaction | undefined {
    return transactions.value.find((t) => t.id === id);
  }

  return { transactions, loaded, refresh, create, update, remove, find };
}

/**
 * Apply (or reverse) a transaction's effect on account balances.
 * Direction:
 *   INCOME      external → toAccountId        (add)
 *   EXPENSE     fromAccountId → external      (subtract)
 *   TRANSFER    fromAccountId → toAccountId   (subtract & add)
 */
async function applyToBalances(
  tx: Transaction,
  reverse = false,
): Promise<void> {
  const sign = reverse ? -1 : 1;
  const d = db();
  await d.transaction("rw", d.accounts, async () => {
    if (tx.fromAccountId) {
      const acc = await d.accounts.get(tx.fromAccountId);
      if (acc) {
        await d.accounts.put({
          ...acc,
          balanceCents: acc.balanceCents - sign * tx.amountCents,
          updatedAt: new Date().toISOString(),
        });
      }
    }
    if (tx.toAccountId) {
      const acc = await d.accounts.get(tx.toAccountId);
      if (acc) {
        await d.accounts.put({
          ...acc,
          balanceCents: acc.balanceCents + sign * tx.amountCents,
          updatedAt: new Date().toISOString(),
        });
      }
    }
  });
}
