/**
 * Global wealth-display mode (cashflow / total). Persisted in app state.
 * Default = "cashflow" (excludes DEBT accounts from totals).
 */
import type { WealthMode } from "~/types/types";
import { getAppState, patchAppState } from "~/utils/db";

export function useWealthMode() {
  const mode = useState<WealthMode>("wealth:mode", () => "cashflow");
  const hydrated = useState<boolean>("wealth:hydrated", () => false);

  async function ensureLoaded() {
    if (hydrated.value) return;
    if (typeof window === "undefined") return;
    try {
      const state = await getAppState();
      if (state?.wealthMode) {
        mode.value = state.wealthMode;
      }
    } catch {
      // First-run / not seeded yet — use default.
    }
    hydrated.value = true;
  }

  async function setMode(m: WealthMode) {
    mode.value = m;
    try {
      await patchAppState({ wealthMode: m });
    } catch {
      // Ignore — state may not be seeded yet.
    }
  }

  function toggle() {
    setMode(mode.value === "cashflow" ? "total" : "cashflow");
  }

  return { mode, ensureLoaded, setMode, toggle };
}
