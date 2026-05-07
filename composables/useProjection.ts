/**
 * Reactive batch projection.
 *
 * - Single deterministic run (median spine) + percentile bands
 *   when any workflow has volatility / probability set.
 * - Otherwise just the deterministic projection (no bands).
 *
 * Recomputes whenever accounts / workflows / transactions / horizon change.
 */
import {
  hasStochasticElements,
  runProjection,
  runProjectionMonteCarlo,
  type MonteCarloResult,
  type ProjectionResult,
} from "~/utils/projection-engine";

export function useProjection() {
  const accounts = useAccounts();
  const workflows = useWorkflows();
  const transactions = useTransactions();

  const horizonMonths = useState<number>("projection:horizon", () => 12);

  const stochastic = computed(() =>
    hasStochasticElements(workflows.workflows.value),
  );

  /**
   * The deterministic "median" projection. Used everywhere that needs
   * a single line (event log, per-account series, summaries). When
   * stochastic flows exist this still draws the median path.
   */
  const result = computed<ProjectionResult>(() => {
    return runProjection({
      horizonMonths: horizonMonths.value,
      accounts: accounts.accounts.value,
      workflows: workflows.workflows.value,
      transactions: transactions.transactions.value,
      // Median path: deterministic via constant RNG
      rng: stochastic.value ? () => 0.5 : undefined,
    });
  });

  /**
   * Monte-Carlo bands. Only computed when at least one workflow has
   * volatility > 0 or probability < 1. Heavier — runs N projections.
   */
  const monteCarlo = computed<MonteCarloResult | null>(() => {
    if (!stochastic.value) return null;
    return runProjectionMonteCarlo({
      horizonMonths: horizonMonths.value,
      accounts: accounts.accounts.value,
      workflows: workflows.workflows.value,
      transactions: transactions.transactions.value,
      runs: 50,
    });
  });

  function setHorizon(m: number) {
    horizonMonths.value = m;
  }

  async function refresh() {
    await Promise.all([
      accounts.refresh(),
      workflows.refresh(),
      transactions.refresh(),
    ]);
  }

  return {
    result,
    horizonMonths,
    setHorizon,
    refresh,
    stochastic,
    monteCarlo,
  };
}
