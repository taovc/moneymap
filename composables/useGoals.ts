/**
 * Wealth-target list + CRUD, scoped to the active scenario.
 * UI lives in /projection (reference line + reverse-calc).
 */
import type { Goal } from "~/types/types";
import { db, newId, toPlain } from "~/utils/db";

interface NewGoalInput {
  name: string;
  targetCents: number;
  targetDate: string;
  emoji?: string;
  enabled?: boolean;
  notes?: string;
}

export function useGoals() {
  const scenario = useScenario();
  const goals = useState<Goal[]>("goals:list", () => []);
  const loaded = useState<boolean>("goals:loaded", () => false);

  async function refresh() {
    await scenario.boot();
    const sid = scenario.activeScenarioId.value;
    if (!sid) {
      goals.value = [];
      return;
    }
    const all = await db().goals.where("scenarioId").equals(sid).toArray();
    goals.value = all.sort((a, b) => a.targetDate.localeCompare(b.targetDate));
    loaded.value = true;
  }

  async function create(input: NewGoalInput): Promise<Goal> {
    const sid = scenario.activeScenarioId.value;
    if (!sid) throw new Error("No active scenario");
    const ts = new Date().toISOString();
    const next: Goal = toPlain({
      id: newId("goal"),
      scenarioId: sid,
      name: input.name.trim(),
      targetCents: input.targetCents,
      targetDate: input.targetDate,
      emoji: input.emoji,
      enabled: input.enabled ?? true,
      notes: input.notes?.trim() || undefined,
      createdAt: ts,
      updatedAt: ts,
    });
    await db().goals.add(next);
    await refresh();
    return next;
  }

  async function update(
    id: string,
    patch: Partial<NewGoalInput>,
  ): Promise<void> {
    const existing = await db().goals.get(id);
    if (!existing) return;
    await db().goals.put(
      toPlain({
        ...existing,
        name: patch.name?.trim() ?? existing.name,
        targetCents: patch.targetCents ?? existing.targetCents,
        targetDate: patch.targetDate ?? existing.targetDate,
        emoji: patch.emoji !== undefined ? patch.emoji : existing.emoji,
        enabled: patch.enabled ?? existing.enabled,
        notes:
          patch.notes !== undefined
            ? patch.notes.trim() || undefined
            : existing.notes,
        updatedAt: new Date().toISOString(),
      }),
    );
    await refresh();
  }

  async function remove(id: string): Promise<void> {
    await db().goals.delete(id);
    await refresh();
  }

  async function setEnabled(id: string, enabled: boolean): Promise<void> {
    await update(id, { enabled });
  }

  return {
    goals,
    loaded,
    refresh,
    create,
    update,
    remove,
    setEnabled,
  };
}
