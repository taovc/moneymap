<template>
  <ClientOnly>
    <div class="space-y-4 pt-2 md:space-y-5">
      <PageGuideBanner
        page-key="export"
        :icon="Share2"
        :title="$t('export.banner.title')"
        :body="$t('export.banner.body')"
      />

      <!-- ─── Top: AI 闭环优化 (YAML loop) ─── -->
      <section class="mcs-card p-4 md:p-6">
        <div class="flex items-start gap-3">
          <div
            class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/5"
          >
            <Repeat2 :size="16" :stroke-width="1.75" class="text-mcs-text" />
          </div>
          <div class="flex-1">
            <div class="text-[15px] font-semibold tracking-tight">
              {{ $t("export.loop.title") }}
            </div>
            <div class="mt-0.5 text-[12px] leading-relaxed text-mcs-text-3">
              {{ $t("export.loop.subtitle") }}
            </div>
          </div>
        </div>

        <div class="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <button
            type="button"
            class="mcs-pill mcs-pill-primary justify-center"
            :disabled="!hasData"
            :class="!hasData && 'opacity-50'"
            :title="$t('export.loop.copyTooltip')"
            @click="onCopyPrompt"
          >
            <component
              :is="copiedPrompt ? Check : Sparkles"
              :size="13"
              :stroke-width="2.5"
            />
            {{
              copiedPrompt
                ? $t("export.loop.copiedPrompt")
                : $t("export.loop.copyPrompt")
            }}
          </button>
          <button
            type="button"
            class="mcs-pill justify-center"
            @click="importVisible = true"
          >
            <ClipboardPaste :size="13" :stroke-width="2.5" />
            {{ $t("export.loop.applyReply") }}
          </button>
        </div>
        <div
          v-if="!hasData"
          class="mt-3 rounded-mcs bg-white/[.02] px-3 py-2 text-[11.5px] text-mcs-text-3"
        >
          {{ $t("export.loop.noData") }}
        </div>
        <div
          v-else-if="question.trim()"
          class="mt-3 rounded-mcs border border-mcs-positive/30 bg-mcs-positive/[.06] px-3 py-2 text-[11.5px] text-mcs-positive"
        >
          {{ $t("export.loop.questionPlugged") }}
        </div>
        <div
          v-else
          class="mt-3 rounded-mcs bg-white/[.02] px-3 py-2 text-[11.5px] text-mcs-text-3"
        >
          {{ $t("export.loop.questionHint") }}
        </div>
      </section>

      <!-- ─── Existing markdown export (two columns) ─── -->
      <div class="grid grid-cols-1 gap-4 md:gap-5 lg:grid-cols-[380px_1fr]">
      <!-- ─── Left: controls ─── -->
      <section class="mcs-card p-4 md:p-6">
        <div class="mb-5 flex items-center gap-3">
          <div
            class="flex h-9 w-9 items-center justify-center rounded-full bg-white/5"
          >
            <Sparkles :size="16" :stroke-width="1.75" class="text-mcs-text" />
          </div>
          <div>
            <div class="text-[15px] font-semibold tracking-tight">
              {{ $t("export.md.title") }}
            </div>
            <div class="text-[12px] text-mcs-text-3">
              {{ $t("export.md.subtitle") }}
            </div>
          </div>
        </div>

        <!-- Section toggles -->
        <div class="mb-5">
          <div class="mcs-label mb-2">{{ $t("export.md.sectionsLabel") }}</div>
          <div class="flex flex-col gap-1.5">
            <template v-for="s in ALL_SECTIONS" :key="s">
              <label
                class="flex cursor-pointer items-center justify-between rounded-mcs px-3 py-2 transition hover:bg-white/[.04]"
              >
                <span class="text-[13px] text-mcs-text">
                  {{ SECTION_LABELS[s] }}
                </span>
                <ToggleSwitch v-model="sections[s]" />
              </label>
              <div
                v-if="s === 'transactions' && sections.transactions"
                class="-mt-0.5 flex flex-col gap-2 rounded-mcs bg-white/[.02] px-3 py-2 pl-6"
              >
                <span class="text-[11.5px] text-mcs-text-3">
                  {{ $t("export.md.transactionLimit") }}
                </span>
                <InputNumber
                  v-model="transactionLimit"
                  :min="0"
                  :max="200"
                  :step="10"
                  fluid
                  class="w-full"
                />
              </div>
              <div
                v-if="s === 'projection' && sections.projection"
                class="-mt-0.5 flex flex-col gap-2 rounded-mcs bg-white/[.02] px-3 py-2 pl-6"
              >
                <span class="text-[11.5px] text-mcs-text-3">
                  {{ $t("export.md.horizonLabel") }}
                </span>
                <HorizonSelector
                  :model-value="projection.horizonMonths.value"
                  :presets="EXPORT_HORIZON_PRESETS"
                  @update:model-value="projection.setHorizon($event)"
                />
              </div>
            </template>
          </div>
        </div>

        <!-- Question -->
        <div class="mb-1" v-if="sections.question">
          <div class="mcs-label mb-2">{{ $t("export.md.questionLabel") }}</div>
          <Textarea
            v-model="question"
            rows="4"
            fluid
            :placeholder="$t('export.md.questionPlaceholder')"
            class="w-full"
          />
        </div>
      </section>

      <!-- ─── Right: preview ─── -->
      <section class="mcs-card flex flex-col p-0">
        <div class="flex items-center justify-between border-b border-mcs-stroke px-6 py-4">
          <div>
            <div class="text-[14px] font-semibold tracking-tight">
              {{ $t("export.md.preview") }}
            </div>
            <div class="text-[11px] text-mcs-text-3">
              {{
                $t("export.md.previewMeta", {
                  chars: markdown.length,
                  tokens: tokenEstimate,
                })
              }}
            </div>
          </div>
          <div class="flex items-center gap-2">
            <button
              type="button"
              class="mcs-pill"
              @click="onDownload"
            >
              <Download :size="13" :stroke-width="2" />
              {{ $t("export.md.downloadMd") }}
            </button>
            <button
              type="button"
              class="mcs-pill mcs-pill-primary"
              @click="onCopy"
            >
              <component
                :is="copied ? Check : Copy"
                :size="13"
                :stroke-width="2.5"
              />
              {{ copied ? $t("export.md.copied") : $t("export.md.copy") }}
            </button>
          </div>
        </div>

        <pre
          class="flex-1 overflow-auto whitespace-pre-wrap break-words p-6 text-[12.5px] leading-relaxed text-mcs-text-2"
          style="font-family: var(--font-mono);"
        >{{ markdown || emptyHint }}</pre>
      </section>
      </div>

      <WorkflowYamlImport
        v-model:visible="importVisible"
        @applied="onImportApplied"
      />
    </div>
  </ClientOnly>
</template>

<script setup lang="ts">
import {
  Check,
  ClipboardPaste,
  Copy,
  Download,
  Repeat2,
  Share2,
  Sparkles,
} from "lucide-vue-next";
import InputNumber from "@/volt/InputNumber.vue";
import PageGuideBanner from "~/modules/ui/components/PageGuideBanner.vue";
import Textarea from "@/volt/Textarea.vue";
import ToggleSwitch from "@/volt/ToggleSwitch.vue";
import HorizonSelector from "~/modules/ui/components/HorizonSelector.vue";
import WorkflowYamlImport from "~/modules/export/components/WorkflowYamlImport.vue";
import {
  ALL_SECTIONS,
  SECTION_LABELS,
  buildMarkdown,
  type ExportSection,
} from "~/utils/markdown-export";
import { serializeScenarioYaml } from "~/utils/scenario-yaml";
import { buildOptimisePrompt } from "~/utils/ai-prompts";

const { t } = useI18n();
useHead({
  title: t("export.head.title"),
  meta: [{ name: "description", content: t("export.head.description") }],
});

const EXPORT_HORIZON_PRESETS = computed(() => [
  { months: 12, label: t("export.horizonPresets.1y") },
  { months: 36, label: t("export.horizonPresets.3y") },
  { months: 120, label: t("export.horizonPresets.10y") },
  { months: 180, label: t("export.horizonPresets.15y") },
]);

const sections = reactive<Record<ExportSection, boolean>>({
  profile: true,
  accounts: true,
  workflows: true,
  transactions: false,
  projection: true,
  tagBreakdown: true,
  question: true,
});

const question = ref("");
const transactionLimit = ref<number>(20);

const accounts = useAccounts();
const cards = useCards();
const workflows = useWorkflows();
const transactions = useTransactions();
const tags = useTags();
const profile = useProfile();
const projection = useProjection();
const wealth = useWealthMode();
const scenarioStore = useScenario();

onMounted(async () => {
  await Promise.all([
    cards.refresh(),
    accounts.refresh(),
    tags.refresh(),
    workflows.refresh(),
    transactions.refresh(),
    profile.refresh(),
  ]);
});

const markdown = computed(() => {
  return buildMarkdown(
    {
      profile: profile.profile.value,
      cards: cards.cards.value,
      accounts: accounts.accounts.value,
      workflows: workflows.workflows.value,
      transactions: transactions.transactions.value,
      tags: tags.tags.value,
      projection: projection.result.value,
      wealthMode: wealth.mode.value,
      question: question.value,
      transactionLimit: transactionLimit.value,
    },
    { sections },
  );
});

const tokenEstimate = computed(() =>
  Math.round(markdown.value.length / 4).toLocaleString(),
);

const emptyHint = computed(() => {
  if (accounts.accounts.value.length === 0) {
    return t("export.md.emptyHint");
  }
  return "";
});

const copied = ref(false);
async function onCopy() {
  if (!markdown.value) return;
  try {
    await navigator.clipboard.writeText(markdown.value);
    copied.value = true;
    setTimeout(() => (copied.value = false), 1800);
  } catch {
    alert(t("export.md.copyError"));
  }
}

const importVisible = ref(false);
const copiedPrompt = ref(false);

const hasData = computed(
  () =>
    workflows.workflows.value.length > 0 ||
    transactions.transactions.value.length > 0 ||
    accounts.accounts.value.length > 0,
);

function buildYaml(): string {
  const sc = scenarioStore.activeScenario.value;
  return serializeScenarioYaml({
    scenarioName: sc?.name ?? "scenario",
    isRealScenario: sc?.isReal ?? false,
    profile: profile.profile.value,
    wealthMode: wealth.mode.value,
    horizonMonths: projection.horizonMonths.value,
    cards: cards.cards.value,
    accounts: accounts.accounts.value,
    tags: tags.tags.value,
    workflows: workflows.workflows.value,
    transactions: transactions.transactions.value,
  });
}

async function onCopyPrompt() {
  if (!hasData.value) return;
  try {
    await navigator.clipboard.writeText(
      buildOptimisePrompt(buildYaml(), { question: question.value }),
    );
    copiedPrompt.value = true;
    setTimeout(() => (copiedPrompt.value = false), 1800);
  } catch {
    alert(t("export.md.copyError2"));
  }
}

async function onImportApplied() {
  await Promise.all([workflows.refresh(), transactions.refresh()]);
}

function onDownload() {
  if (!markdown.value) return;
  const blob = new Blob([markdown.value], { type: "text/markdown" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
  link.href = url;
  link.download = `mon-compte-${stamp}.md`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
</script>
