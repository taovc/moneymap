/**
 * Sub-account list + CRUD. Scoped to all cards (filter by cardId in views).
 */
import type { Account, AccountType } from "~/types/types";
import { db, newId, toPlain } from "~/utils/db";

interface NewAccountInput {
  cardId: string;
  name: string;
  type: AccountType;
  annualRate: number;
  ceilingCents?: number;
  taxOnInterest?: boolean;
  taxRate?: number;
  balanceCents: number;
  notes?: string;
  // ── 预留资金 (mirror) ──
  mirrorOfAccountId?: string;
  reserveTargetCents?: number;
  reserveDeadline?: string;
}

export function useAccounts() {
  const accounts = useState<Account[]>("accounts:list", () => []);
  const loaded = useState<boolean>("accounts:loaded", () => false);
  const scenario = useScenario();

  /**
   * Cards / accounts are GLOBAL across every scenario. Each scenario
   * differs only in its own workflows / transactions. This keeps the
   * "compare" feature intuitive: same starting balances, different
   * future workflows, see how the curve diverges. The earlier per-
   * scenario account isolation broke that promise — sandbox-pinned
   * accounts disappeared from other scenarios, so comparing those
   * scenarios saw "0 starting" and the math looked nonsensical.
   *
   * `Account.scenarioId` is kept on the schema for forward-compat but
   * no longer affects visibility.
   */
  async function refresh() {
    await scenario.boot();
    const all = await db().accounts.toArray();
    accounts.value = all
      .filter((a) => !a.archived)
      .sort((a, b) => a.order - b.order);
    loaded.value = true;
  }

  function byCard(cardId: string) {
    return computed(() => accounts.value.filter((a) => a.cardId === cardId));
  }

  async function create(input: NewAccountInput): Promise<Account> {
    const ts = new Date().toISOString();
    const sameCard = accounts.value.filter((a) => a.cardId === input.cardId);
    const next: Account = toPlain({
      id: newId("acc"),
      cardId: input.cardId,
      name: input.name.trim(),
      type: input.type,
      annualRate: input.annualRate,
      ceilingCents: input.ceilingCents,
      taxOnInterest: input.taxOnInterest ?? false,
      taxRate: input.taxRate,
      balanceCents: input.balanceCents,
      balanceAsOf: ts,
      notes: input.notes?.trim() || undefined,
      mirrorOfAccountId: input.mirrorOfAccountId,
      reserveTargetCents: input.reserveTargetCents,
      reserveDeadline: input.reserveDeadline,
      order: sameCard.length,
      createdAt: ts,
      updatedAt: ts,
    });
    await db().accounts.add(next);
    await refresh();
    return next;
  }

  /**
   * Update one account. Pass `skipRefresh: true` to batch multiple writes
   * (e.g. the bulk-reconcile flow) and call refresh() yourself once at
   * the end — every refresh re-runs every projection downstream, so a
   * naive loop of N updates triggers N full re-projections.
   */
  async function update(
    id: string,
    patch: Partial<NewAccountInput> & { archived?: boolean },
    options?: { skipRefresh?: boolean },
  ): Promise<void> {
    const existing = await db().accounts.get(id);
    if (!existing) return;
    const balanceChanged =
      patch.balanceCents !== undefined &&
      patch.balanceCents !== existing.balanceCents;
    await db().accounts.put(toPlain({
      ...existing,
      name: patch.name?.trim() ?? existing.name,
      type: patch.type ?? existing.type,
      annualRate: patch.annualRate ?? existing.annualRate,
      ceilingCents:
        patch.ceilingCents !== undefined ? patch.ceilingCents : existing.ceilingCents,
      taxOnInterest:
        patch.taxOnInterest !== undefined
          ? patch.taxOnInterest
          : existing.taxOnInterest,
      taxRate:
        patch.taxRate !== undefined ? patch.taxRate : existing.taxRate,
      balanceCents: patch.balanceCents ?? existing.balanceCents,
      balanceAsOf: balanceChanged
        ? new Date().toISOString()
        : existing.balanceAsOf,
      notes:
        patch.notes !== undefined ? patch.notes.trim() || undefined : existing.notes,
      mirrorOfAccountId:
        patch.mirrorOfAccountId !== undefined
          ? patch.mirrorOfAccountId
          : existing.mirrorOfAccountId,
      reserveTargetCents:
        patch.reserveTargetCents !== undefined
          ? patch.reserveTargetCents
          : existing.reserveTargetCents,
      reserveDeadline:
        patch.reserveDeadline !== undefined
          ? patch.reserveDeadline
          : existing.reserveDeadline,
      archived: patch.archived ?? existing.archived,
      updatedAt: new Date().toISOString(),
    }));
    if (!options?.skipRefresh) await refresh();
  }

  /**
   * Delete an account. If it's a parent of mirror accounts, those mirrors
   * are deleted alongside (per Q1 design decision: confirm-then-cascade).
   * The caller is responsible for the user confirmation dialog.
   */
  async function remove(id: string): Promise<void> {
    const all = await db().accounts.toArray();
    const dependents = all.filter((a) => a.mirrorOfAccountId === id);
    const ids = [id, ...dependents.map((a) => a.id)];
    await db().accounts.bulkDelete(ids);
    await refresh();
  }

  /** How many mirror accounts depend on the given parent account. */
  function mirrorChildrenCount(parentId: string): number {
    return accounts.value.filter((a) => a.mirrorOfAccountId === parentId)
      .length;
  }

  function find(id: string): Account | undefined {
    return accounts.value.find((a) => a.id === id);
  }

  const totalCents = computed(() =>
    accounts.value.reduce((sum, a) => sum + a.balanceCents, 0),
  );

  return {
    accounts,
    loaded,
    refresh,
    byCard,
    create,
    update,
    remove,
    mirrorChildrenCount,
    find,
    totalCents,
  };
}
