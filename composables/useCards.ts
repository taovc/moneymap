/**
 * Card list + CRUD. Reactive — refresh() pulls latest from IndexedDB.
 */
import type { Card } from "~/types/types";
import { db, newId, toPlain } from "~/utils/db";

interface NewCardInput {
  name: string;
  bank?: string;
  accentColor: string;
  monogram?: string;
  notes?: string;
}

export function useCards() {
  const cards = useState<Card[]>("cards:list", () => []);
  const loaded = useState<boolean>("cards:loaded", () => false);

  /**
   * Cards are GLOBAL across every scenario. See the matching note on
   * useAccounts — comparing scenarios with different account sets gave
   * surprising "0 starting" results, so we treat the cards/accounts
   * world as shared and let scenarios differ only on workflows / txs.
   */
  async function refresh() {
    const all = await db().cards.toArray();
    cards.value = all.sort((a, b) => a.order - b.order);
    loaded.value = true;
  }

  async function create(input: NewCardInput): Promise<Card> {
    const ts = new Date().toISOString();
    const next: Card = toPlain({
      id: newId("card"),
      name: input.name.trim(),
      bank: input.bank?.trim() || undefined,
      accentColor: input.accentColor,
      monogram: input.monogram?.trim().toUpperCase() || undefined,
      notes: input.notes?.trim() || undefined,
      order: cards.value.length,
      createdAt: ts,
      updatedAt: ts,
    });
    await db().cards.add(next);
    await refresh();
    return next;
  }

  async function update(id: string, patch: Partial<NewCardInput>): Promise<void> {
    const existing = await db().cards.get(id);
    if (!existing) return;
    await db().cards.put(toPlain({
      ...existing,
      name: patch.name?.trim() ?? existing.name,
      bank: patch.bank !== undefined ? patch.bank.trim() || undefined : existing.bank,
      accentColor: patch.accentColor ?? existing.accentColor,
      monogram:
        patch.monogram !== undefined
          ? patch.monogram.trim().toUpperCase() || undefined
          : existing.monogram,
      notes: patch.notes !== undefined ? patch.notes.trim() || undefined : existing.notes,
      updatedAt: new Date().toISOString(),
    }));
    await refresh();
  }

  async function remove(id: string): Promise<void> {
    const d = db();
    // Cascade: also drop accounts under the card.
    await d.transaction("rw", [d.cards, d.accounts], async () => {
      await d.cards.delete(id);
      const accounts = await d.accounts.where("cardId").equals(id).toArray();
      await d.accounts.bulkDelete(accounts.map((a) => a.id));
    });
    await refresh();
  }

  function find(id: string): Card | undefined {
    return cards.value.find((c) => c.id === id);
  }

  return { cards, loaded, refresh, create, update, remove, find };
}
