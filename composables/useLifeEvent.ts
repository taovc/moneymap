/**
 * Apply a life-event seed (built in utils/life-events.ts) to the active
 * scenario. Creates one or more workflows in a single batch.
 *
 * Unlike useTemplate, this does NOT touch cards or accounts — it assumes
 * the user already has a working model and just wants to layer a life
 * change on top.
 */
import {
  findLifeEvent,
  type LifeEventBuildContext,
} from "~/utils/life-events";

export function useLifeEvent() {
  const workflows = useWorkflows();
  const scenario = useScenario();

  async function apply(
    eventId: string,
    params: Record<string, number | string>,
  ): Promise<{ created: number }> {
    const ev = findLifeEvent(eventId);
    if (!ev) throw new Error(`Life event not found: ${eventId}`);
    await scenario.boot();

    const ctx: LifeEventBuildContext = { params };
    const built = ev.build(ctx);

    let created = 0;
    for (const b of built) {
      await workflows.create(
        {
          name: b.name,
          enabled: true,
          kind: b.kind,
          schedule: b.schedule,
          amount: { type: "FIXED", cents: b.amountCents },
          fromAccountId: b.fromAccountId,
          toAccountId: b.toAccountId,
          tagIds: [],
          startDate: b.startDate,
          endDate: b.endDate,
          volatility: b.volatility,
          probability: b.probability,
          notes: b.notes,
        },
        { skipRefresh: true },
      );
      created++;
    }
    // Single refresh after the whole batch — avoids re-running the
    // projection engine after every workflow insert.
    await workflows.refresh();
    return { created };
  }

  return { apply };
}
