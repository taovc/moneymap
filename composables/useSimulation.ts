/**
 * Simulation state machine.
 *
 *   idle ── start() ──→ running ──┬── stepOne() ──→ paused
 *                                  │
 *                                  ├── pause()    ──→ paused
 *                                  │
 *                                  └── (auto)     ──→ paused (on warning)
 *
 *   paused ── resume()  ──→ running
 *   paused ── stepOne() ──→ paused (advances 1 month)
 *   paused ── stepBack() ──→ paused (rolls back 1 month from history)
 *
 *   any ── reset() ──→ idle
 *
 * State is in-memory only. Real account balances in IndexedDB are NEVER
 * mutated by the simulation.
 */
import { format } from "date-fns";
import {
  DEFAULT_OPTIONS,
  initialBalances,
  nextCursor,
  previousCursor,
  stepMonth,
  totalBalanceCents,
  type BalanceMap,
  type MonthSnapshot,
  type SimulationOptions,
  type SimulationStatus,
  type Warning,
} from "~/utils/projection-engine";

export type SimulationSpeed = "step" | "normal" | "fast";

const SPEED_INTERVALS: Record<SimulationSpeed, number> = {
  step: 0, // manual only
  normal: 320,
  fast: 80,
};

const todayMonth = () => format(new Date(), "yyyy-MM");

export function useSimulation() {
  // ── Persisted reactive state ──
  const status = useState<SimulationStatus>(
    "sim:status",
    () => "idle",
  );
  const speed = useState<SimulationSpeed>("sim:speed", () => "normal");
  const options = useState<SimulationOptions>("sim:options", () => ({
    ...DEFAULT_OPTIONS,
  }));

  /** Snapshots[0] = month 0 (initial). snapshots[N] = N-th month after start. */
  const snapshots = useState<MonthSnapshot[]>("sim:snapshots", () => []);
  /** ISO YYYY-MM that the **next** stepMonth() will compute. */
  const cursor = useState<string | null>("sim:cursor", () => null);
  /** ISO YYYY-MM at which the simulation is considered done. */
  const endMonth = useState<string | null>("sim:end", () => null);
  /** Warnings emitted on the most recent step (used by the UI banner). */
  const lastWarnings = useState<Warning[]>("sim:lastWarnings", () => []);

  // ── Source data (read live from composables on each step) ──
  const accounts = useAccounts();
  const workflows = useWorkflows();
  const transactions = useTransactions();

  // ── Internal: tick driver ──
  let tickHandle: ReturnType<typeof setTimeout> | null = null;
  function clearTick() {
    if (tickHandle !== null) {
      clearTimeout(tickHandle);
      tickHandle = null;
    }
  }

  // ── Computed views ──
  const currentSnapshot = computed<MonthSnapshot | null>(() => {
    return snapshots.value[snapshots.value.length - 1] ?? null;
  });

  const currentBalances = computed<BalanceMap>(() => {
    return currentSnapshot.value?.balances ?? {};
  });

  const totalCents = computed(() =>
    totalBalanceCents(currentBalances.value, accounts.accounts.value),
  );

  /** Index of the current month in [0, horizon]. Used for the timeline cursor. */
  const monthIndex = computed(() =>
    Math.max(0, snapshots.value.length - 1),
  );

  // ── Lifecycle ──

  /**
   * Initialise from current real data; snapshots[0] = today's balances.
   * Does NOT auto-start; call start() to begin.
   */
  function setup(opts?: Partial<SimulationOptions>) {
    clearTick();
    if (opts) options.value = { ...options.value, ...opts };

    const startMonth = todayMonth();
    const horizon = options.value.horizonMonths;
    const startSnap: MonthSnapshot = {
      month: startMonth,
      balances: initialBalances(accounts.accounts.value),
      events: [],
      warnings: [],
      inflowCents: 0,
      outflowCents: 0,
      interestCents: 0,
    };
    snapshots.value = [startSnap];
    cursor.value = nextCursor(startMonth);
    // End month = start + horizon; we step (horizon) times.
    let m = startMonth;
    for (let i = 0; i < horizon; i++) m = nextCursor(m);
    endMonth.value = m;
    lastWarnings.value = [];
    status.value = "paused";
  }

  function start() {
    if (status.value === "idle") setup();
    status.value = "running";
    scheduleNext();
  }

  function pause() {
    clearTick();
    if (status.value === "running") status.value = "paused";
  }

  function resume() {
    if (status.value !== "paused") return;
    if (isAtEnd()) {
      status.value = "done";
      return;
    }
    status.value = "running";
    scheduleNext();
  }

  /** Advance one month (works in any non-done state; auto-pauses after). */
  function stepOnce() {
    if (status.value === "done") return;
    if (status.value === "idle") setup();
    runOneStep();
    if (status.value === "running") {
      status.value = "paused";
      clearTick();
    }
  }

  /** Roll back one month if possible. */
  function stepBack() {
    if (snapshots.value.length <= 1) return;
    clearTick();
    const popped = snapshots.value.slice(0, -1);
    snapshots.value = popped;
    cursor.value = nextCursor(popped[popped.length - 1].month);
    lastWarnings.value = [];
    if (status.value === "done") status.value = "paused";
  }

  function reset() {
    clearTick();
    snapshots.value = [];
    cursor.value = null;
    endMonth.value = null;
    lastWarnings.value = [];
    status.value = "idle";
  }

  function setSpeed(s: SimulationSpeed) {
    speed.value = s;
    if (status.value === "running") {
      clearTick();
      scheduleNext();
    }
  }

  // ── Internal step ──

  function isAtEnd(): boolean {
    if (!cursor.value || !endMonth.value) return false;
    return cursor.value > endMonth.value;
  }

  function runOneStep(): void {
    if (!cursor.value) return;
    if (isAtEnd()) {
      status.value = "done";
      return;
    }
    const prev = snapshots.value[snapshots.value.length - 1];
    const result = stepMonth({
      month: cursor.value,
      balancesIn: prev.balances,
      accounts: accounts.accounts.value,
      workflows: workflows.workflows.value,
      transactions: transactions.transactions.value,
      options: options.value,
    });
    snapshots.value = [...snapshots.value, result.snapshot];
    cursor.value = nextCursor(cursor.value);
    lastWarnings.value = result.snapshot.warnings;
    if (result.shouldAutoPause) {
      clearTick();
      status.value = "paused";
    }
  }

  function scheduleNext(): void {
    if (status.value !== "running") return;
    if (isAtEnd()) {
      status.value = "done";
      return;
    }
    if (speed.value === "step") {
      // Manual mode — don't auto-tick.
      status.value = "paused";
      return;
    }
    tickHandle = setTimeout(() => {
      if (status.value !== "running") return;
      runOneStep();
      scheduleNext();
    }, SPEED_INTERVALS[speed.value]);
  }

  // Cleanup
  onScopeDispose(() => clearTick());

  return {
    // state
    status,
    speed,
    options,
    snapshots,
    cursor,
    endMonth,
    lastWarnings,
    // computed
    currentSnapshot,
    currentBalances,
    totalCents,
    monthIndex,
    // actions
    setup,
    start,
    pause,
    resume,
    stepOnce,
    stepBack,
    reset,
    setSpeed,
    // helpers
    canStepBack: computed(() => snapshots.value.length > 1),
    isAtEnd: computed(() => isAtEnd()),
  };
}
