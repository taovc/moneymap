<template>
  <section v-if="rows.length > 0" class="mcs-card p-4 md:p-5">
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <div class="mcs-label">{{ $t("projection.interestBreakdown.title") }}</div>
        <div class="mt-0.5 text-[11px] text-mcs-text-3">
          {{
            $t("projection.interestBreakdown.subtitle", {
              range: rangeLabel,
            })
          }}
        </div>
      </div>
      <div class="flex items-center gap-1 rounded-mcs-pill bg-white/[.04] p-0.5">
        <button
          v-for="opt in rangeOptions"
          :key="opt.value"
          type="button"
          class="rounded-mcs-pill px-2.5 py-1 text-[11px] font-medium transition"
          :class="
            range === opt.value
              ? 'bg-white/[.10] text-mcs-text'
              : 'text-mcs-text-3 hover:text-mcs-text-2'
          "
          @click="range = opt.value"
        >
          {{ opt.label }}
        </button>
      </div>
    </div>

    <div class="mt-4 space-y-2.5">
      <div
        v-for="row in rows"
        :key="row.account.id"
        class="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-3"
      >
        <div
          class="flex items-center justify-between gap-2 sm:w-40 sm:flex-shrink-0"
        >
          <span class="truncate text-[13px] font-medium text-mcs-text">
            {{ row.account.name }}
          </span>
          <span
            class="shrink-0 rounded-mcs-pill bg-white/[.04] px-1.5 py-0.5 text-[10px] font-semibold tracking-wide"
            :class="
              row.account.annualRate < 0
                ? 'text-mcs-warning'
                : 'text-mcs-text-2'
            "
          >
            {{ rateLabel(row.account) }}
          </span>
        </div>

        <div class="flex flex-1 items-center gap-3">
          <div
            class="relative h-1.5 flex-1 overflow-hidden rounded-full bg-white/[.04]"
          >
            <div
              class="absolute inset-y-0 left-0 rounded-full transition-[width]"
              :style="{
                width: `${barPct(row)}%`,
                backgroundColor:
                  row.totalCents >= 0
                    ? 'var(--color-mcs-positive)'
                    : 'var(--color-mcs-warning)',
              }"
            />
          </div>
          <div
            class="mcs-num w-28 text-right text-[13px] font-medium tabular-nums"
            :class="
              row.totalCents >= 0 ? 'text-mcs-text' : 'text-mcs-warning'
            "
          >
            {{ formatMoney(row.totalCents, { signed: true }) }}
          </div>
          <div
            class="w-10 shrink-0 text-right text-[11px] text-mcs-text-3 tabular-nums"
          >
            <template v-if="row.totalCents > 0">
              {{ Math.round((row.totalCents / positiveSum) * 100) }}%
            </template>
            <template v-else-if="row.totalCents < 0">
              {{ $t("projection.interestBreakdown.tagDebt") }}
            </template>
            <template v-else>—</template>
          </div>
        </div>
      </div>
    </div>

    <div
      class="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-mcs-stroke pt-3 text-[12px]"
    >
      <span class="text-mcs-text-3">
        {{ $t("projection.interestBreakdown.netLabel") }}
        <span class="ml-1.5 text-mcs-text-2">
          {{
            $t("projection.interestBreakdown.rangeMonths", {
              count: rangeMonths,
            })
          }}
        </span>
      </span>
      <div class="flex items-center gap-3">
        <span
          class="mcs-num font-semibold tabular-nums"
          :class="netSum >= 0 ? 'text-mcs-positive' : 'text-mcs-text'"
        >
          {{ formatMoney(netSum, { signed: true }) }}
        </span>
        <span
          v-if="weightedRate !== null"
          class="rounded-mcs-pill bg-white/[.04] px-2 py-0.5 text-[10.5px] font-medium text-mcs-text-2"
          :title="$t('projection.interestBreakdown.annualizedTooltip')"
        >
          {{
            $t("projection.interestBreakdown.annualizedLabel", {
              rate: weightedRate,
            })
          }}
        </span>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import type { MonthSnapshot } from "~/utils/projection-engine";
import type { Account } from "~/types/types";
import { formatMoney } from "~/utils/money";

interface Props {
  snapshots: MonthSnapshot[];
  accounts: Account[];
}
const props = defineProps<Props>();

const { t } = useI18n();

type Range = "full" | "first12" | "last12";
const range = ref<Range>("full");

const rangeOptions = computed<{ value: Range; label: string }[]>(() => [
  { value: "full", label: t("projection.interestBreakdown.rangeFull") },
  { value: "first12", label: t("projection.interestBreakdown.rangeFirst12") },
  { value: "last12", label: t("projection.interestBreakdown.rangeLast12") },
]);

interface Row {
  account: Account;
  totalCents: number;
}

const slicedSnapshots = computed<MonthSnapshot[]>(() => {
  if (range.value === "first12") return props.snapshots.slice(0, 12);
  if (range.value === "last12") return props.snapshots.slice(-12);
  return props.snapshots;
});

const rangeMonths = computed(() => slicedSnapshots.value.length);

const rangeLabel = computed(() => {
  if (range.value === "first12")
    return t("projection.interestBreakdown.rangeFirst12Sub");
  if (range.value === "last12")
    return t("projection.interestBreakdown.rangeLast12Sub");
  if (rangeMonths.value === 0) return "—";
  const years = Math.floor(rangeMonths.value / 12);
  const months = rangeMonths.value % 12;
  if (years === 0)
    return t("projection.interestBreakdown.monthOnly", { months });
  if (months === 0)
    return t("projection.interestBreakdown.yearOnly", { years });
  return t("projection.interestBreakdown.yearMonth", { years, months });
});

const windowStartBalances = computed(() => {
  if (range.value === "last12") {
    const idx = Math.max(0, props.snapshots.length - 13);
    return props.snapshots[idx]?.balances ?? {};
  }
  return props.snapshots[0]?.balances ?? {};
});

const rows = computed<Row[]>(() => {
  const sumByAccount: Record<string, number> = {};
  for (const snap of slicedSnapshots.value) {
    for (const ev of snap.events) {
      if (ev.source !== "INTEREST" || !ev.accountId) continue;
      const delta = ev.net[ev.accountId] ?? 0;
      sumByAccount[ev.accountId] =
        (sumByAccount[ev.accountId] ?? 0) + delta;
    }
  }

  const result: Row[] = [];
  for (const acc of props.accounts) {
    const total = sumByAccount[acc.id];
    if (!total) continue;
    result.push({ account: acc, totalCents: total });
  }
  result.sort((a, b) => {
    const aPos = a.totalCents > 0;
    const bPos = b.totalCents > 0;
    if (aPos && !bPos) return -1;
    if (!aPos && bPos) return 1;
    return Math.abs(b.totalCents) - Math.abs(a.totalCents);
  });
  return result;
});

const positiveSum = computed(() =>
  rows.value
    .filter((r) => r.totalCents > 0)
    .reduce((s, r) => s + r.totalCents, 0),
);

const netSum = computed(() =>
  rows.value.reduce((s, r) => s + r.totalCents, 0),
);

const weightedRate = computed<string | null>(() => {
  const startingBalances = windowStartBalances.value;
  const monthsInRange = Math.max(1, rangeMonths.value);
  const yearExponent = 12 / monthsInRange;
  let weightedNum = 0;
  let weightDen = 0;
  for (const row of rows.value) {
    const startBal = startingBalances[row.account.id] ?? 0;
    if (startBal <= 0) continue;
    const ratio = row.totalCents / startBal;
    if (1 + ratio <= 0) continue;
    const annualizedRate = Math.pow(1 + ratio, yearExponent) - 1;
    weightedNum += annualizedRate * startBal;
    weightDen += startBal;
  }
  if (weightDen === 0) return null;
  const r = weightedNum / weightDen;
  return `${(r * 100).toFixed(r * 100 < 1 ? 2 : 1)}%`;
});

function barPct(row: Row): number {
  if (positiveSum.value <= 0) return 0;
  if (row.totalCents <= 0) {
    return Math.min(100, (Math.abs(row.totalCents) / positiveSum.value) * 100);
  }
  return (row.totalCents / positiveSum.value) * 100;
}

function rateLabel(acc: Account): string {
  const grossPct = acc.annualRate * 100;
  const sign = grossPct >= 0 ? "" : "-";
  const absPct = Math.abs(grossPct);
  const fmt = (n: number) =>
    `${sign}${n.toFixed(n % 1 === 0 ? 0 : absPct < 1 ? 2 : 1)}%`;
  if (acc.taxOnInterest && acc.taxRate && grossPct > 0) {
    const net = grossPct * (1 - acc.taxRate);
    return `${fmt(net)} ${t("projection.interestBreakdown.tagNet")}`;
  }
  return fmt(grossPct);
}
</script>
