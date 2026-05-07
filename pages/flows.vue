<template>
  <ClientOnly>
    <div class="space-y-6 pt-2">
      <PageGuideBanner
        page-key="flows"
        :icon="Repeat2"
        :title="$t('flows.banner.title')"
        :body="$t('flows.banner.body')"
      />

      <!-- Tabs header -->
      <section class="mcs-card overflow-hidden">
        <div
          class="flex flex-col gap-3 border-b border-mcs-stroke px-4 py-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between md:px-6 md:py-4"
        >
          <div class="flex items-center gap-1 rounded-mcs bg-white/[.04] p-1">
            <button
              v-for="t in TABS"
              :key="t.value"
              type="button"
              class="rounded-[10px] px-3 py-1.5 text-[13px] font-medium transition"
              :class="
                tab === t.value
                  ? 'bg-white/[.10] text-mcs-text shadow-sm'
                  : 'text-mcs-text-2 hover:text-mcs-text'
              "
              @click="tab = t.value"
            >
              {{ t.label }}
              <span class="ml-1 text-[11px] text-mcs-text-3">
                {{ counts[t.value] }}
              </span>
            </button>
          </div>

          <div class="flex items-center gap-2 sm:ml-auto">
            <button
              v-if="tab === 'workflows'"
              type="button"
              class="mcs-pill flex-1 sm:flex-initial"
              :disabled="accounts.accounts.value.length === 0"
              :title="$t('flows.actions.lifeEventTooltip')"
              @click="onOpenLifeEvent"
            >
              <HeartPulse :size="13" :stroke-width="2" />
              <span>{{ $t("flows.actions.lifeEvent") }}</span>
            </button>
            <button
              v-if="tab === 'workflows'"
              type="button"
              class="mcs-pill flex-1 sm:flex-initial"
              :disabled="accounts.accounts.value.length === 0"
              :title="$t('flows.actions.templateTooltip')"
              @click="onOpenNewTemplate"
            >
              <Sparkles :size="13" :stroke-width="2" />
              <span>{{ $t("flows.actions.template") }}</span>
              <span class="hidden sm:inline">
                {{ $t("flows.actions.templateShortcut") }}
              </span>
            </button>
            <button
              type="button"
              class="mcs-pill mcs-pill-primary flex-1 sm:flex-initial"
              :disabled="accounts.accounts.value.length === 0"
              @click="openNew"
            >
              <Plus :size="14" :stroke-width="2.5" />
              <span class="sm:hidden">{{ $t("flows.actions.newShort") }}</span>
              <span class="hidden sm:inline">
                {{
                  tab === "workflows"
                    ? $t("flows.actions.newWorkflow")
                    : $t("flows.actions.newTransaction")
                }}
              </span>
            </button>
          </div>
        </div>

        <!-- Empty state when no accounts yet -->
        <div
          v-if="accounts.accounts.value.length === 0"
          class="px-6 py-12 text-center"
        >
          <div
            class="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-white/[.05]"
          >
            <Wallet :size="18" :stroke-width="1.75" class="text-mcs-text-3" />
          </div>
          <div class="text-[14px] text-mcs-text-2">
            {{ $t("flows.noAccounts.title") }}
          </div>
          <div class="mt-1 text-[12px] text-mcs-text-3">
            {{ $t("flows.noAccounts.subtitle") }}
          </div>
          <NuxtLink
            to="/cards"
            class="mt-4 inline-flex items-center gap-2 rounded-mcs-pill bg-white px-4 py-2 text-[13px] font-medium text-mcs-bg transition hover:bg-white/90"
          >
            <Plus :size="14" :stroke-width="2.5" />
            {{ $t("flows.noAccounts.cta") }}
          </NuxtLink>
        </div>

        <!-- Workflows tab -->
        <div v-else-if="tab === 'workflows'">
          <!-- Sub-toggle: list / sankey -->
          <div
            v-if="workflows.workflows.value.length > 0"
            class="flex items-center gap-1 px-3 pt-3"
          >
            <div
              class="ml-auto flex items-center gap-1 rounded-full bg-white/[.04] p-1"
            >
              <button
                type="button"
                class="whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-medium tracking-tight transition"
                :class="
                  workflowsView === 'list'
                    ? 'bg-white/[.12] text-mcs-text'
                    : 'text-mcs-text-2 hover:text-mcs-text'
                "
                @click="workflowsView = 'list'"
              >
                <List
                  :size="11"
                  :stroke-width="2"
                  class="mr-1 inline -mt-px"
                />
                {{ $t("flows.view.list") }}
              </button>
              <button
                type="button"
                class="whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-medium tracking-tight transition"
                :class="
                  workflowsView === 'sankey'
                    ? 'bg-white/[.12] text-mcs-text'
                    : 'text-mcs-text-2 hover:text-mcs-text'
                "
                @click="workflowsView = 'sankey'"
              >
                <GitBranch
                  :size="11"
                  :stroke-width="2"
                  class="mr-1 inline -mt-px"
                />
                {{ $t("flows.view.sankey") }}
              </button>
            </div>
          </div>

          <!-- Empty state -->
          <div
            v-if="workflows.workflows.value.length === 0"
            class="px-6 py-10 text-center"
          >
            <div
              class="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-white/[.05]"
            >
              <Repeat2 :size="18" :stroke-width="1.75" class="text-mcs-text-3" />
            </div>
            <div class="text-[14px] text-mcs-text-2">
              {{ $t("flows.wfEmpty.title") }}
            </div>
            <div class="mt-1 text-[12px] text-mcs-text-3">
              {{ $t("flows.wfEmpty.subtitle") }}
            </div>
            <button
              class="mcs-pill mcs-pill-primary mt-4"
              type="button"
              @click="openNew"
            >
              <Plus :size="14" :stroke-width="2.5" />
              {{ $t("flows.wfEmpty.cta") }}
            </button>
          </div>

          <!-- List view -->
          <div
            v-else-if="workflowsView === 'list'"
            class="flex flex-col gap-4 px-3 py-3"
          >
            <div
              v-for="group in workflowGroups"
              :key="group.id"
              class="flex flex-col"
            >
              <!-- Section header -->
              <div class="mb-1 flex items-center gap-2 px-2 py-1">
                <component
                  :is="group.icon"
                  :size="13"
                  :stroke-width="1.75"
                  :style="{ color: group.color }"
                />
                <span
                  class="text-[12px] font-semibold tracking-tight text-mcs-text"
                >
                  {{ group.label }}
                </span>
                <span class="text-[11px] text-mcs-text-3">
                  {{ group.items.length }}
                </span>
                <div class="ml-2 h-px flex-1 bg-mcs-stroke" />
              </div>

              <!-- Group items -->
              <div class="flex flex-col gap-0.5">
                <div
                  v-for="entry in group.items"
                  :key="entry.wf.id"
                  :style="
                    entry.depth > 0
                      ? { marginLeft: `${entry.depth * 28}px` }
                      : {}
                  "
                  class="relative"
                >
                  <span
                    v-if="entry.depth > 0"
                    class="pointer-events-none absolute -left-3 top-0 bottom-0 w-px bg-mcs-stroke"
                  />
                  <span
                    v-if="entry.depth > 0"
                    class="pointer-events-none absolute -left-3 top-1/2 h-px w-3 bg-mcs-stroke"
                  />
                  <WorkflowListItem
                    :wf="entry.wf"
                    @edit="openEditWorkflow(entry.wf)"
                    @toggle="onToggle(entry.wf)"
                  />
                </div>
              </div>
            </div>
          </div>

          <!-- Sankey view -->
          <div v-else class="px-6 py-4">
            <div
              v-if="sankeyData.links.length === 0"
              class="rounded-mcs bg-white/[.02] px-6 py-12 text-center"
            >
              <div
                class="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-white/[.05]"
              >
                <GitBranch :size="18" :stroke-width="1.75" class="text-mcs-text-3" />
              </div>
              <div class="text-[14px] text-mcs-text-2">
                {{ $t("flows.sankeyEmpty.title") }}
              </div>
              <div class="mt-1 text-[12px] text-mcs-text-3">
                {{ $t("flows.sankeyEmpty.subtitle") }}
              </div>
            </div>
            <SankeyChart
              v-else
              :data="sankeyData"
              :accounts="accounts.accounts.value"
              :height="520"
            />
            <div
              v-if="sankeyData.links.length > 0"
              class="mt-3 px-1 text-[11px] text-mcs-text-3"
            >
              {{ $t("flows.sankeyHint") }}
            </div>
          </div>
        </div>

        <!-- Transactions list -->
        <div
          v-else
          class="flex flex-col gap-1 px-3 py-3"
        >
          <div
            v-if="transactions.transactions.value.length === 0"
            class="px-6 py-10 text-center"
          >
            <div
              class="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-white/[.05]"
            >
              <ArrowRightLeft
                :size="18"
                :stroke-width="1.75"
                class="text-mcs-text-3"
              />
            </div>
            <div class="text-[14px] text-mcs-text-2">
              {{ $t("flows.txEmpty.title") }}
            </div>
            <div class="mt-1 text-[12px] text-mcs-text-3">
              {{ $t("flows.txEmpty.subtitle") }}
            </div>
            <button
              class="mcs-pill mcs-pill-primary mt-4"
              type="button"
              @click="openNew"
            >
              <Plus :size="14" :stroke-width="2.5" />
              {{ $t("flows.txEmpty.cta") }}
            </button>
          </div>
          <TransactionListItem
            v-for="tx in transactions.transactions.value"
            :key="tx.id"
            :tx="tx"
            @edit="openEditTransaction(tx)"
          />
        </div>
      </section>

      <WorkflowEditDrawer
        v-model:visible="workflowDrawerVisible"
        :wf="workflowDrawerTarget"
        @saved="refreshAll"
        @deleted="refreshAll"
      />

      <TransactionEditDrawer
        v-model:visible="txDrawerVisible"
        :tx="txDrawerTarget"
        @saved="refreshAll"
        @deleted="refreshAll"
      />

      <FlowTemplateDrawer
        v-model:visible="templateDrawerVisible"
        :parent-wf="templateDrawerParent"
        @saved="onTemplateSaved"
      />

      <LifeEventDrawer
        v-model:visible="lifeEventDrawerVisible"
        @saved="refreshAll"
      />
    </div>
  </ClientOnly>
</template>

<script setup lang="ts">
import {
  ArrowDownLeft,
  ArrowRightLeft,
  ArrowUpRight,
  GitBranch,
  HeartPulse,
  List,
  Pause,
  Plus,
  Repeat2,
  Sparkles,
  Wallet,
} from "lucide-vue-next";
import type { Component } from "vue";
import WorkflowListItem from "~/modules/workflows/components/WorkflowListItem.vue";
import WorkflowEditDrawer from "~/modules/workflows/components/WorkflowEditDrawer.vue";
import FlowTemplateDrawer from "~/modules/workflows/components/FlowTemplateDrawer.vue";
import LifeEventDrawer from "~/modules/workflows/components/LifeEventDrawer.vue";
import TransactionListItem from "~/modules/transactions/components/TransactionListItem.vue";
import TransactionEditDrawer from "~/modules/transactions/components/TransactionEditDrawer.vue";
import SankeyChart from "~/modules/flows/components/SankeyChart.vue";
import PageGuideBanner from "~/modules/ui/components/PageGuideBanner.vue";
import type { Transaction, Workflow } from "~/types/types";
import { buildSankey } from "~/utils/sankey-data";

const { t } = useI18n();
useHead({
  title: t("flows.head.title"),
  meta: [{ name: "description", content: t("flows.head.description") }],
});

type WorkflowsView = "list" | "sankey";

const workflowsView = ref<WorkflowsView>("list");

type TabValue = "workflows" | "transactions";

const TABS = computed<{ value: TabValue; label: string }[]>(() => [
  { value: "workflows", label: t("flows.tabs.workflows") },
  { value: "transactions", label: t("flows.tabs.transactions") },
]);

const tab = ref<TabValue>("workflows");

const accounts = useAccounts();
const cards = useCards();
const tags = useTags();
const workflows = useWorkflows();
const transactions = useTransactions();

const workflowDrawerVisible = ref(false);
const workflowDrawerTarget = ref<Workflow | null>(null);
const txDrawerVisible = ref(false);
const txDrawerTarget = ref<Transaction | null>(null);
const templateDrawerVisible = ref(false);
const templateDrawerParent = ref<Workflow | null>(null);
const lifeEventDrawerVisible = ref(false);

const parentWfIds = computed(() => {
  const set = new Set<string>();
  for (const w of workflows.workflows.value) {
    if (w.schedule.type === "TRIGGERED_BY" && w.schedule.workflowId) {
      set.add(w.schedule.workflowId);
    }
  }
  return set;
});

onMounted(async () => {
  await refreshAll();
});

const counts = computed<Record<TabValue, number>>(() => ({
  workflows: workflows.workflows.value.length,
  transactions: transactions.transactions.value.length,
}));

async function refreshAll() {
  await Promise.all([
    cards.refresh(),
    accounts.refresh(),
    tags.refresh(),
    workflows.refresh(),
    transactions.refresh(),
  ]);
}

const sankeyData = computed(() =>
  buildSankey(
    workflows.workflows.value,
    accounts.accounts.value,
    tags.tags.value,
  ),
);

interface GroupEntry {
  wf: Workflow;
  depth: number;
}

interface WorkflowGroup {
  id: string;
  label: string;
  icon: Component;
  color: string;
  items: GroupEntry[];
}

const workflowGroups = computed<WorkflowGroup[]>(() => {
  const all = workflows.workflows.value;
  const enabled = all.filter((w) => w.enabled);
  const disabled = all.filter((w) => !w.enabled);

  const childrenByParent = new Map<string, Workflow[]>();
  for (const w of enabled) {
    if (w.schedule.type === "TRIGGERED_BY") {
      const parentId = (w.schedule as { workflowId: string }).workflowId;
      const list = childrenByParent.get(parentId) ?? [];
      list.push(w);
      childrenByParent.set(parentId, list);
    }
  }

  const emitted = new Set<string>();

  const incomeItems: GroupEntry[] = [];
  for (const w of enabled) {
    if (w.kind !== "INCOME") continue;
    if (w.schedule.type === "TRIGGERED_BY") continue;
    incomeItems.push({ wf: w, depth: 0 });
    emitted.add(w.id);
    const children = childrenByParent.get(w.id) ?? [];
    for (const c of children) {
      incomeItems.push({ wf: c, depth: 1 });
      emitted.add(c.id);
    }
  }

  const transferItems: GroupEntry[] = [];
  for (const w of enabled) {
    if (w.kind !== "TRANSFER") continue;
    if (emitted.has(w.id)) continue;
    transferItems.push({ wf: w, depth: 0 });
    emitted.add(w.id);
    const children = childrenByParent.get(w.id) ?? [];
    for (const c of children) {
      if (emitted.has(c.id)) continue;
      transferItems.push({ wf: c, depth: 1 });
      emitted.add(c.id);
    }
  }

  const expenseItems: GroupEntry[] = [];
  for (const w of enabled) {
    if (w.kind !== "EXPENSE") continue;
    if (emitted.has(w.id)) continue;
    expenseItems.push({ wf: w, depth: 0 });
    emitted.add(w.id);
  }

  const disabledItems: GroupEntry[] = disabled.map((w) => ({
    wf: w,
    depth: 0,
  }));

  const groups: WorkflowGroup[] = [];
  if (incomeItems.length) {
    groups.push({
      id: "income",
      label: t("flows.groups.income"),
      icon: ArrowDownLeft,
      color: "var(--color-mcs-positive)",
      items: incomeItems,
    });
  }
  if (transferItems.length) {
    groups.push({
      id: "transfer",
      label: t("flows.groups.transfer"),
      icon: ArrowRightLeft,
      color: "var(--color-mcs-tone-sky)",
      items: transferItems,
    });
  }
  if (expenseItems.length) {
    groups.push({
      id: "expense",
      label: t("flows.groups.expense"),
      icon: ArrowUpRight,
      color: "var(--color-mcs-text-2)",
      items: expenseItems,
    });
  }
  if (disabledItems.length) {
    groups.push({
      id: "disabled",
      label: t("flows.groups.disabled"),
      icon: Pause,
      color: "var(--color-mcs-text-3)",
      items: disabledItems,
    });
  }
  return groups;
});

function openNew() {
  if (tab.value === "workflows") {
    workflowDrawerTarget.value = null;
    workflowDrawerVisible.value = true;
  } else {
    txDrawerTarget.value = null;
    txDrawerVisible.value = true;
  }
}

function openEditWorkflow(w: Workflow) {
  if (parentWfIds.value.has(w.id)) {
    templateDrawerParent.value = w;
    templateDrawerVisible.value = true;
    return;
  }
  workflowDrawerTarget.value = w;
  workflowDrawerVisible.value = true;
}

function onOpenNewTemplate() {
  templateDrawerParent.value = null;
  templateDrawerVisible.value = true;
}

function onOpenLifeEvent() {
  lifeEventDrawerVisible.value = true;
}

async function onTemplateSaved() {
  templateDrawerParent.value = null;
  await refreshAll();
}

function openEditTransaction(t: Transaction) {
  txDrawerTarget.value = t;
  txDrawerVisible.value = true;
}

async function onToggle(w: Workflow) {
  await workflows.setEnabled(w.id, !w.enabled);
}
</script>
