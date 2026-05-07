/**
 * Workflow list + CRUD, scoped to the active scenario.
 * The actual schedule expansion / trigger graph lives in
 * utils/workflow-engine.ts.
 */
import type { AmountMode, Schedule, TransactionKind, Workflow } from "~/types/types";
import { db, newId, toPlain } from "~/utils/db";

interface NewWorkflowInput {
  name: string;
  enabled: boolean;
  kind: TransactionKind;
  schedule: Schedule;
  amount: AmountMode;
  fromAccountId?: string;
  toAccountId?: string;
  tagIds: string[];
  startDate: string;
  endDate?: string;
  redirectAfterCleared?: string;
  volatility?: number;
  probability?: number;
  notes?: string;
}

export function useWorkflows() {
  const scenario = useScenario();
  const workflows = useState<Workflow[]>("workflows:list", () => []);
  const loaded = useState<boolean>("workflows:loaded", () => false);

  async function refresh() {
    // Make sure the active scenario has been resolved before querying.
    await scenario.boot();
    const sid = scenario.activeScenarioId.value;
    if (!sid) {
      workflows.value = [];
      return;
    }
    const all = await db().workflows.where("scenarioId").equals(sid).toArray();
    workflows.value = all.sort((a, b) => a.order - b.order);
    loaded.value = true;
  }

  /**
   * Create a workflow. Pass `skipRefresh: true` to batch multiple writes
   * (e.g. life-event seeds, template seeding) and call refresh() yourself
   * once at the end. Each refresh re-runs the projection engine, so a
   * naive loop of N creates triggers N full re-projections.
   */
  async function create(
    input: NewWorkflowInput,
    options?: { skipRefresh?: boolean },
  ): Promise<Workflow> {
    const sid = scenario.activeScenarioId.value;
    if (!sid) throw new Error("No active scenario");
    const ts = new Date().toISOString();
    const next: Workflow = toPlain({
      id: newId("wf"),
      scenarioId: sid,
      name: input.name.trim(),
      enabled: input.enabled,
      kind: input.kind,
      schedule: input.schedule,
      amount: input.amount,
      fromAccountId: input.fromAccountId,
      toAccountId: input.toAccountId,
      tagIds: input.tagIds,
      startDate: input.startDate,
      endDate: input.endDate,
      redirectAfterCleared: input.redirectAfterCleared,
      volatility: input.volatility,
      probability: input.probability,
      notes: input.notes?.trim() || undefined,
      order: workflows.value.length,
      createdAt: ts,
      updatedAt: ts,
    });
    await db().workflows.add(next);
    if (!options?.skipRefresh) await refresh();
    return next;
  }

  async function update(
    id: string,
    patch: Partial<NewWorkflowInput>,
  ): Promise<void> {
    const existing = await db().workflows.get(id);
    if (!existing) return;
    const updated: Workflow = toPlain({
      ...existing,
      ...patch,
      name: patch.name?.trim() ?? existing.name,
      tagIds: patch.tagIds ?? existing.tagIds,
      // Allow explicit clearing by passing an empty string
      redirectAfterCleared:
        "redirectAfterCleared" in patch
          ? patch.redirectAfterCleared || undefined
          : existing.redirectAfterCleared,
      volatility:
        "volatility" in patch ? patch.volatility : existing.volatility,
      probability:
        "probability" in patch ? patch.probability : existing.probability,
      notes:
        patch.notes !== undefined
          ? patch.notes.trim() || undefined
          : existing.notes,
      updatedAt: new Date().toISOString(),
    });
    await db().workflows.put(updated);
    await refresh();
  }

  async function setEnabled(id: string, enabled: boolean) {
    await update(id, { enabled });
  }

  async function remove(id: string): Promise<void> {
    await db().workflows.delete(id);
    await refresh();
  }

  function find(id: string): Workflow | undefined {
    return workflows.value.find((w) => w.id === id);
  }

  return { workflows, loaded, refresh, create, update, setEnabled, remove, find };
}
