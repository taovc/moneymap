/**
 * Inflation-adjusted wealth display.
 *
 * Toggle controls whether projection charts overlay a second "real
 * purchasing power" line. Rate is annualised (decimal, 0.02 = 2%).
 *
 * Real value at month i (months elapsed since today):
 *   real(i) = nominal(i) / (1 + rate) ^ (i / 12)
 *
 * Pure view-layer transform — engine stays in nominal cents.
 */
import { getAppState, patchAppState } from "~/utils/db";

export function useInflation() {
  const enabled = useState<boolean>("inflation:enabled", () => false);
  const rate = useState<number>("inflation:rate", () => 0.02);
  const hydrated = useState<boolean>("inflation:hydrated", () => false);

  async function ensureLoaded() {
    if (hydrated.value) return;
    if (typeof window === "undefined") return;
    try {
      const state = await getAppState();
      if (state) {
        if (typeof state.showInflationAdjusted === "boolean") {
          enabled.value = state.showInflationAdjusted;
        }
        if (typeof state.inflationRate === "number") {
          rate.value = state.inflationRate;
        }
      }
    } catch {
      // First-run / not seeded yet — keep defaults.
    }
    hydrated.value = true;
  }

  async function setEnabled(v: boolean) {
    enabled.value = v;
    try {
      await patchAppState({ showInflationAdjusted: v });
    } catch {
      // Ignore — state may not be seeded yet.
    }
  }

  async function setRate(r: number) {
    // Clamp to a sane range (-10% to +30%). Negative for deflation.
    const clamped = Math.max(-0.1, Math.min(0.3, r));
    rate.value = clamped;
    try {
      await patchAppState({ inflationRate: clamped });
    } catch {
      // Ignore.
    }
  }

  function toggle() {
    setEnabled(!enabled.value);
  }

  /**
   * Discount a nominal cents series into real purchasing power.
   * `monthsElapsed[i]` = number of months past today for snapshot i.
   * Index 0 should be today (monthsElapsed=0); the value is unchanged.
   */
  function adjustSeries(nominalCents: number[]): number[] {
    if (!enabled.value || rate.value === 0) return nominalCents;
    const r = rate.value;
    return nominalCents.map((v, i) => {
      const yearsElapsed = i / 12;
      return Math.round(v / Math.pow(1 + r, yearsElapsed));
    });
  }

  return {
    enabled,
    rate,
    ensureLoaded,
    setEnabled,
    setRate,
    toggle,
    adjustSeries,
  };
}
