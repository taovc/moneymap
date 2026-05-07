<template>
  <ClientOnly>
    <div v-if="totals.cardCount.value === 0" class="pt-2">
      <OnboardingWizard @done="onWizardDone" />
    </div>

    <div v-else class="space-y-5 pt-2">
      <PageGuideBanner
        page-key="projection"
        :icon="TrendingUp"
        :title="$t('projection.banner.title')"
        :body="$t('projection.banner.body')"
      />
      <CoachMarks />

      <!-- ── Header: horizon + key stats ── -->
      <section class="mcs-card overflow-hidden">
        <div class="flex flex-wrap items-end justify-between gap-4 px-4 pt-5 pb-3 md:px-6 md:pt-6 md:pb-4">
          <div>
            <div class="mcs-label">{{ $t("projection.header.endTotal") }}</div>
            <div
              class="mt-1 font-display text-[32px] font-semibold leading-none tracking-tight md:text-[44px]"
            >
              <span class="mcs-num">{{ formatMoney(endTotalCents) }}</span>
            </div>
            <div class="mt-2 flex items-center gap-3 text-[12.5px]">
              <span class="text-mcs-text-3">
                {{ $t("projection.header.start") }}
              </span>
              <span class="mcs-num text-mcs-text-2">{{
                formatMoney(initialTotalCents)
              }}</span>
              <span class="text-mcs-text-3">·</span>
              <span class="mcs-label">
                {{ $t("projection.header.horizonNet", { horizon: horizonLabel }) }}
              </span>
              <span
                class="mcs-num font-medium"
                :class="
                  netChange >= 0 ? 'text-mcs-positive' : 'text-mcs-text'
                "
              >
                {{ formatMoney(netChange, { signed: true }) }}
              </span>
            </div>
          </div>

          <HorizonSelector
            :model-value="horizonMonths"
            @update:model-value="setHorizon($event)"
          />
        </div>

        <!-- Empty state -->
        <div
          v-if="accounts.accounts.value.length === 0"
          class="px-6 pb-6 pt-2"
        >
          <div class="rounded-mcs bg-white/[.02] px-6 py-12 text-center">
            <div
              class="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-white/[.05]"
            >
              <Wallet :size="18" :stroke-width="1.75" class="text-mcs-text-3" />
            </div>
            <div class="text-[14px] text-mcs-text-2">
              {{ $t("projection.empty.title") }}
            </div>
            <div class="mt-1 text-[12px] text-mcs-text-3">
              {{ $t("projection.empty.subtitle") }}
            </div>
          </div>
        </div>

        <!-- Chart + legend -->
        <div v-else class="px-6 pb-6">
          <!-- Compare picker -->
          <div
            class="mb-3 flex flex-wrap items-center gap-2 text-[11.5px]"
          >
            <span class="text-mcs-text-3">
              {{ $t("projection.compare.label") }}
            </span>
            <div class="w-[260px]">
              <MultiSelect
                :model-value="compare.compareScenarioIds.value"
                :options="compareSelectOptions"
                option-label="label"
                option-value="value"
                fluid
                display="chip"
                :placeholder="$t('projection.compare.placeholder')"
                :max-selected-labels="3"
                :selected-items-label="$t('projection.compare.selected', { count: '{0}' })"
                class="w-full"
                @update:model-value="onChangeCompare($event)"
              >
                <template #option="{ option }">
                  <div class="flex w-full items-center gap-2 py-0.5">
                    <span class="flex-1 truncate text-[12.5px]">
                      {{ (option as { label: string }).label }}
                    </span>
                    <span
                      v-if="(option as { isReal?: boolean }).isReal"
                      class="rounded-full bg-white/[.06] px-1.5 py-0.5 text-[9.5px] font-semibold tracking-wide text-mcs-text-2"
                    >
                      {{ $t("projection.compare.real") }}
                    </span>
                  </div>
                </template>
              </MultiSelect>
            </div>
          </div>

          <!-- Per-scenario stats legend -->
          <div
            v-if="compareDeltas.length > 0"
            class="mb-3 grid grid-cols-1 gap-1.5 rounded-mcs border border-mcs-stroke bg-white/[.02] p-2.5 text-[11.5px] sm:grid-cols-2"
          >
            <div
              v-for="d in compareDeltas"
              :key="d.id"
              class="flex flex-col gap-0.5 px-1.5 py-1"
            >
              <div class="flex items-center gap-1.5">
                <span
                  class="inline-block h-[3px] w-5 shrink-0 rounded-full"
                  :style="{ background: d.color }"
                />
                <span class="truncate font-medium text-mcs-text">
                  {{ d.label }}
                </span>
              </div>
              <div class="flex flex-wrap items-baseline gap-x-3 pl-7 text-[10.5px]">
                <span>
                  <span class="text-mcs-text-3">
                    {{ $t("projection.compare.endTotal") }}
                  </span>
                  <span class="ml-1 mcs-num text-mcs-text">
                    {{ formatMoney(d.endTotal) }}
                  </span>
                </span>
                <span>
                  <span class="text-mcs-text-3">
                    {{ $t("projection.compare.netChange") }}
                  </span>
                  <span
                    class="ml-1 mcs-num"
                    :class="
                      d.netChange >= 0
                        ? 'text-mcs-positive'
                        : 'text-mcs-text-2'
                    "
                  >
                    {{ formatMoney(d.netChange, { signed: true }) }}
                  </span>
                </span>
                <span>
                  <span class="text-mcs-text-3">
                    {{ $t("projection.compare.vsMain") }}
                  </span>
                  <span
                    class="ml-1 mcs-num"
                    :class="
                      d.vsMainEnd >= 0
                        ? 'text-mcs-positive'
                        : 'text-mcs-warning'
                    "
                  >
                    {{ formatMoney(d.vsMainEnd, { signed: true }) }}
                  </span>
                </span>
              </div>
            </div>
          </div>

          <LineChart
            :total-series="modeTotalSeries"
            :months="months"
            :sub-series="visibleSubSeries"
            :band-p10="projection.monteCarlo.value?.totalP10"
            :band-p90="projection.monteCarlo.value?.totalP90"
            :goal-lines="goalLines"
            :compare-series="compareSeries"
            :real-series="inflation.enabled.value ? realTotalSeries : undefined"
            :height="chartHeight"
          />
          <div
            v-if="inflation.enabled.value"
            class="mt-2 flex items-center gap-2 text-[10.5px] text-mcs-text-3"
          >
            <span
              class="h-[2px] w-5 rounded-full"
              style="background: repeating-linear-gradient(to right, rgba(255,255,255,0.55) 0 3px, transparent 3px 6px);"
            />
            {{
              $t("projection.chart.inflationOverlay", {
                rate: (inflation.rate.value * 100).toFixed(1),
              })
            }}
          </div>
          <div
            v-if="projection.monteCarlo.value"
            class="mt-2 flex items-center gap-2 text-[10.5px] text-mcs-text-3"
          >
            <span class="h-2 w-3 rounded-sm bg-mcs-tone-sky/30" />
            {{
              $t("projection.chart.monteCarloOverlay", {
                runs: projection.monteCarlo.value.runs,
              })
            }}
          </div>

          <div class="mt-4 flex flex-wrap items-center gap-2">
            <button
              type="button"
              class="flex items-center gap-2 rounded-mcs-pill bg-white/[.06] px-3 py-1.5 text-[11.5px] font-medium text-mcs-text transition hover:bg-white/[.10]"
              :class="{ 'opacity-50': !showAccounts }"
              @click="showAccounts = !showAccounts"
            >
              <span class="h-[3px] w-5 rounded-full bg-white" />
              {{ $t("projection.chart.legendTotal") }}
            </button>
            <button
              v-for="acc in accounts.accounts.value"
              :key="acc.id"
              type="button"
              class="flex items-center gap-2 rounded-mcs-pill px-3 py-1.5 text-[11.5px] font-medium transition"
              :class="
                hiddenAccounts[acc.id]
                  ? 'bg-white/[.02] text-mcs-text-3 hover:text-mcs-text-2'
                  : 'bg-white/[.06] text-mcs-text hover:bg-white/[.10]'
              "
              @click="hiddenAccounts[acc.id] = !hiddenAccounts[acc.id]"
            >
              <span
                class="h-[3px] w-5 rounded-full"
                :style="{ background: `var(${meta(acc.type).tone})` }"
              />
              {{ acc.name }}
              <span class="text-mcs-text-3 mcs-num">
                {{ formatMoney(endBalances[acc.id] ?? 0) }}
              </span>
            </button>
          </div>
        </div>
      </section>

      <!-- ── Summary stats grid ── -->
      <section
        v-if="accounts.accounts.value.length > 0"
        class="grid grid-cols-2 gap-3 lg:grid-cols-4"
      >
        <div class="mcs-card p-4 md:p-5">
          <div class="mcs-label">{{ $t("projection.stats.totalInterest") }}</div>
          <div
            class="mt-2 mcs-num text-[20px] font-semibold tracking-tight"
            :class="
              totalInterestCents >= 0
                ? 'text-mcs-positive'
                : 'text-mcs-text'
            "
          >
            {{ formatMoney(totalInterestCents, { signed: true }) }}
          </div>
          <div class="mt-1 text-[11px] text-mcs-text-3">
            {{ $t("projection.stats.totalInterestSub") }}
          </div>
        </div>
        <div class="mcs-card p-4 md:p-5">
          <div class="mcs-label">{{ $t("projection.stats.netFlow") }}</div>
          <div
            class="mt-2 mcs-num text-[20px] font-semibold tracking-tight"
            :class="
              netFlowCents >= 0 ? 'text-mcs-positive' : 'text-mcs-text'
            "
          >
            {{ formatMoney(netFlowCents, { signed: true }) }}
          </div>
          <div class="mt-1 text-[11px] text-mcs-text-3">
            {{ $t("projection.stats.netFlowSub") }}
          </div>
        </div>
        <div class="mcs-card p-4 md:p-5">
          <div class="mcs-label">{{ $t("projection.stats.totalInflow") }}</div>
          <div class="mt-2 mcs-num text-[20px] font-semibold text-mcs-positive">
            {{ formatMoney(totalInflow, { signed: true }) }}
          </div>
          <div class="mt-1 text-[11px] text-mcs-text-3">
            {{ $t("projection.stats.totalInflowSub") }}
          </div>
        </div>
        <div class="mcs-card p-4 md:p-5">
          <div class="mcs-label">{{ $t("projection.stats.totalOutflow") }}</div>
          <div class="mt-2 mcs-num text-[20px] font-semibold text-mcs-text">
            {{ formatMoney(totalOutflow) }}
          </div>
          <div class="mt-1 text-[11px] text-mcs-text-3">
            {{ $t("projection.stats.totalOutflowSub") }}
          </div>
        </div>
      </section>

      <!-- ── Per-account interest breakdown ── -->
      <InterestBreakdown
        v-if="accounts.accounts.value.length > 0"
        :snapshots="result.snapshots"
        :accounts="accounts.accounts.value"
      />

      <!-- ── Goals ── -->
      <GoalList
        v-if="accounts.accounts.value.length > 0"
        :snapshots="result.snapshots"
        :total-series="modeTotalSeries"
        @new="openNewGoal"
        @edit="openEditGoal"
      />

      <GoalEditDrawer
        v-model:visible="goalDrawerVisible"
        :goal="goalDrawerTarget"
        @saved="onGoalSaved"
        @deleted="onGoalSaved"
      />

      <!-- ── Debt progress (if any debt accounts) ── -->
      <section
        v-if="debtAccounts.length > 0"
        class="mcs-card p-6"
      >
        <div class="mb-4 text-[14px] font-semibold tracking-tight">
          {{ $t("projection.debt.title") }}
        </div>
        <div class="space-y-4">
          <div
            v-for="acc in debtAccounts"
            :key="acc.id"
          >
            <div class="flex items-baseline justify-between text-[12.5px]">
              <span class="font-medium text-mcs-text">{{ acc.name }}</span>
              <span class="text-mcs-text-3">
                <span class="mcs-num">{{ formatMoney(initialBalances[acc.id] ?? 0) }}</span>
                →
                <span
                  class="mcs-num"
                  :class="
                    (endBalances[acc.id] ?? 0) >= 0
                      ? 'text-mcs-positive'
                      : 'text-mcs-text'
                  "
                >
                  {{ formatMoney(endBalances[acc.id] ?? 0) }}
                </span>
              </span>
            </div>
            <div class="mt-2 h-1.5 overflow-hidden rounded-full bg-white/[.05]">
              <div
                class="h-full rounded-full transition-[width]"
                :style="{
                  width: `${debtProgress(acc.id)}%`,
                  background:
                    'linear-gradient(90deg, var(--color-mcs-tone-coral), var(--color-mcs-positive))',
                }"
              />
            </div>
            <div class="mt-1 text-[10.5px] text-mcs-text-3">
              {{ $t("projection.debt.repaid") }}
              <span class="mcs-num">{{ debtProgress(acc.id) }}%</span>
              · {{ $t("projection.debt.remaining") }}
              <span class="mcs-num">
                {{ formatMoney(Math.abs(endBalances[acc.id] ?? 0)) }}
              </span>
            </div>
          </div>
        </div>
      </section>
    </div>
  </ClientOnly>
</template>

<script setup lang="ts">
import { TrendingUp, Wallet } from "lucide-vue-next";
import { useWindowSize } from "@vueuse/core";
import MultiSelect from "@/volt/MultiSelect.vue";
import LineChart from "~/modules/projection/components/LineChart.vue";
import HorizonSelector from "~/modules/ui/components/HorizonSelector.vue";
import OnboardingWizard from "~/modules/onboarding/components/OnboardingWizard.vue";
import GoalList from "~/modules/projection/components/GoalList.vue";
import GoalEditDrawer from "~/modules/projection/components/GoalEditDrawer.vue";
import InterestBreakdown from "~/modules/projection/components/InterestBreakdown.vue";
import PageGuideBanner from "~/modules/ui/components/PageGuideBanner.vue";
import CoachMarks from "~/modules/onboarding/components/CoachMarks.vue";
import type { Account, Goal } from "~/types/types";
import { ACCOUNT_TYPE_META } from "~/utils/account-templates";
import { formatMoney } from "~/utils/money";
import { totalSeriesByMode, totalByMode } from "~/utils/wealth";

const { t } = useI18n();
useHead({
  title: t("projection.head.title"),
  meta: [{ name: "description", content: t("projection.head.description") }],
});

const { width: viewportWidth } = useWindowSize();
const chartHeight = computed(() => (viewportWidth.value < 768 ? 220 : 320));

const accounts = useAccounts();
const cards = useCards();
const tags = useTags();
const workflows = useWorkflows();
const transactions = useTransactions();
const projection = useProjection();
const totals = useTotals();
const goals = useGoals();
const scenario = useScenario();
const compare = useProjectionCompare();

async function onWizardDone() {
  await Promise.all([totals.refresh(), accounts.refresh()]);
}

const horizonMonths = projection.horizonMonths;
const setHorizon = projection.setHorizon;
const result = computed(() => projection.result.value);

const showAccounts = ref(true);
const hiddenAccounts = reactive<Record<string, boolean>>({});

onMounted(async () => {
  await Promise.all([
    cards.refresh(),
    accounts.refresh(),
    tags.refresh(),
    workflows.refresh(),
    transactions.refresh(),
    goals.refresh(),
  ]);
});

// ── Goals UI state ──
const goalDrawerVisible = ref(false);
const goalDrawerTarget = ref<Goal | null>(null);

function openNewGoal() {
  goalDrawerTarget.value = null;
  goalDrawerVisible.value = true;
}
function openEditGoal(g: Goal) {
  goalDrawerTarget.value = g;
  goalDrawerVisible.value = true;
}
async function onGoalSaved() {
  goalDrawerTarget.value = null;
  await goals.refresh();
}

const goalLines = computed(() =>
  goals.goals.value
    .filter((g) => g.enabled)
    .map((g) => ({
      cents: g.targetCents,
      label: `${g.emoji ?? "🎯"} ${g.name}`,
    })),
);

// ── What-if comparison ──
const compareSelectOptions = computed(() =>
  scenario.scenarios.value
    .filter((s) => s.id !== scenario.activeScenarioId.value)
    .map((s) => ({
      value: s.id,
      label: s.name,
      isReal: s.isReal,
    })),
);

function onChangeCompare(ids: string[]) {
  compare.setCompareIds(Array.isArray(ids) ? ids : []);
}

const COMPARE_PALETTE = [
  "var(--color-mcs-tone-amber)",
  "var(--color-mcs-tone-sky)",
  "var(--color-mcs-tone-coral)",
  "var(--color-mcs-tone-pine)",
  "var(--color-mcs-tone-violet)",
];

const compareSeries = computed(() => {
  const out: { id: string; values: number[]; color: string; label: string }[] = [];
  const ids = compare.compareScenarioIds.value;
  for (let i = 0; i < ids.length; i++) {
    const id = ids[i];
    const cr = compare.compareResults.value[id];
    if (!cr) continue;
    const values = totalSeriesByMode(
      cr.snapshots,
      accounts.accounts.value,
      wealth.mode.value,
    );
    const sc = scenario.scenarios.value.find((s) => s.id === id);
    out.push({
      id,
      values,
      color: COMPARE_PALETTE[i % COMPARE_PALETTE.length],
      label: sc?.name ?? t("projection.compare.label"),
    });
  }
  return out;
});

const compareDeltas = computed(() => {
  const main = modeTotalSeries.value;
  const mainEnd = main.length > 0 ? main[main.length - 1] : 0;
  return compareSeries.value.map((c) => {
    const start = c.values.length > 0 ? c.values[0] : 0;
    const end = c.values.length > 0 ? c.values[c.values.length - 1] : 0;
    return {
      id: c.id,
      label: c.label,
      color: c.color,
      startTotal: start,
      endTotal: end,
      netChange: end - start,
      vsMainEnd: end - mainEnd,
    };
  });
});

function meta(t: Account["type"]) {
  return ACCOUNT_TYPE_META[t];
}

const months = computed(() => result.value.snapshots.map((s) => s.month));

const initialBalances = computed(
  () => result.value.snapshots[0]?.balances ?? {},
);
const endBalances = computed(
  () =>
    result.value.snapshots[result.value.snapshots.length - 1]?.balances ?? {},
);

const wealth = useWealthMode();
const inflation = useInflation();

onMounted(() => {
  inflation.ensureLoaded();
});

const modeTotalSeries = computed(() =>
  totalSeriesByMode(
    result.value.snapshots,
    accounts.accounts.value,
    wealth.mode.value,
  ),
);

const realTotalSeries = computed(() =>
  inflation.adjustSeries(modeTotalSeries.value),
);

const initialTotalCents = computed(() =>
  totalByMode(
    initialBalances.value,
    accounts.accounts.value,
    wealth.mode.value,
  ),
);
const endTotalCents = computed(() =>
  totalByMode(endBalances.value, accounts.accounts.value, wealth.mode.value),
);
const netChange = computed(() => endTotalCents.value - initialTotalCents.value);

const horizonLabel = computed(() => {
  const m = horizonMonths.value;
  const monthUnit = t("projection.horizon.monthUnit");
  const yearUnit = t("projection.horizon.yearUnit");
  if (m % 12 === 0) return `${m / 12} ${yearUnit}`;
  return `${m} ${monthUnit}`;
});

const totalInterestCents = computed(() =>
  result.value.snapshots.reduce((sum, s) => sum + s.interestCents, 0),
);
const totalInflow = computed(() =>
  result.value.snapshots.reduce((sum, s) => sum + s.inflowCents, 0),
);
const totalOutflow = computed(() =>
  result.value.snapshots.reduce((sum, s) => sum + s.outflowCents, 0),
);
const netFlowCents = computed(() => totalInflow.value - totalOutflow.value);

const visibleSubSeries = computed(() => {
  return accounts.accounts.value
    .filter((a) => !hiddenAccounts[a.id])
    .map((a) => ({
      id: a.id,
      values: result.value.perAccount[a.id] ?? [],
      color: `var(${meta(a.type).tone})`,
      label: a.name,
    }));
});

const debtAccounts = computed(() =>
  accounts.accounts.value.filter((a) => a.type === "DEBT"),
);

function debtProgress(id: string): number {
  const start = initialBalances.value[id] ?? 0;
  const end = endBalances.value[id] ?? 0;
  if (start === 0) return 0;
  const repaid = end - start;
  const pct = (repaid / Math.abs(start)) * 100;
  return Math.max(0, Math.min(100, Math.round(pct)));
}
</script>
