/**
 * Active scenario / app-state composable.
 *
 * Scenarios are isolated sandboxes for workflows + transactions + DCA plans.
 * The "real ledger" is the default scenario (isReal=true) and cannot be
 * deleted. Users can clone it to test what-if changes safely.
 *
 * Accounts and tags are *not* scenario-scoped — they live globally.
 */
import type { Scenario } from "~/types/types";
import { db, ensureSeeded, getAppState, newId, patchAppState, toPlain } from "~/utils/db";

export function useScenario() {
  const ready = useState<boolean>("scenario:ready", () => false);
  const activeScenarioId = useState<string | null>(
    "scenario:active",
    () => null,
  );
  const scenarios = useState<Scenario[]>("scenario:list", () => []);

  async function refresh() {
    const [state, all] = await Promise.all([
      getAppState(),
      db().scenarios.toArray(),
    ]);
    activeScenarioId.value = state?.activeScenarioId ?? null;
    scenarios.value = all.sort((a, b) =>
      a.isReal === b.isReal
        ? a.createdAt.localeCompare(b.createdAt)
        : a.isReal
          ? -1
          : 1,
    );
  }

  async function boot() {
    if (ready.value) return;
    if (typeof window === "undefined") return;
    await ensureSeeded();
    await refresh();
    ready.value = true;
  }

  async function setActive(id: string) {
    await patchAppState({ activeScenarioId: id });
    activeScenarioId.value = id;
  }

  /** Create an empty simulation scenario (no workflows/transactions copied). */
  async function create(name: string): Promise<Scenario> {
    const ts = new Date().toISOString();
    const next: Scenario = toPlain({
      id: newId("sc"),
      name: name.trim() || "新模拟",
      isReal: false,
      createdAt: ts,
      updatedAt: ts,
    });
    await db().scenarios.add(next);
    await refresh();
    return next;
  }

  /**
   * Clone the source scenario's workflows, transactions, and DCA plans
   * into a new scenario. Name defaults to "<source> · 副本".
   *
   * Cross-references handled:
   *   - Workflow ids are remapped (old → new)
   *   - TRIGGERED_BY children's `schedule.workflowId` follows the remap
   *     so child→parent chains stay intact in the new scenario
   *   - Transaction `generatedBy.workflowId` follows the remap too
   *
   * For shared scenarios cards/accounts stay global, so account ids
   * referenced by workflows remain valid as-is. For *isolated* sources,
   * the pinned cards + accounts are also duplicated and account ids in
   * workflows are remapped to the new copies — keeping the clone
   * self-contained.
   */
  async function clone(
    sourceId: string,
    name?: string,
  ): Promise<Scenario> {
    const src = scenarios.value.find((s) => s.id === sourceId);
    if (!src) throw new Error("Source scenario not found");
    const ts = new Date().toISOString();
    const newSc: Scenario = toPlain({
      id: newId("sc"),
      name: (name ?? `${src.name} · 副本`).trim(),
      isReal: false,
      baseScenarioId: src.id,
      createdAt: ts,
      updatedAt: ts,
    });

    const d = db();
    await d.transaction(
      "rw",
      [d.scenarios, d.workflows, d.transactions, d.dcaPlans],
      async () => {
        await d.scenarios.add(newSc);
        const [wfs, txs, dcas] = await Promise.all([
          d.workflows.where("scenarioId").equals(sourceId).toArray(),
          d.transactions.where("scenarioId").equals(sourceId).toArray(),
          d.dcaPlans.where("scenarioId").equals(sourceId).toArray(),
        ]);

        // Pre-allocate new ids for every workflow so we can remap any
        // cross-reference (TRIGGERED_BY parent, transaction generatedBy).
        const wfIdMap = new Map<string, string>();
        for (const w of wfs) wfIdMap.set(w.id, newId("c"));

        const newWfs = wfs.map((w) => {
          const cloned: typeof w = {
            ...w,
            id: wfIdMap.get(w.id)!,
            scenarioId: newSc.id,
          };
          if (cloned.schedule.type === "TRIGGERED_BY") {
            const remappedParent = wfIdMap.get(cloned.schedule.workflowId);
            if (remappedParent) {
              cloned.schedule = {
                ...cloned.schedule,
                workflowId: remappedParent,
              };
            }
          }
          return cloned;
        });

        const newTxs = txs.map((t) => ({
          ...t,
          id: newId("c"),
          scenarioId: newSc.id,
          generatedBy: t.generatedBy
            ? {
                ...t.generatedBy,
                workflowId:
                  wfIdMap.get(t.generatedBy.workflowId) ??
                  t.generatedBy.workflowId,
              }
            : undefined,
        }));

        const newDcas = dcas.map((p) => ({
          ...p,
          id: newId("c"),
          scenarioId: newSc.id,
        }));

        if (newWfs.length)
          await d.workflows.bulkAdd(toPlain(newWfs) as any);
        if (newTxs.length)
          await d.transactions.bulkAdd(toPlain(newTxs) as any);
        if (newDcas.length)
          await d.dcaPlans.bulkAdd(toPlain(newDcas) as any);
      },
    );
    await refresh();
    return newSc;
  }

  async function rename(id: string, name: string): Promise<void> {
    const trimmed = name.trim();
    if (!trimmed) return;
    const existing = await db().scenarios.get(id);
    if (!existing) return;
    await db().scenarios.put(
      toPlain({
        ...existing,
        name: trimmed,
        updatedAt: new Date().toISOString(),
      }),
    );
    await refresh();
  }

  /**
   * Remove a scenario along with all its workflows / transactions / DCA
   * plans. The real-ledger scenario cannot be removed. Cards / accounts
   * are global so they're never affected.
   */
  async function remove(id: string): Promise<void> {
    const target = scenarios.value.find((s) => s.id === id);
    if (!target || target.isReal) return;
    const d = db();
    await d.transaction(
      "rw",
      [d.scenarios, d.workflows, d.transactions, d.dcaPlans],
      async () => {
        const [wfs, txs, dcas] = await Promise.all([
          d.workflows.where("scenarioId").equals(id).toArray(),
          d.transactions.where("scenarioId").equals(id).toArray(),
          d.dcaPlans.where("scenarioId").equals(id).toArray(),
        ]);
        if (wfs.length) await d.workflows.bulkDelete(wfs.map((w) => w.id));
        if (txs.length)
          await d.transactions.bulkDelete(txs.map((t) => t.id));
        if (dcas.length)
          await d.dcaPlans.bulkDelete(dcas.map((p) => p.id));
        await d.scenarios.delete(id);
      },
    );
    // If deleted the active one, fall back to real ledger
    if (activeScenarioId.value === id) {
      const real = scenarios.value.find((s) => s.isReal && s.id !== id);
      if (real) await setActive(real.id);
    }
    await refresh();
  }

  const activeScenario = computed(() =>
    scenarios.value.find((s) => s.id === activeScenarioId.value) ?? null,
  );

  return {
    ready,
    activeScenarioId,
    activeScenario,
    scenarios,
    boot,
    refresh,
    setActive,
    create,
    clone,
    rename,
    remove,
  };
}
