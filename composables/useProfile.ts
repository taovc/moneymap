/**
 * Singleton user profile (id="main") backed by IndexedDB.
 *
 * Profile is entirely optional — the AI export only includes whichever
 * fields the user has filled, so leaving everything blank still works.
 */
import type { UserProfile } from "~/types/types";
import { db, toPlain } from "~/utils/db";

const PROFILE_ID = "main";

export function useProfile() {
  const profile = useState<UserProfile | null>("profile:current", () => null);
  const loaded = useState<boolean>("profile:loaded", () => false);

  async function refresh() {
    const p = await db().profiles.get(PROFILE_ID);
    profile.value = p ?? null;
    loaded.value = true;
  }

  async function update(patch: Partial<UserProfile>): Promise<void> {
    const existing =
      (await db().profiles.get(PROFILE_ID)) ?? {
        id: PROFILE_ID,
        preferredCurrency: "EUR" as const,
        preferredLocale: "zh" as const,
        updatedAt: new Date().toISOString(),
      };
    const next: UserProfile = toPlain({
      ...existing,
      ...patch,
      id: PROFILE_ID,
      updatedAt: new Date().toISOString(),
    });
    await db().profiles.put(next);
    await refresh();
  }

  return { profile, loaded, refresh, update };
}
