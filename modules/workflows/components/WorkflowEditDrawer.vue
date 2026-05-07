<template>
  <Drawer
    :visible="visible"
    position="right"
    :modal="true"
    :dismissable="true"
    class="!bg-mcs-card-2 !text-mcs-text"
    @update:visible="emit('update:visible', $event)"
  >
    <template #header>
      <div class="flex items-center gap-3">
        <div
          class="flex h-9 w-9 items-center justify-center rounded-full bg-white/5"
        >
          <Repeat2 :size="16" :stroke-width="1.75" class="text-mcs-text" />
        </div>
        <div>
          <div class="text-[15px] font-semibold tracking-tight">
            {{ isEdit ? $t("workflowEdit.editTitle") : $t("workflowEdit.newTitle") }}
          </div>
          <div class="text-[12px] text-mcs-text-3">
            {{ $t("workflowEdit.subtitle") }}
          </div>
        </div>
      </div>
    </template>

    <div class="flex flex-col gap-6 px-1 pt-2">
      <!-- Name -->
      <div>
        <label class="mcs-label mb-2 block">
          {{ $t("workflowEdit.name") }}
          <span class="text-mcs-warning">*</span>
        </label>
        <InputText
          v-model="form.name"
          fluid
          :placeholder="$t('workflowEdit.namePlaceholder')"
          class="w-full"
        />
      </div>

      <!-- ── 1. Type ── -->
      <div>
        <label class="mcs-label mb-2 block">{{ $t("workflowEdit.step1") }}</label>
        <div class="grid grid-cols-3 gap-2">
          <button
            v-for="opt in KIND_OPTIONS"
            :key="opt.value"
            type="button"
            class="flex flex-col items-center gap-1 rounded-mcs border px-3 py-3 transition"
            :class="
              form.kind === opt.value
                ? 'border-white/25 bg-white/[.06]'
                : 'border-mcs-stroke bg-white/[.02] hover:bg-white/[.04]'
            "
            @click="setKind(opt.value)"
          >
            <component
              :is="opt.icon"
              :size="16"
              :stroke-width="1.75"
              :style="{ color: opt.color }"
            />
            <span class="text-[12px] font-medium">{{ opt.label }}</span>
          </button>
        </div>
      </div>

      <!-- ── 2. Schedule ── -->
      <div>
        <label class="mcs-label mb-2 block">{{ $t("workflowEdit.step2") }}</label>
        <Select
          v-model="form.scheduleType"
          :options="SCHEDULE_TYPE_OPTIONS"
          option-label="label"
          option-value="value"
          fluid
          class="w-full"
          @update:model-value="onScheduleTypeChange"
        />

        <div v-if="form.scheduleType === 'MONTHLY'" class="mt-3">
          <label class="mcs-label mb-2 block">{{ $t("workflowEdit.dayOfMonth") }}</label>
          <InputNumber
            v-model="form.dayOfMonth"
            :min="1"
            :max="31"
            fluid
            :suffix="$t('workflowEdit.daySuffix')"
            class="w-32"
          />
        </div>

        <div v-if="form.scheduleType === 'QUARTERLY'" class="mt-3 grid grid-cols-2 gap-3">
          <div>
            <label class="mcs-label mb-2 block">{{ $t("workflowEdit.monthInQuarter") }}</label>
            <Select
              v-model="form.monthInQuarter"
              :options="MONTH_IN_QUARTER_OPTIONS"
              option-label="label"
              option-value="value"
              fluid
            />
          </div>
          <div>
            <label class="mcs-label mb-2 block">{{ $t("workflowEdit.dayOfMonth") }}</label>
            <InputNumber
              v-model="form.dayOfMonth"
              :min="1"
              :max="31"
              fluid
              :suffix="$t('workflowEdit.daySuffix')"
            />
          </div>
        </div>

        <div v-if="form.scheduleType === 'YEARLY'" class="mt-3 grid grid-cols-2 gap-3">
          <div>
            <label class="mcs-label mb-2 block">{{ $t("workflowEdit.yearlyMonth") }}</label>
            <InputNumber
              v-model="form.yearMonth"
              :min="1"
              :max="12"
              fluid
              :suffix="$t('workflowEdit.monthSuffix')"
            />
          </div>
          <div>
            <label class="mcs-label mb-2 block">{{ $t("workflowEdit.yearlyDay") }}</label>
            <InputNumber
              v-model="form.dayOfMonth"
              :min="1"
              :max="31"
              fluid
              :suffix="$t('workflowEdit.daySuffix')"
            />
          </div>
        </div>

        <div v-if="form.scheduleType === 'TRIGGERED_BY'" class="mt-3">
          <label class="mcs-label mb-2 block">{{ $t("workflowEdit.triggerSource") }}</label>
          <WorkflowSourceSelect
            v-model="form.triggerWorkflowId"
            :exclude-ids="props.wf ? [props.wf.id] : []"
          />
          <p class="mt-2 px-1 text-[10.5px] text-mcs-text-3">
            {{ $t("workflowEdit.triggerHint") }}
          </p>
        </div>
      </div>

      <!-- ── 3. Amount ── -->
      <div>
        <label class="mcs-label mb-2 block">{{ $t("workflowEdit.step3") }}</label>
        <div class="grid grid-cols-2 gap-2">
          <button
            type="button"
            class="rounded-mcs border px-3 py-2 text-[12px] font-medium transition"
            :class="
              form.amountType === 'FIXED'
                ? 'border-white/25 bg-white/[.06] text-mcs-text'
                : 'border-mcs-stroke bg-white/[.02] text-mcs-text-2 hover:bg-white/[.04]'
            "
            @click="form.amountType = 'FIXED'"
          >
            {{ $t("workflowEdit.amountFixed") }}
          </button>
          <button
            type="button"
            class="rounded-mcs border px-3 py-2 text-[12px] font-medium transition"
            :class="
              form.amountType === 'PERCENT'
                ? 'border-white/25 bg-white/[.06] text-mcs-text'
                : 'border-mcs-stroke bg-white/[.02] text-mcs-text-2 hover:bg-white/[.04]'
            "
            @click="form.amountType = 'PERCENT'"
          >
            {{ $t("workflowEdit.amountPercent") }}
          </button>
        </div>

        <div v-if="form.amountType === 'FIXED'" class="mt-3">
          <MoneyInput
            v-model="form.fixedAmount"
            prefix="€"
            :placeholder="$t('workflowEdit.amountFixedPlaceholder')"
          />
          <div class="mt-1 px-1 text-[10.5px] text-mcs-text-3">
            {{ $t("workflowEdit.amountFixedHint") }}
          </div>
        </div>

        <div v-if="form.amountType === 'PERCENT'" class="mt-3 space-y-3">
          <div>
            <label class="mcs-label mb-2 block">{{ $t("workflowEdit.percentLabel") }}</label>
            <InputNumber
              v-model="form.percentValue"
              :min-fraction-digits="0"
              :max-fraction-digits="2"
              :step="1"
              suffix="%"
              fluid
              class="w-full"
            />
          </div>
          <div>
            <label class="mcs-label mb-2 block">{{ $t("workflowEdit.percentBasis") }}</label>
            <Select
              v-model="form.percentBasis"
              :options="BASIS_OPTIONS"
              option-label="label"
              option-value="value"
              fluid
              class="w-full"
            />
          </div>
          <p
            v-if="form.percentBasis === 'TRIGGER_AMOUNT'"
            class="rounded-mcs bg-mcs-warning-soft px-3 py-2 text-[11.5px] text-mcs-warning"
          >
            {{ $t("workflowEdit.basisTriggerWarning") }}
          </p>
          <p
            v-else-if="form.percentBasis === 'SOURCE_BALANCE'"
            class="rounded-mcs bg-white/[.04] px-3 py-2 text-[11.5px] text-mcs-text-2"
          >
            {{ $t("workflowEdit.basisSourceBalanceHint") }}
          </p>
        </div>
      </div>

      <!-- ── 4. Accounts ── -->
      <div v-if="form.kind !== 'INCOME'">
        <label class="mcs-label mb-2 block">
          {{ $t("workflowEdit.fromAccount") }}
          <span class="text-mcs-warning">*</span>
        </label>
        <AccountSelect
          v-model="form.fromAccountId"
          :exclude-ids="form.kind === 'TRANSFER' && form.toAccountId ? [form.toAccountId] : []"
        />
      </div>

      <div v-if="form.kind !== 'EXPENSE'">
        <label class="mcs-label mb-2 block">
          {{
            form.kind === "INCOME"
              ? $t("workflowEdit.toIncomeAccount")
              : $t("workflowEdit.toAccount")
          }}
          <span class="text-mcs-warning">*</span>
        </label>
        <AccountSelect
          v-model="form.toAccountId"
          :exclude-ids="form.kind === 'TRANSFER' && form.fromAccountId ? [form.fromAccountId] : []"
        />

        <!-- Auto-redirect after target hits its endpoint -->
        <div class="mt-3 rounded-mcs bg-white/[.03] p-3">
          <label
            class="flex cursor-pointer items-center justify-between gap-3"
          >
            <div>
              <div class="text-[13px] font-medium text-mcs-text">
                {{ $t("workflowEdit.redirectTitle") }}
              </div>
              <div class="mt-0.5 text-[10.5px] text-mcs-text-3">
                {{ redirectHint }}
              </div>
            </div>
            <ToggleSwitch v-model="form.redirectEnabled" />
          </label>

          <div v-if="form.redirectEnabled" class="mt-3">
            <AccountSelect
              v-model="form.redirectAccountId"
              :exclude-ids="
                form.toAccountId
                  ? [
                      form.toAccountId,
                      ...(form.fromAccountId ? [form.fromAccountId] : []),
                    ]
                  : form.fromAccountId
                    ? [form.fromAccountId]
                    : []
              "
              :placeholder="$t('workflowEdit.redirectPlaceholder')"
            />
          </div>
        </div>
      </div>

      <!-- Date range -->
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="mcs-label mb-2 block">{{ $t("workflowEdit.startDate") }}</label>
          <DateInput v-model="form.startDate" />
        </div>
        <div>
          <label class="mcs-label mb-2 block">{{ $t("workflowEdit.endDate") }}</label>
          <DateInput v-model="form.endDate" />
        </div>
      </div>

      <!-- ── Uncertainty: volatility + probability ── -->
      <div class="rounded-mcs bg-white/[.03] p-4">
        <div class="mb-3 flex items-baseline justify-between">
          <div>
            <div class="text-[13px] font-medium text-mcs-text">
              {{ $t("workflowEdit.uncertaintyTitle") }}
            </div>
            <div class="mt-0.5 text-[10.5px] text-mcs-text-3">
              {{ $t("workflowEdit.uncertaintySub") }}
            </div>
          </div>
          <span
            v-if="form.volatilityPercent > 0 || form.probabilityPercent < 100"
            class="rounded-mcs-pill bg-mcs-tone-sky/20 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-mcs-tone-sky"
          >
            {{ $t("workflowEdit.randomBadge") }}
          </span>
        </div>

        <div class="space-y-3">
          <!-- Volatility -->
          <div>
            <div class="mb-1 flex items-baseline justify-between">
              <label class="mcs-label">{{ $t("workflowEdit.volatility") }}</label>
              <span class="mcs-num text-[11px] text-mcs-text-2">
                ±{{ form.volatilityPercent.toFixed(0) }}%
              </span>
            </div>
            <input
              v-model.number="form.volatilityPercent"
              type="range"
              :min="0"
              :max="50"
              :step="1"
              class="mcs-range w-full"
            />
            <div class="mt-1 text-[10.5px] text-mcs-text-3">
              {{ volatilityHint }}
            </div>
          </div>

          <!-- Probability -->
          <div>
            <div class="mb-1 flex items-baseline justify-between">
              <label class="mcs-label">{{ $t("workflowEdit.probability") }}</label>
              <span class="mcs-num text-[11px] text-mcs-text-2">
                {{ form.probabilityPercent.toFixed(0) }}%
              </span>
            </div>
            <input
              v-model.number="form.probabilityPercent"
              type="range"
              :min="0"
              :max="100"
              :step="5"
              class="mcs-range w-full"
            />
            <div class="mt-1 text-[10.5px] text-mcs-text-3">
              {{ probabilityHint }}
            </div>
          </div>
        </div>
      </div>

      <!-- Tags -->
      <div>
        <label class="mcs-label mb-2 block">{{ $t("workflowEdit.tags") }}</label>
        <TagPicker v-model="form.tagIds" />
      </div>

      <!-- Note -->
      <div>
        <label class="mcs-label mb-2 block">{{ $t("workflowEdit.notes") }}</label>
        <Textarea v-model="form.notes" fluid rows="2" class="w-full" />
      </div>

      <!-- Toggle -->
      <div class="flex items-center justify-between rounded-mcs bg-white/[.03] px-4 py-3">
        <div>
          <div class="text-[13px] font-medium">{{ $t("workflowEdit.enabled") }}</div>
          <div class="text-[11px] text-mcs-text-3">
            {{ $t("workflowEdit.enabledSub") }}
          </div>
        </div>
        <ToggleSwitch v-model="form.enabled" />
      </div>
    </div>

    <template #footer>
      <div class="flex items-center justify-between gap-3">
        <button
          v-if="isEdit"
          type="button"
          class="rounded-mcs-pill bg-mcs-danger-soft px-4 py-2 text-[13px] font-medium text-mcs-danger transition hover:bg-mcs-danger/20"
          @click="confirmVisible = true"
        >
          <Trash2 :size="13" :stroke-width="2" class="inline -mt-px mr-1" />
          {{ $t("common.delete") }}
        </button>
        <div class="ml-auto flex items-center gap-2">
          <button class="mcs-pill" type="button" @click="close">
            {{ $t("common.cancel") }}
          </button>
          <button
            class="mcs-pill mcs-pill-primary"
            type="button"
            :disabled="!canSave"
            @click="onSave"
          >
            <Check :size="13" :stroke-width="2.5" />
            {{ $t("common.save") }}
          </button>
        </div>
      </div>
    </template>
  </Drawer>

  <ConfirmDialog
    v-model:visible="confirmVisible"
    :title="$t('workflowEdit.removeTitle')"
    :message="$t('workflowEdit.removeMessage', { name: props.wf?.name ?? '' })"
    :confirm-label="$t('workflowEdit.removeConfirm')"
    :cancel-label="$t('workflowEdit.removeKeep')"
    variant="danger"
    @confirm="onDelete"
  />
</template>

<script setup lang="ts">
import {
  ArrowDownLeft,
  ArrowRightLeft,
  ArrowUpRight,
  Check,
  Repeat2,
  Trash2,
} from "lucide-vue-next";
import Drawer from "@/volt/Drawer.vue";
import InputText from "@/volt/InputText.vue";
import InputNumber from "@/volt/InputNumber.vue";
import Select from "@/volt/Select.vue";
import Textarea from "@/volt/Textarea.vue";
import ToggleSwitch from "@/volt/ToggleSwitch.vue";
import AccountSelect from "~/modules/accounts/components/AccountSelect.vue";
import DateInput from "~/modules/ui/components/DateInput.vue";
import MoneyInput from "~/modules/ui/components/MoneyInput.vue";
import WorkflowSourceSelect from "./WorkflowSourceSelect.vue";
import ConfirmDialog from "~/modules/ui/components/ConfirmDialog.vue";
import TagPicker from "~/modules/tags/components/TagPicker.vue";
import type { AmountMode, Schedule, TransactionKind, Workflow } from "~/types/types";
import { centsToEur, eurToCents } from "~/utils/money";

const props = defineProps<{
  visible: boolean;
  wf?: Workflow | null;
}>();
const emit = defineEmits<{
  "update:visible": [v: boolean];
  saved: [];
  deleted: [];
}>();

const { t } = useI18n();
const workflows = useWorkflows();
const accounts = useAccounts();
const isEdit = computed(() => !!props.wf);
const confirmVisible = ref(false);

const KIND_OPTIONS = computed<{ value: TransactionKind; label: string; icon: any; color: string }[]>(() => [
  {
    value: "INCOME",
    label: t("workflowEdit.kindIncome"),
    icon: ArrowDownLeft,
    color: "var(--color-mcs-positive)",
  },
  {
    value: "EXPENSE",
    label: t("workflowEdit.kindExpense"),
    icon: ArrowUpRight,
    color: "var(--color-mcs-text)",
  },
  {
    value: "TRANSFER",
    label: t("workflowEdit.kindTransfer"),
    icon: ArrowRightLeft,
    color: "var(--color-mcs-tone-sky)",
  },
]);

const SCHEDULE_TYPE_OPTIONS = computed(() => [
  { value: "MONTHLY", label: t("workflowEdit.scheduleMonthly") },
  { value: "QUARTERLY", label: t("workflowEdit.scheduleQuarterly") },
  { value: "YEARLY", label: t("workflowEdit.scheduleYearly") },
  { value: "TRIGGERED_BY", label: t("workflowEdit.scheduleTriggered") },
]);

const MONTH_IN_QUARTER_OPTIONS = computed(() => [
  { value: 1, label: t("workflowEdit.month1") },
  { value: 2, label: t("workflowEdit.month2") },
  { value: 3, label: t("workflowEdit.month3") },
]);

const BASIS_OPTIONS = computed(() => [
  { value: "TRIGGER_AMOUNT", label: t("workflowEdit.basisTrigger") },
  { value: "SOURCE_BALANCE", label: t("workflowEdit.basisSourceBalance") },
]);

interface Form {
  name: string;
  enabled: boolean;
  kind: TransactionKind;
  scheduleType: "MONTHLY" | "QUARTERLY" | "YEARLY" | "TRIGGERED_BY";
  dayOfMonth: number;
  monthInQuarter: 1 | 2 | 3;
  yearMonth: number;
  triggerWorkflowId: string | null;
  amountType: "FIXED" | "PERCENT";
  fixedAmount: number | null;
  percentValue: number;
  percentBasis: "TRIGGER_AMOUNT" | "SOURCE_BALANCE";
  fromAccountId: string | null;
  toAccountId: string | null;
  redirectEnabled: boolean;
  redirectAccountId: string | null;
  volatilityPercent: number;
  probabilityPercent: number;
  startDate: string;
  endDate: string;
  tagIds: string[];
  notes: string;
}

const blank = (): Form => ({
  name: "",
  enabled: true,
  kind: "EXPENSE",
  scheduleType: "MONTHLY",
  dayOfMonth: 1,
  monthInQuarter: 1,
  yearMonth: 1,
  triggerWorkflowId: null,
  amountType: "FIXED",
  fixedAmount: 0,
  percentValue: 30,
  percentBasis: "TRIGGER_AMOUNT",
  fromAccountId: accounts.accounts.value[0]?.id ?? null,
  toAccountId: null,
  redirectEnabled: false,
  redirectAccountId: null,
  volatilityPercent: 0,
  probabilityPercent: 100,
  startDate: new Date().toISOString().slice(0, 10),
  endDate: "",
  tagIds: [],
  notes: "",
});

const form = ref<Form>(blank());

watch(
  () => [props.visible, props.wf] as const,
  ([v, w]) => {
    if (!v) return;
    form.value = w ? hydrateFromWorkflow(w) : blank();
  },
  { immediate: true },
);

function hydrateFromWorkflow(w: Workflow): Form {
  const base: Form = blank();
  base.name = w.name;
  base.enabled = w.enabled;
  base.kind = w.kind;
  base.fromAccountId = w.fromAccountId ?? null;
  base.toAccountId = w.toAccountId ?? null;
  base.redirectEnabled = !!w.redirectAfterCleared;
  base.redirectAccountId = w.redirectAfterCleared ?? null;
  base.volatilityPercent =
    w.volatility !== undefined ? +(w.volatility * 100).toFixed(1) : 0;
  base.probabilityPercent =
    w.probability !== undefined ? +(w.probability * 100).toFixed(1) : 100;
  base.startDate = w.startDate;
  base.endDate = w.endDate ?? "";
  base.tagIds = [...w.tagIds];
  base.notes = w.notes ?? "";

  switch (w.schedule.type) {
    case "MONTHLY":
      base.scheduleType = "MONTHLY";
      base.dayOfMonth = w.schedule.dayOfMonth;
      break;
    case "QUARTERLY":
      base.scheduleType = "QUARTERLY";
      base.monthInQuarter = w.schedule.monthInQuarter;
      base.dayOfMonth = w.schedule.dayOfMonth;
      break;
    case "YEARLY":
      base.scheduleType = "YEARLY";
      base.yearMonth = w.schedule.month;
      base.dayOfMonth = w.schedule.dayOfMonth;
      break;
    case "TRIGGERED_BY":
      base.scheduleType = "TRIGGERED_BY";
      base.triggerWorkflowId = w.schedule.workflowId;
      break;
  }

  if (w.amount.type === "FIXED") {
    base.amountType = "FIXED";
    base.fixedAmount = centsToEur(w.amount.cents);
  } else {
    base.amountType = "PERCENT";
    base.percentValue = +(w.amount.ratio * 100).toFixed(4);
    base.percentBasis = w.amount.basis;
  }

  return base;
}

function setKind(k: TransactionKind) {
  form.value.kind = k;
  if (k === "INCOME") {
    form.value.fromAccountId = null;
    if (!form.value.toAccountId) {
      form.value.toAccountId = accounts.accounts.value[0]?.id ?? null;
    }
  } else if (k === "EXPENSE") {
    form.value.toAccountId = null;
    if (!form.value.fromAccountId) {
      form.value.fromAccountId = accounts.accounts.value[0]?.id ?? null;
    }
  }
}

function onScheduleTypeChange() {
  if (form.value.scheduleType === "MONTHLY" && !form.value.dayOfMonth) {
    form.value.dayOfMonth = 1;
  }
  if (form.value.scheduleType === "QUARTERLY") {
    form.value.monthInQuarter = form.value.monthInQuarter || 1;
  }
  if (form.value.scheduleType === "YEARLY") {
    form.value.yearMonth = form.value.yearMonth || 1;
  }
}

const volatilityHint = computed(() => {
  const v = form.value.volatilityPercent;
  if (v === 0) return t("workflowEdit.volatility0");
  if (v <= 5) return t("workflowEdit.volatility5");
  if (v <= 15) return t("workflowEdit.volatility15");
  if (v <= 30) return t("workflowEdit.volatility30");
  return t("workflowEdit.volatilityHigh");
});

const probabilityHint = computed(() => {
  const p = form.value.probabilityPercent;
  if (p === 100) return t("workflowEdit.probability100");
  if (p >= 80) return t("workflowEdit.probability80");
  if (p >= 30) return t("workflowEdit.probability30");
  if (p >= 10) return t("workflowEdit.probability10");
  return t("workflowEdit.probabilityLow");
});

const redirectHint = computed(() => {
  const accId = form.value.toAccountId;
  if (!accId) return t("workflowEdit.redirectHintNoTarget");
  const acc = accounts.accounts.value.find((a) => a.id === accId);
  if (!acc) return t("workflowEdit.redirectHintNoAccount");
  if (acc.type === "DEBT") return t("workflowEdit.redirectHintDebt");
  if (acc.ceilingCents)
    return t("workflowEdit.redirectHintCeiling", {
      name: acc.name,
      ceiling: `${(acc.ceilingCents / 100).toLocaleString("fr-FR")} €`,
    });
  return t("workflowEdit.redirectHintGeneric");
});

const canSave = computed(() => {
  if (!form.value.name.trim()) return false;
  if (form.value.amountType === "FIXED" && (form.value.fixedAmount ?? 0) <= 0) {
    return false;
  }
  if (form.value.amountType === "PERCENT" && (form.value.percentValue ?? 0) <= 0) {
    return false;
  }
  if (form.value.scheduleType === "TRIGGERED_BY" && !form.value.triggerWorkflowId) {
    return false;
  }
  if (form.value.kind === "INCOME" && !form.value.toAccountId) return false;
  if (form.value.kind === "EXPENSE" && !form.value.fromAccountId) return false;
  if (form.value.kind === "TRANSFER") {
    if (!form.value.fromAccountId || !form.value.toAccountId) return false;
    if (form.value.fromAccountId === form.value.toAccountId) return false;
  }
  return true;
});

function buildSchedule(): Schedule {
  switch (form.value.scheduleType) {
    case "MONTHLY":
      return { type: "MONTHLY", dayOfMonth: form.value.dayOfMonth };
    case "QUARTERLY":
      return {
        type: "QUARTERLY",
        monthInQuarter: form.value.monthInQuarter,
        dayOfMonth: form.value.dayOfMonth,
      };
    case "YEARLY":
      return {
        type: "YEARLY",
        month: form.value.yearMonth,
        dayOfMonth: form.value.dayOfMonth,
      };
    case "TRIGGERED_BY":
      return {
        type: "TRIGGERED_BY",
        workflowId: form.value.triggerWorkflowId!,
      };
  }
  return { type: "MONTHLY", dayOfMonth: 1 };
}

function buildAmount(): AmountMode {
  if (form.value.amountType === "FIXED") {
    return {
      type: "FIXED",
      cents: eurToCents(form.value.fixedAmount ?? 0),
    };
  }
  return {
    type: "PERCENT",
    ratio: form.value.percentValue / 100,
    basis: form.value.percentBasis,
  };
}

async function onSave() {
  if (!canSave.value) return;
  const payload = {
    name: form.value.name,
    enabled: form.value.enabled,
    kind: form.value.kind,
    schedule: buildSchedule(),
    amount: buildAmount(),
    fromAccountId: form.value.fromAccountId ?? undefined,
    toAccountId: form.value.toAccountId ?? undefined,
    redirectAfterCleared:
      form.value.redirectEnabled && form.value.redirectAccountId
        ? form.value.redirectAccountId
        : undefined,
    volatility:
      form.value.volatilityPercent > 0
        ? form.value.volatilityPercent / 100
        : undefined,
    probability:
      form.value.probabilityPercent < 100
        ? form.value.probabilityPercent / 100
        : undefined,
    tagIds: form.value.tagIds,
    startDate: form.value.startDate,
    endDate: form.value.endDate || undefined,
    notes: form.value.notes,
  };
  if (props.wf) {
    await workflows.update(props.wf.id, payload);
  } else {
    await workflows.create(payload);
  }
  emit("saved");
  close();
}

async function onDelete() {
  if (!props.wf) return;
  await workflows.remove(props.wf.id);
  emit("deleted");
  close();
}

function close() {
  emit("update:visible", false);
}
</script>
