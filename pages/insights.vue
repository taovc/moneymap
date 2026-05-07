<template>
  <ClientOnly>
    <div class="space-y-5 pt-2">
      <PageGuideBanner
        page-key="insights"
        :icon="Lightbulb"
        :title="$t('insights.banner.title')"
        :body="$t('insights.banner.body')"
      />

      <!-- ── Top stats ── -->
      <section class="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
        <div class="mcs-card p-4 md:p-5">
          <div class="mcs-label">{{ $t("insights.stats.monthlyInflow") }}</div>
          <div class="mt-2 mcs-num text-[20px] font-semibold text-mcs-positive">
            {{ formatMoney(monthlyInflow, { signed: true }) }}
          </div>
          <div class="mt-1 text-[11px] text-mcs-text-3">
            {{ $t("insights.stats.monthlyInflowSub") }}
          </div>
        </div>
        <div class="mcs-card p-4 md:p-5">
          <div class="mcs-label">{{ $t("insights.stats.monthlyOutflow") }}</div>
          <div class="mt-2 mcs-num text-[20px] font-semibold text-mcs-text">
            {{ formatMoney(monthlyOutflow) }}
          </div>
          <div class="mt-1 text-[11px] text-mcs-text-3">
            {{ $t("insights.stats.monthlyOutflowSub") }}
          </div>
        </div>
        <div class="mcs-card p-4 md:p-5">
          <div class="mcs-label">{{ $t("insights.stats.monthlyNet") }}</div>
          <div
            class="mt-2 mcs-num text-[20px] font-semibold tracking-tight"
            :class="
              monthlyNet >= 0 ? 'text-mcs-positive' : 'text-mcs-text'
            "
          >
            {{ formatMoney(monthlyNet, { signed: true }) }}
          </div>
          <div class="mt-1 text-[11px] text-mcs-text-3">
            {{ $t("insights.stats.monthlyNetSub") }}
          </div>
        </div>
        <div class="mcs-card p-4 md:p-5">
          <div class="mcs-label">{{ $t("insights.stats.savingsRate") }}</div>
          <div
            class="mt-2 mcs-num text-[20px] font-semibold tracking-tight text-mcs-text"
          >
            {{ savingsRateLabel }}
          </div>
          <div class="mt-1 text-[11px] text-mcs-text-3">
            {{ $t("insights.stats.savingsRateSub") }}
          </div>
        </div>
      </section>

      <!-- ── Charts row ── -->
      <section class="grid grid-cols-1 gap-4 md:gap-5 lg:grid-cols-[360px_1fr]">
        <!-- Donut: tag breakdown -->
        <div class="mcs-card p-4 md:p-6">
          <div class="mb-3 flex items-baseline justify-between">
            <div class="text-[14px] font-semibold tracking-tight">
              {{ $t("insights.donut.title") }}
            </div>
            <div class="text-[11.5px] text-mcs-text-3">
              {{ $t("insights.donut.categoriesCount", { count: tagBreakdown.length }) }}
            </div>
          </div>
          <div
            v-if="tagBreakdown.length === 0"
            class="rounded-mcs bg-white/[.02] px-6 py-12 text-center"
          >
            <div
              class="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-white/[.05]"
            >
              <PieChartIcon
                :size="18"
                :stroke-width="1.75"
                class="text-mcs-text-3"
              />
            </div>
            <div class="text-[13px] text-mcs-text-2">
              {{ $t("insights.donut.emptyTitle") }}
            </div>
            <div class="mt-1 text-[11.5px] text-mcs-text-3">
              {{ $t("insights.donut.emptySub") }}
            </div>
          </div>
          <template v-else>
            <DonutChart :slices="tagBreakdown" :size="220" />
            <div class="mt-4 flex flex-col gap-1.5">
              <div
                v-for="slice in tagBreakdown"
                :key="slice.tagId ?? 'untagged'"
                class="flex items-center gap-2.5 rounded-mcs px-2 py-1.5 text-[12px] hover:bg-white/[.03]"
              >
                <span
                  class="h-2.5 w-2.5 shrink-0 rounded-full"
                  :style="{ background: slice.color }"
                />
                <span class="flex-1 truncate text-mcs-text">{{
                  slice.label
                }}</span>
                <span class="mcs-num text-mcs-text-2">
                  {{ formatMoney(slice.cents) }}
                </span>
                <span
                  class="w-10 text-right mcs-num text-[11px] text-mcs-text-3"
                >
                  {{ Math.round(slice.share * 100) }}%
                </span>
              </div>
            </div>
          </template>
        </div>

        <!-- Bars: monthly trends -->
        <div class="mcs-card p-4 md:p-6">
          <div class="mb-3 flex items-baseline justify-between">
            <div class="text-[14px] font-semibold tracking-tight">
              {{ $t("insights.trend.title") }}
            </div>
            <HorizonSelector
              :model-value="projection.horizonMonths.value"
              @update:model-value="projection.setHorizon($event)"
            />
          </div>
          <div
            v-if="monthlyData.length === 0"
            class="rounded-mcs bg-white/[.02] px-6 py-12 text-center text-[13px] text-mcs-text-2"
          >
            {{ $t("insights.trend.empty") }}
          </div>
          <MonthlyBars v-else :data="monthlyData" :height="240" />
        </div>
      </section>

      <!-- ── Insights / optimization tips ── -->
      <section class="mcs-card p-4 md:p-6">
        <div class="mb-4 flex items-center gap-3">
          <div
            class="flex h-9 w-9 items-center justify-center rounded-full bg-white/5"
          >
            <Lightbulb :size="16" :stroke-width="1.75" class="text-mcs-text" />
          </div>
          <div>
            <div class="text-[15px] font-semibold tracking-tight">
              {{ $t("insights.tips.title") }}
            </div>
            <div class="text-[12px] text-mcs-text-3">
              {{ $t("insights.tips.subtitle") }}
            </div>
          </div>
        </div>

        <div
          v-if="insights.length === 0"
          class="rounded-mcs bg-white/[.02] px-6 py-10 text-center"
        >
          <div
            class="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-mcs-positive/15"
          >
            <Sparkles
              :size="18"
              :stroke-width="1.75"
              class="text-mcs-positive"
            />
          </div>
          <div class="text-[13px] text-mcs-text-2">
            {{ $t("insights.tips.noneTitle") }}
          </div>
          <div class="mt-1 text-[11.5px] text-mcs-text-3">
            {{ $t("insights.tips.noneSub") }}
          </div>
        </div>
        <div v-else class="grid grid-cols-1 gap-3 md:grid-cols-2">
          <InsightCard
            v-for="insight in insights"
            :key="insight.id"
            :insight="insight"
          />
        </div>
      </section>
    </div>
  </ClientOnly>
</template>

<script setup lang="ts">
import {
  Lightbulb,
  PieChart as PieChartIcon,
  Sparkles,
} from "lucide-vue-next";
import { format, parseISO } from "date-fns";
import DonutChart from "~/modules/insights/components/DonutChart.vue";
import PageGuideBanner from "~/modules/ui/components/PageGuideBanner.vue";
import MonthlyBars from "~/modules/insights/components/MonthlyBars.vue";
import InsightCard from "~/modules/insights/components/InsightCard.vue";
import HorizonSelector from "~/modules/ui/components/HorizonSelector.vue";
import { formatMoney } from "~/utils/money";
import { generateInsights, monthlyTagBreakdown } from "~/utils/insights";

const { t } = useI18n();
useHead({
  title: t("insights.head.title"),
  meta: [{ name: "description", content: t("insights.head.description") }],
});

const accounts = useAccounts();
const cards = useCards();
const tags = useTags();
const workflowsStore = useWorkflows();
const transactions = useTransactions();
const projection = useProjection();

onMounted(async () => {
  await Promise.all([
    cards.refresh(),
    accounts.refresh(),
    tags.refresh(),
    workflowsStore.refresh(),
    transactions.refresh(),
  ]);
});

// First-month forecast (snapshot[1] is the first computed month)
const firstMonth = computed(
  () => projection.result.value.snapshots[1] ?? null,
);
const monthlyInflow = computed(() => firstMonth.value?.inflowCents ?? 0);
const monthlyOutflow = computed(() => firstMonth.value?.outflowCents ?? 0);
const monthlyNet = computed(() => monthlyInflow.value - monthlyOutflow.value);
const savingsRateLabel = computed(() => {
  if (monthlyInflow.value <= 0) return "—";
  const rate = (monthlyNet.value / monthlyInflow.value) * 100;
  return `${rate.toFixed(rate % 1 === 0 ? 0 : 1)}%`;
});

const tagBreakdown = computed(() =>
  monthlyTagBreakdown(workflowsStore.workflows.value, tags.tags.value),
);

const monthlyData = computed(() => {
  // Skip snapshot[0] (initial state, no events yet)
  return projection.result.value.snapshots.slice(1).map((s) => ({
    month: s.month,
    monthLabel: (() => {
      try {
        return format(parseISO(`${s.month}-01`), "yyyy · MM");
      } catch {
        return s.month;
      }
    })(),
    inflow: s.inflowCents,
    outflow: s.outflowCents,
  }));
});

const insights = computed(() =>
  generateInsights({
    accounts: accounts.accounts.value,
    workflows: workflowsStore.workflows.value,
    projection: projection.result.value,
  }),
);
</script>
