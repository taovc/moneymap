<template>
  <Drawer
    :visible="visible"
    position="right"
    :modal="true"
    :dismissable="true"
    size="wide"
    class="!bg-mcs-card-2 !text-mcs-text"
    @update:visible="emit('update:visible', $event)"
  >
    <template #header>
      <div class="flex items-center gap-3">
        <div
          class="flex h-9 w-9 items-center justify-center rounded-full bg-white/5"
        >
          <Sparkles :size="16" :stroke-width="1.75" class="text-mcs-text" />
        </div>
        <div>
          <div class="text-[15px] font-semibold tracking-tight">
            {{ isEdit ? $t("flowTemplate.editTitle") : $t("flowTemplate.newTitle") }}
          </div>
          <div class="text-[12px] text-mcs-text-3">
            {{ isEdit ? $t("flowTemplate.editSub") : $t("flowTemplate.newSub") }}
          </div>
        </div>
      </div>
    </template>

    <div class="grid grid-cols-1 gap-4 px-1 pt-2 md:gap-5 lg:grid-cols-[340px_1fr]">
      <!-- ── Parent ── -->
      <section class="rounded-mcs bg-white/[.03] p-4 lg:sticky lg:top-0 lg:self-start">
        <div class="mb-3 flex items-center justify-between">
          <div class="flex items-center gap-2">
            <component
              :is="parentKindIcon"
              :size="14"
              :stroke-width="1.75"
              :style="{ color: parentKindColor }"
            />
            <span class="text-[13px] font-semibold tracking-tight">
              {{ $t("flowTemplate.parentTitle") }}
            </span>
          </div>
          <div class="flex items-center gap-1 rounded-full bg-white/[.04] p-0.5">
            <button
              v-for="opt in PARENT_KIND_OPTIONS"
              :key="opt.value"
              type="button"
              class="whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-medium tracking-tight transition"
              :class="
                form.parentKind === opt.value
                  ? 'bg-white/[.12] text-mcs-text'
                  : 'text-mcs-text-2 hover:text-mcs-text'
              "
              @click="setParentKind(opt.value)"
            >
              {{ opt.label }}
            </button>
          </div>
        </div>

        <div class="space-y-3">
          <div>
            <label class="mcs-label mb-2 block">{{ $t("flowTemplate.name") }}</label>
            <InputText
              v-model="form.parentName"
              fluid
              :placeholder="$t('flowTemplate.namePlaceholder')"
            />
          </div>

          <div>
            <label class="mcs-label mb-2 block">
              {{ $t("flowTemplate.monthlyAmount") }}
              <span class="text-mcs-warning">*</span>
            </label>
            <MoneyInput
              v-model="form.parentAmount"
              prefix="€"
              :placeholder="$t('flowTemplate.monthlyAmountPlaceholder')"
            />
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="mcs-label mb-2 block">{{ $t("flowTemplate.dayOfMonth") }}</label>
              <InputNumber
                v-model="form.parentDay"
                :min="1"
                :max="31"
                fluid
                :suffix="$t('flowTemplate.daySuffix')"
              />
            </div>
            <div>
              <label class="mcs-label mb-2 block">{{ $t("flowTemplate.startDate") }}</label>
              <DateInput v-model="form.startDate" />
            </div>
          </div>

          <div v-if="form.parentKind !== 'INCOME'">
            <label class="mcs-label mb-2 block">
              {{ $t("flowTemplate.fromAccount") }}
              <span class="text-mcs-warning">*</span>
            </label>
            <AccountSelect
              v-model="form.parentFromAccountId"
              :placeholder="$t('flowTemplate.fromAccountPlaceholder')"
            />
          </div>
          <div v-if="form.parentKind !== 'EXPENSE'">
            <label class="mcs-label mb-2 block">
              {{
                form.parentKind === "INCOME"
                  ? $t("flowTemplate.toIncomeAccount")
                  : $t("flowTemplate.toAccount")
              }}
              <span class="text-mcs-warning">*</span>
            </label>
            <AccountSelect
              v-model="form.parentToAccountId"
              :placeholder="$t('flowTemplate.toAccountPlaceholder')"
            />
          </div>

          <UncertaintyControls
            :model-value="{
              volatilityPercent: form.parentVolatilityPercent,
              probabilityPercent: form.parentProbabilityPercent,
            }"
            @update:model-value="
              form.parentVolatilityPercent = $event.volatilityPercent;
              form.parentProbabilityPercent = $event.probabilityPercent;
            "
          />
        </div>
      </section>

      <!-- ── Right column: splits + preview ── -->
      <div class="flex flex-col gap-5">
      <section class="rounded-mcs bg-white/[.03] p-4">
        <div class="mb-3 flex items-center justify-between">
          <div class="flex items-center gap-2">
            <Split
              :size="14"
              :stroke-width="1.75"
              class="text-mcs-tone-sky"
            />
            <span class="text-[13px] font-semibold tracking-tight">
              {{ $t("flowTemplate.splitsTitle", { count: form.splits.length }) }}
            </span>
          </div>
          <div
            class="flex items-center gap-1 text-[11px]"
            :title="percentTotalTooltip"
          >
            <span
              class="mcs-label"
              :class="
                percentTotal > 100
                  ? 'text-mcs-danger'
                  : percentTotal === 100
                    ? 'text-mcs-positive'
                    : 'text-mcs-text-3'
              "
            >
              {{
                $t("flowTemplate.percentTotalLabel", {
                  pct: percentTotal.toFixed(0),
                })
              }}
            </span>
            <span v-if="fixedTotalCents > 0" class="text-mcs-text-3">
              {{
                $t("flowTemplate.fixedTotal", {
                  amount: formatMoney(fixedTotalCents),
                })
              }}
            </span>
          </div>
        </div>

        <div class="space-y-3">
          <div
            v-for="(split, i) in form.splits"
            :key="split.localKey"
            class="rounded-mcs border border-mcs-stroke bg-white/[.02] p-3"
          >
            <div class="mb-2 flex items-center justify-between">
              <span class="mcs-label">
                {{ $t("flowTemplate.splitNumber", { n: i + 1 }) }}
              </span>
              <button
                type="button"
                class="flex h-6 w-6 items-center justify-center rounded-full text-mcs-text-3 hover:bg-mcs-danger/15 hover:text-mcs-danger"
                @click="removeSplit(i)"
              >
                <X :size="11" :stroke-width="2" />
              </button>
            </div>

            <div class="space-y-2.5">
              <!-- Mode toggle: percent vs fixed -->
              <div>
                <label class="mcs-label mb-1.5 block text-[10px]">
                  {{ $t("flowTemplate.amountModeLabel") }}
                </label>
                <div class="flex items-center gap-1 rounded-full bg-white/[.04] p-0.5">
                  <button
                    type="button"
                    class="flex-1 whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-medium tracking-tight transition"
                    :class="
                      split.mode === 'percent'
                        ? 'bg-white/[.12] text-mcs-text'
                        : 'text-mcs-text-2 hover:text-mcs-text'
                    "
                    @click="split.mode = 'percent'"
                  >
                    {{ $t("flowTemplate.amountModePercent") }}
                  </button>
                  <button
                    type="button"
                    class="flex-1 whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-medium tracking-tight transition"
                    :class="
                      split.mode === 'fixed'
                        ? 'bg-white/[.12] text-mcs-text'
                        : 'text-mcs-text-2 hover:text-mcs-text'
                    "
                    @click="split.mode = 'fixed'"
                  >
                    {{ $t("flowTemplate.amountModeFixed") }}
                  </button>
                </div>
              </div>

              <div class="grid grid-cols-2 gap-2">
                <div v-if="split.mode === 'percent'">
                  <label class="mcs-label mb-1.5 block text-[10px]">
                    {{ $t("flowTemplate.ratioLabel") }}
                  </label>
                  <InputNumber
                    :model-value="split.ratio"
                    :min="0"
                    :max="100"
                    :min-fraction-digits="0"
                    :max-fraction-digits="2"
                    suffix="%"
                    fluid
                    @update:model-value="
                      (v: number | undefined) => (split.ratio = v ?? 0)
                    "
                  />
                </div>
                <div v-else>
                  <label class="mcs-label mb-1.5 block text-[10px]">
                    {{ $t("flowTemplate.amountLabel") }}
                  </label>
                  <MoneyInput
                    v-model="split.fixedAmount"
                    prefix="€"
                    placeholder="0"
                  />
                </div>
                <div>
                  <label class="mcs-label mb-1.5 block text-[10px]">
                    {{ $t("flowTemplate.splitNameLabel") }}
                  </label>
                  <InputText
                    v-model="split.name"
                    fluid
                    :placeholder="$t('flowTemplate.splitNamePlaceholder')"
                  />
                </div>
              </div>

              <button
                v-if="parentAmountCents > 0"
                type="button"
                class="flex w-full items-center justify-center gap-1.5 rounded-mcs bg-white/[.04] px-2 py-1.5 text-[10.5px] font-medium text-mcs-text-2 transition hover:bg-white/[.08] hover:text-mcs-text disabled:cursor-not-allowed disabled:opacity-40"
                :disabled="remainingCentsFor(i) <= 0"
                :title="
                  remainingCentsFor(i) <= 0
                    ? $t('flowTemplate.useRemainderTooltipDone')
                    : $t('flowTemplate.useRemainderTooltipOk')
                "
                @click="useRemainder(i)"
              >
                <Calculator :size="11" :stroke-width="1.75" />
                <span>{{ $t("flowTemplate.useRemainderLabel") }}</span>
                <span class="mcs-num text-mcs-text">
                  {{ formatMoney(remainingCentsFor(i)) }}
                </span>
              </button>

              <div>
                <label class="mcs-label mb-1.5 block text-[10px]">
                  {{ $t("flowTemplate.splitTargetLabel") }}
                </label>
                <AccountSelect
                  v-if="!split.toExternal"
                  v-model="split.toAccountId"
                  :exclude-ids="splitExcludeIds"
                  :placeholder="$t('flowTemplate.splitTargetPlaceholder')"
                />
                <div
                  v-else
                  class="flex items-center gap-2 rounded-mcs border border-dashed border-mcs-stroke-2 px-3 py-2 text-[12px] text-mcs-text-2"
                >
                  <ArrowUpRight :size="13" :stroke-width="1.75" />
                  {{ $t("flowTemplate.splitExternalLabel") }}
                </div>
                <label
                  class="mt-1.5 flex cursor-pointer items-center gap-1.5 text-[10.5px] text-mcs-text-3 hover:text-mcs-text-2"
                >
                  <input
                    type="checkbox"
                    :checked="split.toExternal"
                    class="h-3 w-3 cursor-pointer accent-mcs-text"
                    @change="onToggleSplitExternal(split, $event)"
                  />
                  {{ $t("flowTemplate.splitExternalCheckbox") }}
                </label>
              </div>

              <div>
                <label class="mcs-label mb-1.5 block text-[10px]">
                  {{ $t("flowTemplate.splitTagsLabel") }}
                </label>
                <TagPicker v-model="split.tagIds" />
              </div>

              <UncertaintyControls
                :model-value="{
                  volatilityPercent: split.volatilityPercent,
                  probabilityPercent: split.probabilityPercent,
                }"
                @update:model-value="
                  split.volatilityPercent = $event.volatilityPercent;
                  split.probabilityPercent = $event.probabilityPercent;
                "
              />

              <div
                class="rounded-mcs bg-white/[.03] px-2.5 py-1.5 text-[10.5px] text-mcs-text-3"
              >
                {{ $t("flowTemplate.estimateMonthly") }}
                <span class="mcs-num text-mcs-text-2">
                  {{ formatMoney(estimateForSplit(split)) }}
                </span>
                <span v-if="split.mode === 'fixed' && parentAmountCents > 0">
                  {{
                    $t("flowTemplate.estimateOfParent", {
                      pct: ((split.fixedAmount ?? 0) * 100 / (form.parentAmount ?? 1)).toFixed(0),
                    })
                  }}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            class="flex w-full items-center justify-center gap-1.5 rounded-mcs border border-dashed border-mcs-stroke-2 px-3 py-2.5 text-[12px] font-medium text-mcs-text-2 transition hover:border-white/30 hover:text-mcs-text"
            @click="addSplit"
          >
            <Plus :size="12" :stroke-width="2" />
            {{ $t("flowTemplate.addSplit") }}
          </button>
        </div>
      </section>

      <!-- ── Preview ── -->
      <section class="rounded-mcs bg-white/[.03] p-4 text-[12.5px]">
        <div class="mcs-label mb-2">
          {{
            isEdit
              ? $t("flowTemplate.previewWillUpdate")
              : $t("flowTemplate.previewWillCreate")
          }}
        </div>
        <ul class="space-y-1 text-mcs-text-2">
          <li class="flex items-center gap-2">
            <span :style="{ color: parentKindColor }">{{
              parentKindArrow
            }}</span>
            <span class="text-mcs-text">{{
              form.parentName || $t("flowTemplate.previewParentUnnamed")
            }}</span>
            <span class="text-mcs-text-3">
              {{
                $t("flowTemplate.previewMonthlyDay", { day: form.parentDay })
              }}
              {{ parentKindLabel }}
              <span class="mcs-num text-mcs-text">
                {{ formatMoney(parentAmountCents) }}
              </span>
            </span>
          </li>
          <li
            v-for="(split, i) in form.splits"
            :key="split.localKey"
            class="flex items-center gap-2"
          >
            <span class="text-mcs-tone-sky">→</span>
            <span class="text-mcs-text">
              {{
                split.name ||
                $t("flowTemplate.splitNumber", { n: i + 1 })
              }}
            </span>
            <span class="text-mcs-text-3">
              {{ $t("flowTemplate.previewSplitTriggered") }}
              <template v-if="split.mode === 'percent'">
                {{
                  $t("flowTemplate.previewPercentLine", {
                    pct: split.ratio ?? 0,
                  })
                }}
              </template>
              <template v-else>
                {{
                  $t("flowTemplate.previewFixedLine", {
                    amount: formatMoney(((split.fixedAmount ?? 0) * 100) | 0),
                  })
                }}
              </template>
              ≈
              <span class="mcs-num">
                {{ formatMoney(estimateForSplit(split)) }}
              </span>
            </span>
          </li>
        </ul>
      </section>
      </div>
    </div>

    <template #footer>
      <div class="flex items-center justify-between gap-3">
        <button
          v-if="isEdit"
          type="button"
          class="rounded-mcs-pill bg-mcs-danger-soft px-4 py-2 text-[13px] font-medium text-mcs-danger transition hover:bg-mcs-danger/20"
          @click="confirmDeleteVisible = true"
        >
          <Trash2 :size="13" :stroke-width="2" class="inline -mt-px mr-1" />
          {{ $t("flowTemplate.deleteGroup") }}
        </button>
        <div class="ml-auto flex items-center gap-2">
          <button class="mcs-pill" type="button" @click="close">
            {{ $t("common.cancel") }}
          </button>
          <button
            class="mcs-pill mcs-pill-primary"
            type="button"
            :disabled="!canSave"
            @click="onApply"
          >
            <Check :size="13" :stroke-width="2.5" />
            {{
              isEdit
                ? $t("flowTemplate.applyButtonSave")
                : $t("flowTemplate.applyButtonCreate", {
                    count: 1 + form.splits.length,
                  })
            }}
          </button>
        </div>
      </div>
    </template>
  </Drawer>

  <ConfirmDialog
    v-model:visible="confirmDeleteVisible"
    :title="$t('flowTemplate.removeGroupTitle')"
    :message="
      $t('flowTemplate.removeGroupMessage', {
        name: form.parentName,
        count: form.splits.length,
      })
    "
    :confirm-label="$t('flowTemplate.removeConfirm')"
    :cancel-label="$t('flowTemplate.removeKeep')"
    variant="danger"
    @confirm="onDeleteGroup"
  />
</template>

<script setup lang="ts">
import {
  ArrowDownLeft,
  ArrowRightLeft,
  ArrowUpRight,
  Calculator,
  Check,
  Plus,
  Sparkles,
  Split,
  Trash2,
  X,
} from "lucide-vue-next";
import Drawer from "@/volt/Drawer.vue";
import InputText from "@/volt/InputText.vue";
import InputNumber from "@/volt/InputNumber.vue";
import AccountSelect from "~/modules/accounts/components/AccountSelect.vue";
import DateInput from "~/modules/ui/components/DateInput.vue";
import MoneyInput from "~/modules/ui/components/MoneyInput.vue";
import ConfirmDialog from "~/modules/ui/components/ConfirmDialog.vue";
import TagPicker from "~/modules/tags/components/TagPicker.vue";
import UncertaintyControls from "./UncertaintyControls.vue";
import type { TransactionKind, Workflow } from "~/types/types";
import { centsToEur, eurToCents, formatMoney } from "~/utils/money";

type SplitMode = "percent" | "fixed";
type ParentKind = TransactionKind;

const { t } = useI18n();

const PARENT_KIND_OPTIONS = computed<{ value: ParentKind; label: string }[]>(() => [
  { value: "INCOME", label: t("flowTemplate.kindIncome") },
  { value: "EXPENSE", label: t("flowTemplate.kindExpense") },
  { value: "TRANSFER", label: t("flowTemplate.kindTransfer") },
]);

const props = defineProps<{
  visible: boolean;
  parentWf?: Workflow | null;
}>();

const emit = defineEmits<{
  "update:visible": [v: boolean];
  saved: [];
}>();

const accounts = useAccounts();
const workflows = useWorkflows();

interface SplitRow {
  localKey: string;
  existingId: string | null;
  mode: SplitMode;
  ratio: number;
  fixedAmount: number | null;
  name: string;
  toAccountId: string | null;
  toExternal: boolean;
  tagIds: string[];
  volatilityPercent: number;
  probabilityPercent: number;
}

interface Form {
  parentExistingId: string | null;
  parentKind: ParentKind;
  parentName: string;
  parentAmount: number | null;
  parentDay: number;
  parentFromAccountId: string | null;
  parentToAccountId: string | null;
  parentVolatilityPercent: number;
  parentProbabilityPercent: number;
  startDate: string;
  splits: SplitRow[];
}

const isEdit = computed(() => !!props.parentWf);
const confirmDeleteVisible = ref(false);

let splitKeyCounter = 0;
const nextKey = () => `sp_${splitKeyCounter++}`;

function blankSplits(parentKind: ParentKind): SplitRow[] {
  if (parentKind !== "INCOME") return [];
  return [
    {
      localKey: nextKey(),
      existingId: null,
      mode: "percent",
      ratio: 30,
      fixedAmount: null,
      name: t("flowTemplate.splitDefaultSavings"),
      toAccountId: null,
      toExternal: false,
      tagIds: [],
      volatilityPercent: 0,
      probabilityPercent: 100,
    },
    {
      localKey: nextKey(),
      existingId: null,
      mode: "percent",
      ratio: 20,
      fixedAmount: null,
      name: t("flowTemplate.splitDefaultInvest"),
      toAccountId: null,
      toExternal: false,
      tagIds: [],
      volatilityPercent: 0,
      probabilityPercent: 100,
    },
  ];
}

function blank(): Form {
  return {
    parentExistingId: null,
    parentKind: "INCOME",
    parentName: t("flowTemplate.defaultParentName"),
    parentAmount: 0,
    parentDay: 1,
    parentFromAccountId: null,
    parentToAccountId: accounts.accounts.value[0]?.id ?? null,
    parentVolatilityPercent: 0,
    parentProbabilityPercent: 100,
    startDate: new Date().toISOString().slice(0, 10),
    splits: blankSplits("INCOME"),
  };
}

const form = ref<Form>(blank());

watch(
  () => [props.visible, props.parentWf] as const,
  ([v, parent]) => {
    if (!v) return;
    if (!parent) {
      form.value = blank();
      return;
    }
    form.value = hydrateFromExisting(parent);
  },
  { immediate: true },
);

function hydrateFromExisting(parent: Workflow): Form {
  const monthlyDay =
    parent.schedule.type === "MONTHLY" ? parent.schedule.dayOfMonth : 1;
  const amountEur =
    parent.amount.type === "FIXED" ? centsToEur(parent.amount.cents) : 0;

  const children = workflows.workflows.value.filter(
    (w) =>
      w.id !== parent.id &&
      w.schedule.type === "TRIGGERED_BY" &&
      w.schedule.workflowId === parent.id,
  );

  return {
    parentExistingId: parent.id,
    parentKind: parent.kind,
    parentName: parent.name,
    parentAmount: amountEur,
    parentDay: monthlyDay,
    parentFromAccountId: parent.fromAccountId ?? null,
    parentToAccountId: parent.toAccountId ?? null,
    parentVolatilityPercent:
      parent.volatility !== undefined
        ? +(parent.volatility * 100).toFixed(1)
        : 0,
    parentProbabilityPercent:
      parent.probability !== undefined
        ? +(parent.probability * 100).toFixed(1)
        : 100,
    startDate: parent.startDate,
    splits: children.map<SplitRow>((c) => {
      const isPercent =
        c.amount.type === "PERCENT" && c.amount.basis === "TRIGGER_AMOUNT";
      const isExternal = c.kind === "EXPENSE" && !c.toAccountId;
      return {
        localKey: nextKey(),
        existingId: c.id,
        mode: isPercent ? "percent" : "fixed",
        ratio: isPercent ? +(c.amount.ratio * 100).toFixed(4) : 0,
        fixedAmount:
          c.amount.type === "FIXED" ? centsToEur(c.amount.cents) : null,
        name: c.name,
        toAccountId: c.toAccountId ?? null,
        toExternal: isExternal,
        tagIds: [...c.tagIds],
        volatilityPercent:
          c.volatility !== undefined ? +(c.volatility * 100).toFixed(1) : 0,
        probabilityPercent:
          c.probability !== undefined
            ? +(c.probability * 100).toFixed(1)
            : 100,
      };
    }),
  };
}

const parentAmountCents = computed(() =>
  eurToCents(form.value.parentAmount ?? 0),
);

const splitExcludeIds = computed(() => {
  const ids: string[] = [];
  if (form.value.parentKind === "INCOME" && form.value.parentToAccountId) {
    ids.push(form.value.parentToAccountId);
  } else if (
    (form.value.parentKind === "EXPENSE" ||
      form.value.parentKind === "TRANSFER") &&
    form.value.parentFromAccountId
  ) {
    ids.push(form.value.parentFromAccountId);
  }
  return ids;
});

const percentTotal = computed(() =>
  form.value.splits
    .filter((s) => s.mode === "percent")
    .reduce((sum, s) => sum + (s.ratio ?? 0), 0),
);

const percentTotalTooltip = computed(() => {
  if (percentTotal.value === 100) return t("flowTemplate.percentTotalPerfect");
  if (percentTotal.value > 100) return t("flowTemplate.percentTotalOver");
  return t("flowTemplate.percentTotalUnder", {
    pct: (100 - percentTotal.value).toFixed(0),
  });
});

const fixedTotalCents = computed(() =>
  form.value.splits
    .filter((s) => s.mode === "fixed")
    .reduce((sum, s) => sum + eurToCents(s.fixedAmount ?? 0), 0),
);

function remainingCentsFor(idx: number): number {
  const parent = parentAmountCents.value;
  if (parent <= 0) return 0;
  let usedByOthers = 0;
  for (let i = 0; i < form.value.splits.length; i++) {
    if (i === idx) continue;
    usedByOthers += estimateForSplit(form.value.splits[i]);
  }
  return Math.max(0, parent - usedByOthers);
}

function useRemainder(idx: number) {
  const remaining = remainingCentsFor(idx);
  if (remaining <= 0) return;
  const split = form.value.splits[idx];
  split.mode = "fixed";
  split.fixedAmount = +(remaining / 100).toFixed(2);
}

function estimateForSplit(split: SplitRow): number {
  if (split.mode === "percent") {
    return Math.round((parentAmountCents.value * (split.ratio ?? 0)) / 100);
  }
  return eurToCents(split.fixedAmount ?? 0);
}

function setParentKind(k: ParentKind) {
  form.value.parentKind = k;
  if (k === "INCOME") {
    form.value.parentFromAccountId = null;
    if (!form.value.parentToAccountId) {
      form.value.parentToAccountId = accounts.accounts.value[0]?.id ?? null;
    }
  } else if (k === "EXPENSE") {
    form.value.parentToAccountId = null;
    if (!form.value.parentFromAccountId) {
      form.value.parentFromAccountId = accounts.accounts.value[0]?.id ?? null;
    }
  } else {
    if (!form.value.parentFromAccountId) {
      form.value.parentFromAccountId = accounts.accounts.value[0]?.id ?? null;
    }
  }
}

function addSplit() {
  form.value.splits.push({
    localKey: nextKey(),
    existingId: null,
    mode: "percent",
    ratio: 0,
    fixedAmount: null,
    name: "",
    toAccountId: null,
    toExternal: false,
    tagIds: [],
    volatilityPercent: 0,
    probabilityPercent: 100,
  });
}

function removeSplit(i: number) {
  form.value.splits.splice(i, 1);
}

function onToggleSplitExternal(split: SplitRow, ev: Event) {
  const checked = (ev.target as HTMLInputElement).checked;
  split.toExternal = checked;
  if (checked) {
    split.toAccountId = null;
  }
}

const canSave = computed(() => {
  if (!form.value.parentName.trim()) return false;
  if ((form.value.parentAmount ?? 0) <= 0) return false;
  if (form.value.parentKind !== "INCOME" && !form.value.parentFromAccountId) {
    return false;
  }
  if (form.value.parentKind !== "EXPENSE" && !form.value.parentToAccountId) {
    return false;
  }
  for (const s of form.value.splits) {
    if (!s.toExternal && !s.toAccountId) return false;
    if (s.mode === "percent" && (s.ratio ?? 0) <= 0) return false;
    if (s.mode === "fixed" && (s.fixedAmount ?? 0) <= 0) return false;
  }
  return true;
});

const parentKindIcon = computed(() => {
  if (form.value.parentKind === "INCOME") return ArrowDownLeft;
  if (form.value.parentKind === "EXPENSE") return ArrowUpRight;
  return ArrowRightLeft;
});

const parentKindColor = computed(() => {
  if (form.value.parentKind === "INCOME") return "var(--color-mcs-positive)";
  if (form.value.parentKind === "EXPENSE") return "var(--color-mcs-text)";
  return "var(--color-mcs-tone-sky)";
});

const parentKindArrow = computed(() => {
  if (form.value.parentKind === "INCOME") return "+";
  if (form.value.parentKind === "EXPENSE") return "−";
  return "↔";
});

const parentKindLabel = computed(() => {
  if (form.value.parentKind === "INCOME") return t("flowTemplate.kindIncome");
  if (form.value.parentKind === "EXPENSE") return t("flowTemplate.kindExpense");
  return t("flowTemplate.kindTransfer");
});

async function onApply() {
  if (!canSave.value) return;

  const parentPayload = {
    name: form.value.parentName,
    enabled: true,
    kind: form.value.parentKind,
    schedule: { type: "MONTHLY" as const, dayOfMonth: form.value.parentDay },
    amount: {
      type: "FIXED" as const,
      cents: parentAmountCents.value,
    },
    fromAccountId: form.value.parentFromAccountId ?? undefined,
    toAccountId: form.value.parentToAccountId ?? undefined,
    tagIds: [],
    startDate: form.value.startDate,
    volatility:
      form.value.parentVolatilityPercent > 0
        ? form.value.parentVolatilityPercent / 100
        : undefined,
    probability:
      form.value.parentProbabilityPercent < 100
        ? form.value.parentProbabilityPercent / 100
        : undefined,
  };

  let parentId: string;
  if (form.value.parentExistingId) {
    parentId = form.value.parentExistingId;
    await workflows.update(parentId, parentPayload);
  } else {
    const created = await workflows.create(parentPayload);
    parentId = created.id;
  }

  const childFromAccountId =
    form.value.parentKind === "INCOME"
      ? form.value.parentToAccountId!
      : form.value.parentFromAccountId!;

  const keepIds = new Set<string>();
  for (const split of form.value.splits) {
    const splitKind: TransactionKind = split.toExternal ? "EXPENSE" : "TRANSFER";
    const splitPayload = {
      name:
        split.name ||
        t("flowTemplate.splitFallbackName", { parent: form.value.parentName }),
      enabled: true,
      kind: splitKind,
      schedule: { type: "TRIGGERED_BY" as const, workflowId: parentId },
      amount:
        split.mode === "percent"
          ? {
              type: "PERCENT" as const,
              ratio: (split.ratio ?? 0) / 100,
              basis: "TRIGGER_AMOUNT" as const,
            }
          : {
              type: "FIXED" as const,
              cents: eurToCents(split.fixedAmount ?? 0),
            },
      fromAccountId: childFromAccountId,
      toAccountId: split.toExternal ? undefined : split.toAccountId!,
      tagIds: split.tagIds,
      startDate: form.value.startDate,
      volatility:
        split.volatilityPercent > 0
          ? split.volatilityPercent / 100
          : undefined,
      probability:
        split.probabilityPercent < 100
          ? split.probabilityPercent / 100
          : undefined,
    };

    if (split.existingId) {
      await workflows.update(split.existingId, splitPayload);
      keepIds.add(split.existingId);
    } else {
      const created = await workflows.create(splitPayload);
      keepIds.add(created.id);
    }
  }

  if (isEdit.value) {
    const oldChildren = workflows.workflows.value.filter(
      (w) =>
        w.id !== parentId &&
        w.schedule.type === "TRIGGERED_BY" &&
        w.schedule.workflowId === parentId,
    );
    for (const old of oldChildren) {
      if (!keepIds.has(old.id)) {
        await workflows.remove(old.id);
      }
    }
  }

  emit("saved");
  close();
}

async function onDeleteGroup() {
  if (!form.value.parentExistingId) return;
  const parentId = form.value.parentExistingId;
  const oldChildren = workflows.workflows.value.filter(
    (w) =>
      w.id !== parentId &&
      w.schedule.type === "TRIGGERED_BY" &&
      w.schedule.workflowId === parentId,
  );
  for (const old of oldChildren) {
    await workflows.remove(old.id);
  }
  await workflows.remove(parentId);
  emit("saved");
  close();
}

function close() {
  emit("update:visible", false);
}
</script>
