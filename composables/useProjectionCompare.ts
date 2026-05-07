/**
 * Side-by-side projection of one or more *other* scenarios for what-if
 * comparison. Each pick adds a dashed line on the projection chart.
 *
 * Cards/accounts are global, so every scenario shares the SAME starting
 * balances and we only need to fetch each compare scenario's workflows +
 * transactions. Same starting capital, different future workflows → the
 * dashed line shows the impact.
 */
import type { Scenario, Transaction, Workflow } from "~/types/types";
import { db } from "~/utils/db";
import { runProjection, type ProjectionResult } from "~/utils/projection-engine";

interface LoadedCompareScenario {
  scenario: Scenario;
  workflows: Workflow[];
  transactions: Transaction[];
}

export function useProjectionCompare() {
  const projection = useProjection();
  const accounts = useAccounts();
  const scenarioStore = useScenario();

  const compareScenarioIds = useState<string[]>(
    "projection:compareScenarioIds",
    () => [],
  );

  /** Loaded workflows + transactions, keyed by scenario id. Cached: only
   * newly-added scenarios are fetched on each selection change. */
  const compareData = useState<Record<string, LoadedCompareScenario>>(
    "projection:compareDataMap",
    () => ({}),
  );

  // Lazily fetch newly-selected scenarios; drop deselected ones.
  watch(compareScenarioIds, async (ids) => {
    if (ids.length === 0) {
      compareData.value = {};
      return;
    }
    const next: Record<string, LoadedCompareScenario> = {};
    const missing: string[] = [];
    for (const id of ids) {
      if (compareData.value[id]) {
        next[id] = compareData.value[id];
      } else {
        missing.push(id);
      }
    }
    if (missing.length === 0) {
      compareData.value = next;
      return;
    }
    for (const id of missing) {
      const scenario = scenarioStore.scenarios.value.find((s) => s.id === id);
      if (!scenario) continue;
      const [wfs, txs] = await Promise.all([
        db().workflows.where("scenarioId").equals(id).toArray(),
        db().transactions.where("scenarioId").equals(id).toArray(),
      ]);
      next[id] = {
        scenario,
        workflows: wfs.sort((a, b) => a.order - b.order),
        transactions: txs,
      };
    }
    compareData.value = next;
  });

  /**
   * Deterministic projection for each selected compare scenario, sharing
   * the active scenario's account snapshot.
   */
  const compareResults = computed<Record<string, ProjectionResult>>(() => {
    const out: Record<string, ProjectionResult> = {};
    const ids = compareScenarioIds.value;
    if (ids.length === 0) return out;
    const acctList = accounts.accounts.value.filter((a) => !a.archived);
    for (const id of ids) {
      const data = compareData.value[id];
      if (!data) continue;
      out[id] = runProjection({
        horizonMonths: projection.horizonMonths.value,
        accounts: acctList,
        workflows: data.workflows,
        transactions: data.transactions,
        rng: () => 0.5,
      });
    }
    return out;
  });

  function setCompareIds(ids: string[]) {
    compareScenarioIds.value = ids;
  }

  /** Force a refresh of everything currently selected (e.g. after editing
   * a compare scenario's workflows from elsewhere). */
  async function reload() {
    compareData.value = {};
    const ids = [...compareScenarioIds.value];
    compareScenarioIds.value = [];
    await nextTick();
    compareScenarioIds.value = ids;
  }

  return {
    compareScenarioIds,
    compareData,
    compareResults,
    setCompareIds,
    reload,
  };
}
