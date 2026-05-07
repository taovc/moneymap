<template>
  <section class="mcs-card p-5">
    <div class="mb-4 flex items-center justify-between">
      <div>
        <div class="text-[14px] font-semibold tracking-tight">
          {{ $t("goals.title") }}
        </div>
        <div class="mt-1 text-[11px] text-mcs-text-3">
          {{ $t("goals.subtitle") }}
        </div>
      </div>
      <button
        type="button"
        class="mcs-pill mcs-pill-primary"
        @click="emit('new')"
      >
        <Plus :size="13" :stroke-width="2.5" /> {{ $t("goals.new") }}
      </button>
    </div>

    <div
      v-if="goals.goals.value.length === 0"
      class="rounded-mcs bg-white/[.02] px-6 py-8 text-center"
    >
      <div
        class="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-white/[.05]"
      >
        <Target :size="18" :stroke-width="1.75" class="text-mcs-text-3" />
      </div>
      <div class="text-[13px] text-mcs-text-2">{{ $t("goals.emptyTitle") }}</div>
      <div class="mt-1 text-[11px] text-mcs-text-3">
        {{ $t("goals.emptyExample") }}
      </div>
    </div>

    <div v-else class="flex flex-col gap-2">
      <button
        v-for="row in rows"
        :key="row.goal.id"
        type="button"
        class="grid grid-cols-[auto_1fr_auto] items-center gap-3 rounded-mcs border border-mcs-stroke bg-white/[.02] px-3 py-3 text-left transition hover:border-white/15 hover:bg-white/[.04]"
        @click="emit('edit', row.goal)"
      >
        <div
          class="flex h-9 w-9 items-center justify-center rounded-full bg-white/[.05] text-[16px]"
        >
          {{ row.goal.emoji ?? "🎯" }}
        </div>

        <div class="min-w-0">
          <div class="flex items-center gap-2">
            <div class="truncate text-[13px] font-medium text-mcs-text">
              {{ row.goal.name }}
            </div>
            <span
              class="rounded-full px-2 py-0.5 text-[10px] font-semibold tracking-wide"
              :style="badgeStyle(row.status)"
            >
              {{ statusLabel(row.status) }}
            </span>
          </div>
          <div class="mt-1 flex items-center gap-2 text-[11px] text-mcs-text-3">
            <span class="mcs-num">{{ formatMoney(row.goal.targetCents) }}</span>
            <span>·</span>
            <span>{{ row.goal.targetDate }}</span>
            <span v-if="row.monthsToGo > 0">
              · {{ $t("goals.monthsRemaining", { months: row.monthsToGo }) }}
            </span>
            <span v-else class="text-mcs-warning">{{ $t("goals.expired") }}</span>
          </div>
          <div
            class="mt-2 h-[3px] w-full overflow-hidden rounded-full bg-white/[.05]"
          >
            <div
              class="h-full rounded-full transition-[width]"
              :style="{
                width: `${Math.max(2, Math.min(100, row.percent))}%`,
                background: row.status === 'on-track'
                  ? 'var(--color-mcs-positive)'
                  : row.status === 'behind'
                  ? 'var(--color-mcs-warning)'
                  : 'var(--color-mcs-danger)',
              }"
            />
          </div>
          <div class="mt-1 text-[10.5px] text-mcs-text-3">
            <template v-if="row.projectedCents !== null">
              {{ $t("goals.projectedAt") }}
              <span class="mcs-num text-mcs-text-2">
                {{ formatMoney(row.projectedCents) }}
              </span>
              ·
              <template v-if="row.deltaCents > 0">
                {{ $t("goals.shortBy") }}
                <span class="mcs-num text-mcs-warning">
                  {{ formatMoney(row.deltaCents) }}
                </span>
                ·
                <span class="mcs-num text-mcs-text-2">
                  {{
                    $t("goals.needExtraMonthly", {
                      amount: formatMoney(row.extraMonthlyCents),
                    })
                  }}
                </span>
              </template>
              <template v-else>
                <span class="text-mcs-positive">
                  {{
                    $t("goals.exceedBy", {
                      amount: formatMoney(-row.deltaCents),
                    })
                  }}
                </span>
              </template>
            </template>
            <template v-else>
              {{ $t("goals.horizonTooShort") }}
            </template>
          </div>
        </div>

        <ChevronRight
          :size="14"
          :stroke-width="1.75"
          class="text-mcs-text-3"
        />
      </button>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ChevronRight, Plus, Target } from "lucide-vue-next";
import { differenceInMonths, parseISO } from "date-fns";
import type { Goal } from "~/types/types";
import { formatMoney } from "~/utils/money";

interface ProjectionSnapshot {
  month: string;
}

const props = defineProps<{
  snapshots: ProjectionSnapshot[];
  totalSeries: number[];
}>();

const emit = defineEmits<{
  new: [];
  edit: [goal: Goal];
}>();

const { t } = useI18n();
const goals = useGoals();

type GoalStatus = "on-track" | "behind" | "missed";

interface Row {
  goal: Goal;
  projectedCents: number | null;
  deltaCents: number;
  monthsToGo: number;
  extraMonthlyCents: number;
  percent: number;
  status: GoalStatus;
}

const rows = computed<Row[]>(() => {
  if (goals.goals.value.length === 0) return [];
  const today = new Date();
  const months = props.snapshots.map((s) => s.month);
  const snapshotIndex = (iso: string): number => {
    const tgt = iso.slice(0, 7);
    let idx = -1;
    for (let i = 0; i < months.length; i++) {
      if (months[i] <= tgt) idx = i;
      else break;
    }
    return idx;
  };

  return goals.goals.value.map<Row>((g) => {
    const monthsToGo = Math.max(
      0,
      differenceInMonths(parseISO(g.targetDate), today),
    );
    const idx = snapshotIndex(g.targetDate);
    const projectedCents = idx >= 0 ? props.totalSeries[idx] ?? null : null;
    const currentCents = props.totalSeries[0] ?? 0;
    const deltaCents =
      projectedCents !== null ? g.targetCents - projectedCents : 0;
    const extraMonthlyCents =
      monthsToGo > 0 && deltaCents > 0
        ? Math.round(deltaCents / monthsToGo)
        : 0;
    const percent =
      g.targetCents > 0
        ? Math.round((currentCents / g.targetCents) * 100)
        : 0;
    let status: GoalStatus = "on-track";
    if (projectedCents === null || projectedCents < g.targetCents * 0.95) {
      status = "behind";
    }
    if (projectedCents !== null && projectedCents < g.targetCents * 0.7) {
      status = "missed";
    }
    return {
      goal: g,
      projectedCents,
      deltaCents,
      monthsToGo,
      extraMonthlyCents,
      percent,
      status,
    };
  });
});

function statusLabel(s: GoalStatus): string {
  if (s === "on-track") return t("goals.statusOnTrack");
  if (s === "behind") return t("goals.statusBehind");
  return t("goals.statusMissed");
}

function badgeStyle(s: GoalStatus) {
  const tone =
    s === "on-track"
      ? "--color-mcs-positive"
      : s === "behind"
        ? "--color-mcs-warning"
        : "--color-mcs-danger";
  return {
    background: `color-mix(in srgb, var(${tone}), transparent 80%)`,
    color: `var(${tone})`,
  };
}
</script>
