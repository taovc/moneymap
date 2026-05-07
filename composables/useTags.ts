/**
 * Tag list + CRUD. Tags are global (not per-scenario) so the same labels
 * work across real and simulated scenarios.
 *
 * The picker is "input-as-create": typing a new label in the field
 * creates a tag on commit and reuses it on subsequent inputs.
 */
import type { Tag, TagCategory } from "~/types/types";
import { db, newId, toPlain } from "~/utils/db";

interface NewTagInput {
  label: string;
  category?: TagCategory;
  accentColor?: string;
}

export function useTags() {
  const tags = useState<Tag[]>("tags:list", () => []);
  const loaded = useState<boolean>("tags:loaded", () => false);

  async function refresh() {
    const all = await db().tags.toArray();
    tags.value = all.sort((a, b) => a.label.localeCompare(b.label));
    loaded.value = true;
  }

  /**
   * Get-or-create a tag by label (case-insensitive). Returns the tag id.
   * Used by the picker when the user types a fresh label.
   */
  async function ensure(label: string, opts: NewTagInput = { label }): Promise<Tag> {
    const trimmed = label.trim();
    if (!trimmed) throw new Error("Tag label cannot be empty");
    const existing = tags.value.find(
      (t) => t.label.toLowerCase() === trimmed.toLowerCase(),
    );
    if (existing) return existing;
    const next: Tag = toPlain({
      id: newId("tag"),
      label: trimmed,
      category: opts.category,
      accentColor: opts.accentColor,
      createdAt: new Date().toISOString(),
    });
    await db().tags.add(next);
    await refresh();
    return next;
  }

  async function update(id: string, patch: Partial<NewTagInput>): Promise<void> {
    const existing = await db().tags.get(id);
    if (!existing) return;
    await db().tags.put({
      ...existing,
      label: patch.label?.trim() ?? existing.label,
      category: patch.category ?? existing.category,
      accentColor: patch.accentColor ?? existing.accentColor,
    });
    await refresh();
  }

  async function remove(id: string): Promise<void> {
    await db().tags.delete(id);
    await refresh();
  }

  function find(id: string): Tag | undefined {
    return tags.value.find((t) => t.id === id);
  }

  function findByLabel(label: string): Tag | undefined {
    const l = label.trim().toLowerCase();
    return tags.value.find((t) => t.label.toLowerCase() === l);
  }

  return { tags, loaded, refresh, ensure, update, remove, find, findByLabel };
}
