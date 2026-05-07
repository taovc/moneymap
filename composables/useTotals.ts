/**
 * Aggregate totals over the active scenario.
 *
 * Reactive on the global wealth mode — switches between cashflow (excludes
 * DEBT) and total (full net worth) without consumers having to opt in.
 */
import { formatMoney } from "~/utils/money";
import { totalByMode } from "~/utils/wealth";

export function useTotals() {
  const accounts = useAccounts();
  const cards = useCards();
  const wealth = useWealthMode();

  const balanceMap = computed<Record<string, number>>(() => {
    const map: Record<string, number> = {};
    for (const a of accounts.accounts.value) map[a.id] = a.balanceCents;
    return map;
  });

  const totalCents = computed(() =>
    totalByMode(balanceMap.value, accounts.accounts.value, wealth.mode.value),
  );

  const accountCount = computed(() => accounts.accounts.value.length);
  const cardCount = computed(() => cards.cards.value.length);

  // Placeholder until transactions ship.
  const monthlyNetCents = computed(() => 0);
  const projection12mCents = computed(() => totalCents.value);

  const totalLabel = computed(() => formatMoney(totalCents.value));
  const monthlyNetLabel = computed(() =>
    formatMoney(monthlyNetCents.value, { signed: true }),
  );
  const projection12mLabel = computed(() => formatMoney(projection12mCents.value));

  async function refresh() {
    await Promise.all([cards.refresh(), accounts.refresh()]);
  }

  return {
    totalCents,
    accountCount,
    cardCount,
    monthlyNetCents,
    projection12mCents,
    totalLabel,
    monthlyNetLabel,
    projection12mLabel,
    refresh,
  };
}
