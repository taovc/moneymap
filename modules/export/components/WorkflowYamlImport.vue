<template>
  <Dialog
    :visible="visible"
    :modal="true"
    :dismissable-mask="false"
    :close-on-escape="!parsed"
    :draggable="false"
    :show-header="false"
    :class="[
      '!bg-mcs-card-2 !text-mcs-text',
      maximised
        ? '!w-[100vw] !h-[100vh] !max-w-none !rounded-none'
        : '!w-[96vw] !max-w-[1600px]',
    ]"
    @update:visible="emit('update:visible', $event)"
  >
    <div
      :class="[
        'flex flex-col gap-5 px-3 pb-4 pt-5',
        maximised ? 'h-[100vh] min-h-0' : 'max-h-[92vh]',
      ]"
    >
      <div class="flex items-start gap-3">
        <div
          class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/[.06]"
        >
          <Sparkles :size="18" :stroke-width="1.75" class="text-mcs-text" />
        </div>
        <div class="flex-1">
          <h3 class="text-[16px] font-semibold tracking-tight">
            {{ $t("yamlImport.title") }}
          </h3>
          <p class="mt-1 text-[12.5px] leading-relaxed text-mcs-text-2">
            {{ $t("yamlImport.subtitle") }}
          </p>
        </div>
        <div class="flex items-center gap-1.5">
          <button
            type="button"
            class="flex h-8 w-8 items-center justify-center rounded-mcs text-mcs-text-3 transition hover:bg-white/[.08] hover:text-mcs-text"
            :title="
              maximised
                ? $t('yamlImport.minimizeTooltip')
                : $t('yamlImport.maximizeTooltip')
            "
            @click="maximised = !maximised"
          >
            <component
              :is="maximised ? Minimize2 : Maximize2"
              :size="15"
              :stroke-width="1.75"
            />
          </button>
          <button
            type="button"
            class="flex h-8 w-8 items-center justify-center rounded-mcs text-mcs-text-3 transition hover:bg-white/[.08] hover:text-mcs-text"
            :title="$t('yamlImport.closeTooltip')"
            @click="cancel"
          >
            <X :size="16" :stroke-width="1.75" />
          </button>
        </div>
      </div>

      <!-- ── Step 1: paste ── -->
      <div v-if="!parsed">
        <Textarea
          v-model="text"
          rows="14"
          fluid
          :placeholder="$t('yamlImport.pastePlaceholder')"
          class="w-full font-mono"
        />
        <div
          v-if="error"
          class="mt-2 rounded-mcs border border-mcs-danger/40 bg-mcs-danger/10 px-3 py-2 text-[12px] leading-relaxed text-mcs-danger"
        >
          {{ error }}
        </div>
      </div>

      <!-- ── Step 2: diff review ── -->
      <div v-else class="flex min-h-0 flex-1 flex-col gap-3 overflow-hidden">
        <!-- Summary chips -->
        <div class="flex flex-wrap items-center gap-2 text-[12px]">
          <Chip :label="$t('yamlImport.added')" :count="diff.added.length" tone="positive" />
          <Chip :label="$t('yamlImport.modified')" :count="diff.modified.length" tone="warning" />
          <Chip :label="$t('yamlImport.removed')" :count="diff.removed.length" tone="danger" />
          <Chip
            :label="$t('yamlImport.unchanged')"
            :count="diff.unchanged.length"
            tone="muted"
          />
          <span class="ml-auto text-[11px] text-mcs-text-3">
            {{
              $t("yamlImport.txReplacement", {
                old: currentTxCount,
                new: parsed.transactions.length,
              })
            }}
          </span>
        </div>

        <!-- View tabs -->
        <div class="flex items-center gap-1 rounded-mcs bg-white/[.04] p-1">
          <button
            v-for="t in TABS"
            :key="t.id"
            type="button"
            class="flex flex-1 items-center justify-center gap-1.5 rounded-mcs px-3 py-1.5 text-[11.5px] font-medium transition"
            :class="
              view === t.id
                ? 'bg-white/[.10] text-mcs-text shadow-sm'
                : 'text-mcs-text-2 hover:text-mcs-text'
            "
            @click="view = t.id"
          >
            <component :is="t.icon" :size="12" :stroke-width="2" />
            {{ t.label }}
          </button>
        </div>

        <!-- Horizon selector for projection tab -->
        <div
          v-if="view === 'projection'"
          class="flex flex-wrap items-center gap-2 text-[11px]"
        >
          <span class="text-mcs-text-3">{{ $t("yamlImport.horizonLabel") }}</span>
          <button
            v-for="h in HORIZON_PRESETS"
            :key="h.months"
            type="button"
            class="rounded-mcs-pill px-2.5 py-1 text-[11px] font-medium transition"
            :class="
              previewHorizon === h.months
                ? 'bg-white/[.12] text-mcs-text'
                : 'bg-white/[.04] text-mcs-text-2 hover:text-mcs-text'
            "
            @click="previewHorizon = h.months"
          >
            {{ h.label }}
          </button>
          <span
            v-if="curveDelta !== null"
            class="ml-auto mcs-num text-[11.5px]"
            :class="
              curveDelta >= 0 ? 'text-mcs-positive' : 'text-mcs-warning'
            "
          >
            {{
              $t("yamlImport.endDelta", {
                amount: formatMoney(curveDelta, { signed: true }),
              })
            }}
          </span>
        </div>

        <!-- View body (scrollable) -->
        <div class="flex-1 overflow-y-auto pr-1">
          <!-- ── List view ── -->
          <div v-if="view === 'list'">
          <div class="flex flex-col gap-3">
            <Section
              v-if="diff.added.length"
              :title="$t('yamlImport.added')"
              tone="positive"
              :icon="Plus"
              :count="diff.added.length"
              default-open
            >
              <DiffCard
                v-for="(w, i) in diff.added"
                :key="`a-${i}`"
                :workflow="w"
                :resolve-account="resolveAccountName"
                :resolve-workflow="resolveYamlWorkflowName"
                :resolve-tag="resolveTagName"
                tone="positive"
              />
            </Section>

            <Section
              v-if="diff.modified.length"
              :title="$t('yamlImport.modified')"
              tone="warning"
              :icon="Pencil"
              :count="diff.modified.length"
              default-open
            >
              <DiffModifiedCard
                v-for="(m, i) in diff.modified"
                :key="`m-${i}`"
                :before="m.before"
                :after="m.after"
                :changes="m.changes"
                :resolve-account="resolveAccountName"
                :resolve-workflow="resolveYamlWorkflowName"
                :resolve-tag="resolveTagName"
              />
            </Section>

            <Section
              v-if="diff.removed.length"
              :title="$t('yamlImport.removed')"
              tone="danger"
              :icon="Trash2"
              :count="diff.removed.length"
              default-open
            >
              <DiffRemovedCard
                v-for="w in diff.removed"
                :key="`r-${w.id}`"
                :workflow="w"
                :resolve-account="resolveAccountName"
              />
            </Section>

            <Section
              v-if="diff.unchanged.length"
              :title="$t('yamlImport.unchanged')"
              tone="muted"
              :icon="CheckCircle2"
              :count="diff.unchanged.length"
            >
              <div class="flex flex-col gap-1 px-2 py-1 text-[11.5px] text-mcs-text-3">
                <div
                  v-for="(w, i) in diff.unchanged"
                  :key="`u-${i}`"
                  class="flex items-center gap-2"
                >
                  <span class="truncate">{{ w.name }}</span>
                  <span class="ml-auto text-[10px] text-mcs-text-3">
                    {{ summariseSchedule(w.schedule) }} · {{ summariseAmount(w.amount) }}
                  </span>
                </div>
              </div>
            </Section>
          </div>
          </div>

          <!-- ── Sankey side-by-side ── -->
          <div
            v-else-if="view === 'sankey'"
            class="grid grid-cols-1 gap-3 lg:grid-cols-2"
          >
            <div class="rounded-mcs border border-mcs-stroke bg-white/[.02] p-3">
              <div
                class="mb-2 flex items-center gap-2 text-[11.5px] font-semibold text-mcs-text-2"
              >
                <span
                  class="inline-block h-2 w-2 rounded-full bg-mcs-text-3"
                />
                {{ $t("yamlImport.sankeyCurrent") }}
              </div>
              <div v-if="oldSankey.links.length === 0" class="py-6 text-center text-[11px] text-mcs-text-3">
                {{ $t("yamlImport.sankeyEmpty") }}
              </div>
              <SankeyChart
                v-else
                :data="oldSankey"
                :accounts="accounts.accounts.value"
                :height="maximised ? 560 : 380"
              />
            </div>
            <div
              class="rounded-mcs border bg-white/[.02] p-3"
              :style="{ borderColor: 'color-mix(in srgb, var(--color-mcs-warning), transparent 65%)' }"
            >
              <div
                class="mb-2 flex items-center gap-2 text-[11.5px] font-semibold"
                :style="{ color: 'var(--color-mcs-warning)' }"
              >
                <span
                  class="inline-block h-2 w-2 rounded-full"
                  :style="{ background: 'var(--color-mcs-warning)' }"
                />
                {{ $t("yamlImport.sankeyAfter") }}
              </div>
              <div v-if="newSankey.links.length === 0" class="py-6 text-center text-[11px] text-mcs-text-3">
                {{ $t("yamlImport.sankeyEmpty") }}
              </div>
              <SankeyChart
                v-else
                :data="newSankey"
                :accounts="accounts.accounts.value"
                :height="maximised ? 560 : 380"
              />
            </div>
          </div>

          <!-- ── Projection curves overlay ── -->
          <div
            v-else-if="view === 'projection'"
            class="rounded-mcs border border-mcs-stroke bg-white/[.02] p-3"
          >
            <div
              v-if="oldCurve.length === 0 && newCurve.length === 0"
              class="py-12 text-center text-[12px] text-mcs-text-3"
            >
              {{ $t("yamlImport.projectionEmpty") }}
            </div>
            <LineChart
              v-else
              :total-series="oldCurve"
              :months="curveMonths"
              :compare-series="[
                {
                  values: newCurve,
                  color: 'var(--color-mcs-warning)',
                  label: $t('yamlImport.projectionAfter'),
                },
              ]"
              :height="maximised ? 540 : 360"
            />
            <div class="mt-3 grid grid-cols-2 gap-2 text-[11px]">
              <div class="rounded-mcs bg-white/[.03] px-3 py-2">
                <div class="mcs-label text-[9.5px]">
                  {{ $t("yamlImport.legendOldEnd") }}
                </div>
                <div class="mcs-num text-[14px] font-semibold text-mcs-text">
                  {{ formatMoney(oldEnd) }}
                </div>
              </div>
              <div class="rounded-mcs bg-white/[.03] px-3 py-2">
                <div class="mcs-label text-[9.5px]" :style="{ color: 'var(--color-mcs-warning)' }">
                  {{ $t("yamlImport.legendNewEnd") }}
                </div>
                <div
                  class="mcs-num text-[14px] font-semibold"
                  :style="{ color: 'var(--color-mcs-warning)' }"
                >
                  {{ formatMoney(newEnd) }}
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Warnings -->
        <div
          v-if="parsed.warnings.length > 0"
          class="rounded-mcs border border-mcs-warning/40 bg-mcs-warning/10 px-3 py-2 text-[11.5px] text-mcs-warning"
        >
          <div class="font-semibold">{{ $t("yamlImport.warningsTitle") }}</div>
          <ul class="mt-1 list-disc pl-4">
            <li v-for="(w, i) in parsed.warnings" :key="i">{{ w }}</li>
          </ul>
        </div>
      </div>

      <!-- Footer actions -->
      <div class="flex items-center justify-between gap-2 pt-1">
        <button
          v-if="parsed"
          type="button"
          class="mcs-pill"
          @click="reset"
        >
          {{ $t("yamlImport.repaste") }}
        </button>
        <button v-else type="button" class="mcs-pill" @click="cancel">
          {{ $t("common.cancel") }}
        </button>
        <div class="flex items-center gap-2">
          <button
            v-if="!parsed"
            type="button"
            class="mcs-pill mcs-pill-primary"
            :disabled="!text.trim() || parsing"
            :class="(!text.trim() || parsing) && 'opacity-50'"
            @click="onParse"
          >
            <Eye :size="13" :stroke-width="2.5" />
            {{ parsing ? $t("yamlImport.parsing") : $t("yamlImport.parseButton") }}
          </button>
          <button
            v-else
            type="button"
            class="mcs-pill mcs-pill-primary"
            :disabled="applying"
            :class="applying && 'opacity-50'"
            @click="onApply"
          >
            <Check :size="13" :stroke-width="2.5" />
            {{ applying ? $t("yamlImport.applying") : $t("yamlImport.applyButton") }}
          </button>
        </div>
      </div>
    </div>
  </Dialog>
</template>

<script setup lang="ts">
import {
  Check,
  CheckCircle2,
  Eye,
  GitBranch,
  List,
  Maximize2,
  Minimize2,
  Pencil,
  Plus,
  Sparkles,
  TrendingUp,
  Trash2,
  X,
} from "lucide-vue-next";
import Dialog from "@/volt/Dialog.vue";
import Textarea from "@/volt/Textarea.vue";
import { useToast } from "primevue/usetoast";
import {
  materialiseWorkflows,
  parseScenarioYaml,
  type ParsedScenario,
  type WorkflowParseResult,
} from "~/utils/scenario-yaml";
import type { AmountMode, Schedule, Workflow } from "~/types/types";
import { db, newId, toPlain } from "~/utils/db";
import Chip from "./yaml-diff/Chip.vue";
import Section from "./yaml-diff/Section.vue";
import DiffCard from "./yaml-diff/DiffCard.vue";
import DiffModifiedCard from "./yaml-diff/DiffModifiedCard.vue";
import DiffRemovedCard from "./yaml-diff/DiffRemovedCard.vue";
import SankeyChart from "~/modules/flows/components/SankeyChart.vue";
import LineChart from "~/modules/projection/components/LineChart.vue";
import { buildSankey } from "~/utils/sankey-data";
import { runProjection } from "~/utils/projection-engine";
import { totalSeriesByMode } from "~/utils/wealth";
import { formatMoney } from "~/utils/money";

const props = defineProps<{ visible: boolean }>();
const emit = defineEmits<{
  "update:visible": [v: boolean];
  applied: [];
}>();

const { t } = useI18n();
const accounts = useAccounts();
const tags = useTags();
const workflows = useWorkflows();
const transactions = useTransactions();
const scenario = useScenario();
const wealth = useWealthMode();
const toast = useToast();

const maximised = useState<boolean>("yaml-import:maximised", () => false);

type View = "list" | "sankey" | "projection";
const view = ref<View>("list");

const TABS = computed<{ id: View; label: string; icon: any }[]>(() => [
  { id: "list", label: t("yamlImport.tabList"), icon: List },
  { id: "sankey", label: t("yamlImport.tabSankey"), icon: GitBranch },
  { id: "projection", label: t("yamlImport.tabProjection"), icon: TrendingUp },
]);

const HORIZON_PRESETS = computed(() => [
  { months: 36, label: t("yamlImport.horizon3y") },
  { months: 60, label: t("yamlImport.horizon5y") },
  { months: 120, label: t("yamlImport.horizon10y") },
  { months: 180, label: t("yamlImport.horizon15y") },
]);
const previewHorizon = ref<number>(60);

const text = ref("");
const error = ref<string | null>(null);
const parsed = ref<ParsedScenario | null>(null);
const parsing = ref(false);
const applying = ref(false);

const currentTxCount = computed(() => transactions.transactions.value.length);

watch(
  () => props.visible,
  (v) => {
    if (v) reset();
  },
);

function reset() {
  text.value = "";
  error.value = null;
  parsed.value = null;
  view.value = "list";
}
function cancel() {
  emit("update:visible", false);
}

function onParse() {
  parsing.value = true;
  error.value = null;
  try {
    const cleaned = stripCodeFence(text.value);
    parsed.value = parseScenarioYaml(cleaned, {
      accounts: accounts.accounts.value,
      tags: tags.tags.value,
    });
  } catch (e) {
    error.value = (e as Error).message;
  } finally {
    parsing.value = false;
  }
}

function stripCodeFence(s: string): string {
  const trimmed = s.trim();
  const m = trimmed.match(/^```(?:ya?ml)?\s*\n([\s\S]*?)\n```\s*$/);
  if (m) return m[1];
  const opening = trimmed.match(/^```(?:ya?ml)?\s*\n([\s\S]*)$/);
  if (opening) return opening[1].replace(/```\s*$/, "");
  return trimmed;
}

interface FieldChange {
  field: string;
  label: string;
  before: string;
  after: string;
}

interface ModifiedEntry {
  before: Workflow;
  after: WorkflowParseResult;
  changes: FieldChange[];
}

interface DiffResult {
  added: WorkflowParseResult[];
  modified: ModifiedEntry[];
  removed: Workflow[];
  unchanged: WorkflowParseResult[];
}

const diff = computed<DiffResult>(() => {
  if (!parsed.value)
    return { added: [], modified: [], removed: [], unchanged: [] };

  const oldById = new Map(workflows.workflows.value.map((w) => [w.id, w]));
  const newByYamlId = new Map(parsed.value.workflows.map((w) => [w.yamlId, w]));

  const added: WorkflowParseResult[] = [];
  const modified: ModifiedEntry[] = [];
  const unchanged: WorkflowParseResult[] = [];

  for (const w of parsed.value.workflows) {
    const old = oldById.get(w.yamlId);
    if (!old) {
      added.push(w);
      continue;
    }
    const changes = compareWorkflow(old, w);
    if (changes.length === 0) {
      unchanged.push(w);
    } else {
      modified.push({ before: old, after: w, changes });
    }
  }

  const removed: Workflow[] = [];
  for (const w of workflows.workflows.value) {
    if (!newByYamlId.has(w.id)) removed.push(w);
  }

  return { added, modified, removed, unchanged };
});

function compareWorkflow(
  before: Workflow,
  after: WorkflowParseResult,
): FieldChange[] {
  const out: FieldChange[] = [];
  const eq = (a: unknown, b: unknown) =>
    JSON.stringify(a) === JSON.stringify(b);

  if (before.name !== after.name) {
    out.push({
      field: "name",
      label: t("yamlImport.fieldName"),
      before: before.name,
      after: after.name,
    });
  }
  if (before.kind !== after.kind) {
    out.push({
      field: "kind",
      label: t("yamlImport.fieldKind"),
      before: kindLabel(before.kind),
      after: kindLabel(after.kind),
    });
  }
  if (before.enabled !== after.enabled) {
    out.push({
      field: "enabled",
      label: t("yamlImport.fieldEnabled"),
      before: before.enabled
        ? t("yamlImport.enabledOn")
        : t("yamlImport.enabledOff"),
      after: after.enabled
        ? t("yamlImport.enabledOn")
        : t("yamlImport.enabledOff"),
    });
  }
  if (!eq(before.schedule, scheduleForCompare(after.schedule))) {
    out.push({
      field: "schedule",
      label: t("yamlImport.fieldSchedule"),
      before: summariseSchedule(before.schedule),
      after: summariseSchedule(after.schedule),
    });
  }
  if (!eq(before.amount, after.amount)) {
    out.push({
      field: "amount",
      label: t("yamlImport.fieldAmount"),
      before: summariseAmount(before.amount),
      after: summariseAmount(after.amount),
    });
  }
  if ((before.fromAccountId ?? "") !== (after.fromAccountId ?? "")) {
    out.push({
      field: "fromAccountId",
      label: t("yamlImport.fieldFrom"),
      before: resolveAccountName(before.fromAccountId),
      after: resolveAccountName(after.fromAccountId),
    });
  }
  if ((before.toAccountId ?? "") !== (after.toAccountId ?? "")) {
    out.push({
      field: "toAccountId",
      label: t("yamlImport.fieldTo"),
      before: resolveAccountName(before.toAccountId),
      after: resolveAccountName(after.toAccountId),
    });
  }
  if (!eq([...before.tagIds].sort(), [...after.tagIds].sort())) {
    out.push({
      field: "tagIds",
      label: t("yamlImport.fieldTags"),
      before:
        before.tagIds.map(resolveTagName).join(", ") ||
        t("yamlImport.emptyTagsValue"),
      after:
        after.tagIds.map(resolveTagName).join(", ") ||
        t("yamlImport.emptyTagsValue"),
    });
  }
  if ((before.startDate ?? "") !== (after.startDate ?? "")) {
    out.push({
      field: "startDate",
      label: t("yamlImport.fieldStartDate"),
      before: before.startDate,
      after: after.startDate,
    });
  }
  if ((before.endDate ?? "") !== (after.endDate ?? "")) {
    out.push({
      field: "endDate",
      label: t("yamlImport.fieldEndDate"),
      before: before.endDate ?? t("yamlImport.emptyTagsValue"),
      after: after.endDate ?? t("yamlImport.emptyTagsValue"),
    });
  }
  if ((before.volatility ?? 0) !== (after.volatility ?? 0)) {
    out.push({
      field: "volatility",
      label: t("yamlImport.fieldVolatility"),
      before: `${((before.volatility ?? 0) * 100).toFixed(0)}%`,
      after: `${((after.volatility ?? 0) * 100).toFixed(0)}%`,
    });
  }
  if ((before.probability ?? 1) !== (after.probability ?? 1)) {
    out.push({
      field: "probability",
      label: t("yamlImport.fieldProbability"),
      before: `${((before.probability ?? 1) * 100).toFixed(0)}%`,
      after: `${((after.probability ?? 1) * 100).toFixed(0)}%`,
    });
  }
  return out;
}

function scheduleForCompare(s: Schedule): Schedule {
  return JSON.parse(JSON.stringify(s));
}

function resolveAccountName(id: string | undefined): string {
  if (!id) return t("yamlImport.externalAccount");
  const a = accounts.accounts.value.find((x) => x.id === id);
  return a?.name ?? `(unknown ${id})`;
}
function resolveTagName(id: string): string {
  return tags.tags.value.find((tag) => tag.id === id)?.label ?? id;
}
function resolveYamlWorkflowName(yamlId: string): string {
  const w = parsed.value?.workflows.find((x) => x.yamlId === yamlId);
  if (w) return w.name;
  const old = workflows.workflows.value.find((x) => x.id === yamlId);
  return old?.name ?? yamlId;
}

function kindLabel(k: "INCOME" | "EXPENSE" | "TRANSFER"): string {
  if (k === "INCOME") return t("yamlImport.kindIncome");
  if (k === "EXPENSE") return t("yamlImport.kindExpense");
  return t("yamlImport.kindTransfer");
}
function summariseSchedule(s: Schedule): string {
  switch (s.type) {
    case "MONTHLY":
      return t("yamlImport.scheduleMonthly", { day: s.dayOfMonth });
    case "QUARTERLY":
      return t("yamlImport.scheduleQuarterly", {
        month: s.monthInQuarter,
        day: s.dayOfMonth,
      });
    case "YEARLY":
      return t("yamlImport.scheduleYearly", {
        month: s.month,
        day: s.dayOfMonth,
      });
    case "CUSTOM_DATES":
      return t("yamlImport.scheduleCustom", { n: s.dates.length });
    case "TRIGGERED_BY":
      return t("yamlImport.scheduleTriggered", {
        name: resolveYamlWorkflowName(s.workflowId),
      });
  }
}
function summariseAmount(a: AmountMode): string {
  if (a.type === "FIXED") return `${(a.cents / 100).toFixed(2)} €`;
  const basis =
    a.basis === "TRIGGER_AMOUNT"
      ? t("yamlImport.amountPercentParent")
      : t("yamlImport.amountPercentSource");
  return `${(a.ratio * 100).toFixed(0)}% × ${basis}`;
}

const proposedWorkflows = computed<Workflow[]>(() => {
  if (!parsed.value) return [];
  const sid = scenario.activeScenarioId.value ?? "preview";
  const existingIds = new Set(workflows.workflows.value.map((w) => w.id));
  return materialiseWorkflows(parsed.value.workflows, sid, existingIds);
});

const oldSankey = computed(() =>
  buildSankey(workflows.workflows.value, accounts.accounts.value, tags.tags.value),
);
const newSankey = computed(() =>
  buildSankey(proposedWorkflows.value, accounts.accounts.value, tags.tags.value),
);

const acctList = computed(() =>
  accounts.accounts.value.filter((a) => !a.archived),
);

const oldProjection = computed(() => {
  if (!parsed.value) return null;
  return runProjection({
    horizonMonths: previewHorizon.value,
    accounts: acctList.value,
    workflows: workflows.workflows.value,
    transactions: transactions.transactions.value,
    rng: () => 0.5,
  });
});

const newProjection = computed(() => {
  if (!parsed.value) return null;
  const sid = scenario.activeScenarioId.value ?? "preview";
  const ts = new Date().toISOString();
  const proposedTxs = parsed.value.transactions.map((tx, i) => ({
    id: `tmp-tx-${i}`,
    scenarioId: sid,
    date: tx.date,
    kind: tx.kind,
    fromAccountId: tx.fromAccountId,
    toAccountId: tx.toAccountId,
    amountCents: tx.amountCents,
    tagIds: tx.tagIds,
    label: tx.label,
    note: tx.note,
    createdAt: ts,
    updatedAt: ts,
  }));
  return runProjection({
    horizonMonths: previewHorizon.value,
    accounts: acctList.value,
    workflows: proposedWorkflows.value,
    transactions: proposedTxs,
    rng: () => 0.5,
  });
});

const curveMonths = computed(() =>
  oldProjection.value?.snapshots.map((s) => s.month) ?? [],
);
const oldCurve = computed(() => {
  const r = oldProjection.value;
  if (!r) return [];
  return totalSeriesByMode(r.snapshots, accounts.accounts.value, wealth.mode.value);
});
const newCurve = computed(() => {
  const r = newProjection.value;
  if (!r) return [];
  return totalSeriesByMode(r.snapshots, accounts.accounts.value, wealth.mode.value);
});

const oldEnd = computed(() =>
  oldCurve.value.length ? oldCurve.value[oldCurve.value.length - 1] : 0,
);
const newEnd = computed(() =>
  newCurve.value.length ? newCurve.value[newCurve.value.length - 1] : 0,
);
const curveDelta = computed<number | null>(() => {
  if (oldCurve.value.length === 0 || newCurve.value.length === 0) return null;
  return newEnd.value - oldEnd.value;
});

async function onApply() {
  if (!parsed.value) return;
  applying.value = true;
  try {
    const sid = scenario.activeScenarioId.value;
    if (!sid) throw new Error(t("yamlImport.noActiveScenario"));

    const d = db();
    await d.transaction("rw", [d.workflows, d.transactions], async () => {
      const existingWfs = await d.workflows
        .where("scenarioId")
        .equals(sid)
        .toArray();
      const existingTxs = await d.transactions
        .where("scenarioId")
        .equals(sid)
        .toArray();
      if (existingWfs.length)
        await d.workflows.bulkDelete(existingWfs.map((w) => w.id));
      if (existingTxs.length)
        await d.transactions.bulkDelete(existingTxs.map((tx) => tx.id));

      const idMap = new Map<string, string>();
      for (const w of parsed.value!.workflows) {
        const isExistingId = workflows.workflows.value.some(
          (x) => x.id === w.yamlId,
        );
        idMap.set(w.yamlId, isExistingId ? w.yamlId : newId("wf"));
      }

      const ts = new Date().toISOString();
      const sortedByParentFirst = topoSort(parsed.value!.workflows);
      for (let i = 0; i < sortedByParentFirst.length; i++) {
        const w = sortedByParentFirst[i];
        let schedule: Schedule = w.schedule;
        if (schedule.type === "TRIGGERED_BY") {
          const yamlParent = (schedule as { workflowId: string }).workflowId;
          const dbParent = idMap.get(yamlParent);
          if (!dbParent) {
            throw new Error(
              t("yamlImport.triggerParentMissing", {
                name: w.name,
                parentId: yamlParent,
              }),
            );
          }
          schedule = { ...schedule, workflowId: dbParent };
        }
        const finalNotes = w.rationale
          ? `${t("yamlImport.aiRationaleTag")} ${w.rationale}${w.notes ? `\n\n${w.notes}` : ""}`
          : w.notes;
        await d.workflows.add(
          toPlain({
            id: idMap.get(w.yamlId)!,
            scenarioId: sid,
            name: w.name,
            enabled: w.enabled,
            kind: w.kind,
            schedule,
            amount: w.amount,
            fromAccountId: w.fromAccountId,
            toAccountId: w.toAccountId,
            tagIds: w.tagIds,
            startDate: w.startDate,
            endDate: w.endDate,
            redirectAfterCleared: w.redirectAfterCleared,
            volatility: w.volatility,
            probability: w.probability,
            notes: finalNotes,
            order: i,
            createdAt: ts,
            updatedAt: ts,
          }),
        );
      }

      for (const tx of parsed.value!.transactions) {
        await d.transactions.add(
          toPlain({
            id: newId("tx"),
            scenarioId: sid,
            date: tx.date,
            kind: tx.kind,
            fromAccountId: tx.fromAccountId,
            toAccountId: tx.toAccountId,
            amountCents: tx.amountCents,
            tagIds: tx.tagIds,
            label: tx.label,
            note: tx.note,
            createdAt: ts,
            updatedAt: ts,
          }),
        );
      }
    });

    await Promise.all([workflows.refresh(), transactions.refresh()]);
    const summary = diff.value;
    toast.add({
      severity: "success",
      summary: t("yamlImport.toastApplied"),
      detail: t("yamlImport.toastDetail", {
        added: summary.added.length,
        modified: summary.modified.length,
        removed: summary.removed.length,
      }),
      life: 2400,
    });
    emit("applied");
    emit("update:visible", false);
  } catch (e) {
    error.value = (e as Error).message;
    parsed.value = null;
  } finally {
    applying.value = false;
  }
}

function topoSort(list: WorkflowParseResult[]): WorkflowParseResult[] {
  const byYamlId = new Map(list.map((w) => [w.yamlId, w]));
  const result: WorkflowParseResult[] = [];
  const visited = new Set<string>();
  function visit(w: WorkflowParseResult) {
    if (visited.has(w.yamlId)) return;
    visited.add(w.yamlId);
    if (w.schedule.type === "TRIGGERED_BY") {
      const parentYamlId = (w.schedule as { workflowId: string }).workflowId;
      const parent = byYamlId.get(parentYamlId);
      if (parent) visit(parent);
    }
    result.push(w);
  }
  for (const w of list) visit(w);
  return result;
}
</script>
