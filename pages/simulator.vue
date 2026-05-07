<template>
  <ClientOnly>
    <div class="space-y-5 pt-2">
      <PageGuideBanner
        page-key="simulator"
        :icon="Gauge"
        :title="$t('simulator.banner.title')"
        :body="$t('simulator.banner.body')"
      />
      <!-- ── Header card: total + status + controls ── -->
      <section class="mcs-card overflow-hidden">
        <div class="px-4 pt-4 pb-4 md:px-6 md:pt-6 md:pb-5">
          <div class="flex flex-col gap-4 md:flex-row md:items-start md:justify-between md:gap-6">
            <div>
              <div class="mcs-label">
                {{
                  wealth.mode.value === "cashflow"
                    ? $t("simulator.labelCashflow")
                    : $t("simulator.labelTotalWealth")
                }}
              </div>
              <div
                class="mt-1 font-display text-[32px] font-semibold leading-none tracking-tight text-mcs-text md:text-[44px]"
              >
                <AnimatedAmount :cents="modeTotalCents" />
              </div>
              <div class="mt-2 text-[12.5px] text-mcs-text-3">
                {{ statusLabel }} · {{ monthLabel }} ·
                {{ snapshotsCount }}{{ $t("common.of") }}{{ horizon }}
              </div>
            </div>

            <div class="-mx-1 flex overflow-x-auto md:mx-0 md:overflow-visible">
              <SimControls
                :is-running="status === 'running'"
                :speed="speed"
                :can-step-back="canStepBack"
                :at-end="atEnd"
                @toggle-play="togglePlay"
                @step-one="stepOnce"
                @step-back="stepBack"
                @reset="onReset"
                @set-speed="setSpeed"
              />
            </div>
          </div>

          <!-- Horizon selector (only when idle) -->
          <div
            v-if="status === 'idle'"
            class="mt-4 flex flex-wrap items-center gap-2"
          >
            <span class="mcs-label">{{ $t("simulator.duration") }}</span>
            <HorizonSelector
              :model-value="options.horizonMonths"
              @update:model-value="setup({ horizonMonths: $event })"
            />
            <button
              type="button"
              class="mcs-pill mcs-pill-primary md:ml-auto"
              @click="onStart"
            >
              <Play :size="13" :stroke-width="2.5" />
              {{ $t("simulator.start") }}
            </button>
          </div>
        </div>

        <div class="px-4 pb-4 md:px-6 md:pb-5">
          <SimTimeline
            v-if="snapshots.length > 0"
            :current="monthIndex"
            :total="horizon"
            :current-month="currentMonth"
            :start-month="startMonthLabel"
            :end-month="endMonthLabel"
          />
        </div>
      </section>

      <!-- ── Warning banner (when paused with warnings) ── -->
      <WarningBanner
        v-if="status === 'paused' && lastWarnings.length"
        :warnings="lastWarnings"
        @action="onWarningAction"
      />

      <!-- ── Idle hint when no scenario yet ── -->
      <div
        v-if="status === 'idle' && accounts.accounts.value.length === 0"
        class="mcs-card p-12 text-center"
      >
        <div
          class="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-white/[.05]"
        >
          <Wallet :size="18" :stroke-width="1.75" class="text-mcs-text-3" />
        </div>
        <div class="text-[14px] text-mcs-text-2">
          {{ $t("simulator.noAccounts.title") }}
        </div>
        <div class="mt-1 text-[12px] text-mcs-text-3">
          {{ $t("simulator.noAccounts.subtitle") }}
        </div>
      </div>

      <!-- ── Body when running/paused/done ── -->
      <div
        v-else-if="snapshots.length > 0"
        class="grid grid-cols-1 gap-4 md:gap-5 lg:grid-cols-2"
      >
        <!-- Account ribbon -->
        <section class="mcs-card p-4 md:p-6">
          <div class="mb-3 flex items-baseline justify-between">
            <div class="text-[14px] font-semibold tracking-tight">
              {{ $t("simulator.ribbon.title") }}
            </div>
            <div class="text-[11.5px] text-mcs-text-3">
              {{ $t("simulator.ribbon.subtitle") }}
            </div>
          </div>
          <AccountRibbon
            :accounts="accounts.accounts.value"
            :balances="currentBalances"
            :prev-balances="prevBalances"
          />
        </section>

        <!-- Event log -->
        <section class="mcs-card p-4 md:p-6">
          <div class="mb-3 flex items-baseline justify-between">
            <div class="text-[14px] font-semibold tracking-tight">
              {{ $t("simulator.events.title") }}
            </div>
            <div class="text-[11.5px] text-mcs-text-3">
              {{
                $t("simulator.events.count", {
                  count: currentSnapshot?.events.length ?? 0,
                  inflow: formatMoney(currentSnapshot?.inflowCents ?? 0),
                  outflow: formatMoney(currentSnapshot?.outflowCents ?? 0),
                })
              }}
            </div>
          </div>
          <EventLog
            :events="currentSnapshot?.events ?? []"
            :accounts="accounts.accounts.value"
          />
        </section>

        <!-- Idle initial empty -->
        <section
          v-if="status === 'paused' && monthIndex === 0"
          class="mcs-card p-6 lg:col-span-2"
        >
          <div class="text-[13px] text-mcs-text-2">
            {{ $t("simulator.ready") }}
          </div>
        </section>

        <!-- Done message -->
        <section
          v-if="status === 'done'"
          class="mcs-card p-6 lg:col-span-2"
        >
          <div class="flex items-center gap-3">
            <div
              class="flex h-9 w-9 items-center justify-center rounded-full bg-mcs-positive/15"
            >
              <CheckCircle2
                :size="16"
                :stroke-width="1.75"
                class="text-mcs-positive"
              />
            </div>
            <div>
              <div class="text-[14px] font-medium text-mcs-text">
                {{ $t("simulator.completion.title", { months: horizon }) }}
              </div>
              <div class="text-[12px] text-mcs-text-3">
                {{
                  $t("simulator.completion.summary", {
                    mode:
                      wealth.mode.value === "cashflow"
                        ? $t("simulator.completion.modeCashflow")
                        : $t("simulator.completion.modeWealth"),
                    start: initialTotalLabel,
                    end: formatMoney(modeTotalCents),
                    delta: formatMoney(modeTotalCents - initialTotalCents, {
                      signed: true,
                    }),
                  })
                }}
              </div>
            </div>
            <button
              type="button"
              class="ml-auto mcs-pill"
              @click="onReset"
            >
              <RotateCcw :size="13" /> {{ $t("common.reset") }}
            </button>
          </div>
        </section>
      </div>
    </div>

    <!-- Workflow editor for warning quick-fix -->
    <WorkflowEditDrawer
      v-if="editingWorkflow"
      v-model:visible="workflowDrawerVisible"
      :wf="editingWorkflow"
      @saved="onWorkflowEdited"
      @deleted="onWorkflowEdited"
    />
  </ClientOnly>
</template>

<script setup lang="ts">
import { format, parseISO } from "date-fns";
import {
  CheckCircle2,
  Gauge,
  Play,
  RotateCcw,
  Wallet,
} from "lucide-vue-next";
import AnimatedAmount from "~/modules/simulator/components/AnimatedAmount.vue";
import PageGuideBanner from "~/modules/ui/components/PageGuideBanner.vue";
import SimControls from "~/modules/simulator/components/SimControls.vue";
import SimTimeline from "~/modules/simulator/components/SimTimeline.vue";
import AccountRibbon from "~/modules/simulator/components/AccountRibbon.vue";
import EventLog from "~/modules/simulator/components/EventLog.vue";
import WarningBanner from "~/modules/simulator/components/WarningBanner.vue";
import WorkflowEditDrawer from "~/modules/workflows/components/WorkflowEditDrawer.vue";
import HorizonSelector from "~/modules/ui/components/HorizonSelector.vue";
import type { Workflow } from "~/types/types";
import { formatMoney } from "~/utils/money";
import type { Warning, WarningSuggestion } from "~/utils/projection-engine";
import { totalByMode } from "~/utils/wealth";

const { t } = useI18n();
useHead({
  title: t("simulator.head.title"),
  meta: [{ name: "description", content: t("simulator.head.description") }],
});

const accounts = useAccounts();
const cards = useCards();
const tags = useTags();
const workflowsStore = useWorkflows();
const transactions = useTransactions();
const sim = useSimulation();

const {
  status,
  speed,
  options,
  snapshots,
  cursor,
  endMonth,
  lastWarnings,
  currentSnapshot,
  currentBalances,
  totalCents,
  monthIndex,
  canStepBack,
  isAtEnd: atEnd,
  setup,
  start,
  pause,
  resume,
  stepOnce,
  stepBack,
  reset,
  setSpeed,
} = sim;

onMounted(async () => {
  await Promise.all([
    cards.refresh(),
    accounts.refresh(),
    tags.refresh(),
    workflowsStore.refresh(),
    transactions.refresh(),
  ]);
});

const horizon = computed(() => options.value.horizonMonths);
const snapshotsCount = computed(() => Math.max(0, snapshots.value.length - 1));

const statusLabel = computed(() => {
  switch (status.value) {
    case "idle":
      return t("simulator.status.idle");
    case "running":
      return t("simulator.status.running");
    case "paused":
      return t("simulator.status.paused");
    case "done":
      return t("simulator.status.done");
  }
  return "";
});

const currentMonth = computed(
  () =>
    currentSnapshot.value?.month ?? new Date().toISOString().slice(0, 7),
);

const startMonthLabel = computed(() => {
  return snapshots.value[0]?.month ?? new Date().toISOString().slice(0, 7);
});

const endMonthLabel = computed(() => endMonth.value ?? "");

const monthLabel = computed(() => {
  try {
    return format(parseISO(`${currentMonth.value}-01`), "yyyy-MM");
  } catch {
    return currentMonth.value;
  }
});

const prevBalances = computed(() => {
  const idx = snapshots.value.length - 2;
  return idx >= 0 ? snapshots.value[idx].balances : {};
});

const wealth = useWealthMode();

const modeTotalCents = computed(() =>
  totalByMode(currentBalances.value, accounts.accounts.value, wealth.mode.value),
);

const initialTotalCents = computed(() => {
  const initial = snapshots.value[0]?.balances ?? {};
  return totalByMode(initial, accounts.accounts.value, wealth.mode.value);
});

const initialTotalLabel = computed(() => formatMoney(initialTotalCents.value));

function onStart() {
  if (status.value === "idle") {
    setup();
  }
  start();
}

function togglePlay() {
  if (status.value === "running") {
    pause();
  } else if (status.value === "paused") {
    resume();
  } else if (status.value === "idle") {
    onStart();
  }
}

function onReset() {
  reset();
}

const editingWorkflow = ref<Workflow | null>(null);
const workflowDrawerVisible = ref(false);

async function onWarningAction({
  warning,
  suggestion,
}: {
  warning: Warning;
  suggestion: WarningSuggestion;
}) {
  if (suggestion.kind === "DISABLE_WORKFLOW" && suggestion.workflowId) {
    await workflowsStore.setEnabled(suggestion.workflowId, false);
    sim.lastWarnings.value = sim.lastWarnings.value.filter((w) => w !== warning);
    return;
  }
  if (suggestion.kind === "EDIT_WORKFLOW" && suggestion.workflowId) {
    const wf = workflowsStore.workflows.value.find(
      (w) => w.id === suggestion.workflowId,
    );
    if (!wf) return;
    editingWorkflow.value = wf;
    workflowDrawerVisible.value = true;
    return;
  }
  if (suggestion.kind === "IGNORE") {
    sim.lastWarnings.value = sim.lastWarnings.value.filter((w) => w !== warning);
  }
}

async function onWorkflowEdited() {
  await workflowsStore.refresh();
  if (editingWorkflow.value) {
    const wfId = editingWorkflow.value.id;
    sim.lastWarnings.value = sim.lastWarnings.value.filter(
      (w) => w.workflowId !== wfId,
    );
  }
  editingWorkflow.value = null;
}
</script>
