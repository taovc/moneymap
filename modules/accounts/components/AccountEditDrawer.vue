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
          <Layers :size="16" :stroke-width="1.75" class="text-mcs-text" />
        </div>
        <div>
          <div class="text-[15px] font-semibold tracking-tight">
            {{ isEdit ? $t("accountEdit.editTitle") : $t("accountEdit.newTitle") }}
          </div>
          <div class="text-[12px] text-mcs-text-3">
            {{ $t("accountEdit.subtitle") }}
          </div>
        </div>
      </div>
    </template>

    <div class="flex flex-col gap-6 px-1 pt-2">
      <!-- Usage selector: independent vs mirror reserve -->
      <div>
        <label class="mcs-label mb-2 block">{{ $t("accountEdit.usageLabel") }}</label>
        <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <button
            type="button"
            class="flex items-start gap-2.5 rounded-mcs border bg-white/[.03] p-3 text-left transition hover:bg-white/[.05]"
            :class="
              form.usage === 'independent'
                ? 'border-white/25 bg-white/[.07]'
                : 'border-mcs-stroke hover:border-white/15'
            "
            :disabled="isEdit && originalUsage === 'mirror'"
            @click="onUsageChange('independent')"
          >
            <div
              class="flex h-7 w-7 shrink-0 items-center justify-center rounded-mcs bg-white/[.06]"
            >
              <Wallet :size="13" :stroke-width="1.6" class="text-mcs-text" />
            </div>
            <div class="min-w-0">
              <div class="text-[12.5px] font-medium tracking-tight text-mcs-text">
                {{ $t("accountEdit.independentTitle") }}
              </div>
              <div class="mt-0.5 text-[10.5px] leading-snug text-mcs-text-3">
                {{ $t("accountEdit.independentSub") }}
              </div>
            </div>
          </button>

          <button
            type="button"
            class="flex items-start gap-2.5 rounded-mcs border bg-white/[.03] p-3 text-left transition hover:bg-white/[.05]"
            :class="
              form.usage === 'mirror'
                ? 'border-white/25 bg-white/[.07]'
                : 'border-mcs-stroke hover:border-white/15'
            "
            :disabled="isEdit && originalUsage === 'independent'"
            @click="onUsageChange('mirror')"
          >
            <div
              class="flex h-7 w-7 shrink-0 items-center justify-center rounded-mcs bg-white/[.06]"
            >
              <Lock :size="13" :stroke-width="1.6" class="text-mcs-text" />
            </div>
            <div class="min-w-0">
              <div class="text-[12.5px] font-medium tracking-tight text-mcs-text">
                {{ $t("accountEdit.mirrorTitle") }}
              </div>
              <div class="mt-0.5 text-[10.5px] leading-snug text-mcs-text-3">
                {{ $t("accountEdit.mirrorSub") }}
              </div>
            </div>
          </button>
        </div>
        <div
          v-if="isEdit"
          class="mt-2 text-[10.5px] text-mcs-text-3"
        >
          {{ $t("accountEdit.usageLockedHint") }}
        </div>
        <div
          v-if="form.usage === 'mirror' && !isEdit"
          class="mt-2 text-[11px] leading-relaxed text-mcs-text-3"
        >
          {{ $t("accountEdit.mirrorExample") }}
        </div>
      </div>

      <!-- Mirror-specific fields -->
      <div v-if="form.usage === 'mirror'" class="space-y-4">
        <div>
          <label class="mcs-label mb-2 block">
            {{ $t("accountEdit.mirrorParentLabel") }}
            <span class="text-mcs-warning">*</span>
          </label>
          <Select
            v-model="form.mirrorParentId"
            :options="mirrorParentOptions"
            option-label="label"
            option-value="value"
            :placeholder="$t('accountEdit.mirrorParentPlaceholder')"
            fluid
            filter
            :filter-fields="['label']"
            auto-filter-focus
            reset-filter-on-hide
            :filter-placeholder="$t('accountEdit.mirrorParentSearch')"
            class="w-full"
          >
            <template #emptyfilter>
              <div class="px-3 py-6 text-center text-[12px] text-mcs-text-3">
                {{ $t("accountEdit.mirrorParentEmpty") }}
              </div>
            </template>
          </Select>
          <div
            v-if="mirrorParentOptions.length === 0"
            class="mt-2 text-[11px] text-mcs-warning"
          >
            {{ $t("accountEdit.mirrorParentNoOptions") }}
          </div>
          <div
            v-else
            class="mt-1.5 text-[10.5px] text-mcs-text-3"
          >
            {{ $t("accountEdit.mirrorParentHint") }}
          </div>
        </div>
      </div>

      <!-- Templates -->
      <div v-if="!isEdit && form.usage === 'independent'">
        <label class="mcs-label mb-2 block">
          {{ $t("accountEdit.templatesLabel") }}
        </label>
        <div class="grid grid-cols-2 gap-2">
          <button
            v-for="tpl in ACCOUNT_TEMPLATES"
            :key="tpl.id"
            type="button"
            class="group/tpl flex items-center gap-3 rounded-mcs border bg-white/[.03] px-3 py-2 text-left transition hover:border-white/15 hover:bg-white/[.06]"
            :class="
              activeTemplateId === tpl.id
                ? 'border-white/25 bg-white/[.07]'
                : 'border-mcs-stroke'
            "
            @click="applyTemplate(tpl.id)"
          >
            <div
              class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
              :style="{
                background: `color-mix(in srgb, var(${typeMeta(tpl.type).tone}), transparent 78%)`,
                color: `var(${typeMeta(tpl.type).tone})`,
              }"
            >
              <component
                :is="typeMeta(tpl.type).icon"
                :size="14"
                :stroke-width="1.75"
              />
            </div>
            <div class="min-w-0 flex-1">
              <div class="flex items-center justify-between">
                <span class="text-[13px] font-medium tracking-tight">
                  {{ tpl.label }}
                </span>
                <span
                  v-if="tpl.flag"
                  class="rounded-full bg-white/[.06] px-1.5 py-0.5 text-[9px] font-semibold tracking-wider text-mcs-text-2"
                >
                  {{ tpl.flag }}
                </span>
              </div>
              <div class="truncate text-[10.5px] text-mcs-text-3">
                {{ tpl.description }}
              </div>
            </div>
          </button>
        </div>
      </div>

      <!-- Name -->
      <div>
        <label class="mcs-label mb-2 block">
          {{ $t("accountEdit.nameLabel") }}
          <span class="text-mcs-warning">*</span>
        </label>
        <InputText
          v-model="form.name"
          fluid
          :placeholder="$t('accountEdit.namePlaceholder')"
          class="w-full"
        />
      </div>

      <!-- Type -->
      <div v-if="form.usage === 'independent'">
        <label class="mcs-label mb-2 block">{{ $t("accountEdit.typeLabel") }}</label>
        <Select
          v-model="form.type"
          :options="TYPE_OPTIONS"
          option-label="label"
          option-value="value"
          fluid
          class="w-full"
        />
      </div>

      <!-- Balance -->
      <div>
        <label class="mcs-label mb-2 block">
          {{
            form.usage === "mirror"
              ? $t("accountEdit.balanceMirrorLabel")
              : $t("accountEdit.balanceLabel")
          }}
          <span class="text-mcs-warning">*</span>
          <span class="ml-2 text-[10.5px] font-normal text-mcs-text-3">
            {{ $t("accountEdit.balanceHint") }}
          </span>
        </label>
        <MoneyInput
          v-model="form.balance"
          prefix="€"
          :allow-negative="form.usage !== 'mirror'"
          :placeholder="
            form.usage === 'mirror'
              ? $t('accountEdit.balanceMirrorPlaceholder')
              : $t('accountEdit.balancePlaceholder')
          "
        />
        <div
          v-if="form.usage === 'mirror'"
          class="mt-1.5 text-[10.5px] text-mcs-text-3"
        >
          {{ $t("accountEdit.balanceMirrorSub") }}
        </div>
      </div>

      <!-- Annual rate (independent only — mirror inherits parent) -->
      <div v-if="form.usage === 'independent'">
        <label class="mcs-label mb-2 block">{{ $t("accountEdit.annualRateLabel") }}</label>
        <InputNumber
          v-model="form.ratePercent"
          :min-fraction-digits="0"
          :max-fraction-digits="2"
          :step="0.5"
          suffix="%"
          fluid
          class="w-full"
        />

        <!-- Tax on interest -->
        <div class="mt-3">
          <label
            class="flex cursor-pointer items-center justify-between rounded-mcs bg-white/[.03] px-3 py-2.5 transition hover:bg-white/[.05]"
          >
            <div>
              <div class="text-[13px] font-medium text-mcs-text">
                {{ $t("accountEdit.taxOnInterestTitle") }}
              </div>
              <div class="text-[11px] text-mcs-text-3">
                {{ $t("accountEdit.taxOnInterestSub") }}
              </div>
            </div>
            <ToggleSwitch v-model="form.taxOnInterest" />
          </label>
        </div>

        <div v-if="form.taxOnInterest" class="mt-3 space-y-3">
          <!-- Tax presets -->
          <div class="flex flex-wrap gap-1.5">
            <button
              v-for="p in TAX_PRESETS"
              :key="p.id"
              type="button"
              class="rounded-mcs-pill px-2.5 py-1 text-[11px] font-medium transition"
              :class="
                Math.abs((form.taxPercent ?? 0) - p.rate * 100) < 0.001
                  ? 'bg-white/[.12] text-mcs-text'
                  : 'bg-white/[.04] text-mcs-text-2 hover:bg-white/[.08] hover:text-mcs-text'
              "
              :title="p.hint"
              @click="form.taxPercent = +(p.rate * 100).toFixed(2)"
            >
              {{ p.label }}
            </button>
          </div>

          <!-- Custom rate -->
          <div>
            <label class="mcs-label mb-2 block">{{ $t("accountEdit.taxRateLabel") }}</label>
            <InputNumber
              v-model="form.taxPercent"
              :min="0"
              :max="100"
              :min-fraction-digits="0"
              :max-fraction-digits="2"
              :step="1"
              suffix="%"
              fluid
              class="w-full"
            />
          </div>

          <!-- Net rate preview -->
          <div class="rounded-mcs bg-white/[.03] p-3 text-[12px]">
            <div class="flex items-center justify-between">
              <span class="text-mcs-text-3">{{ $t("accountEdit.grossRate") }}</span>
              <span class="mcs-num text-mcs-text">
                {{ formatPct(form.ratePercent ?? 0) }}
              </span>
            </div>
            <div class="mt-1 flex items-center justify-between">
              <span class="text-mcs-text-3">{{ $t("accountEdit.taxRow") }}</span>
              <span class="mcs-num text-mcs-text-2">
                − {{ formatPct(form.taxPercent ?? 0) }}
              </span>
            </div>
            <div class="mt-2 flex items-center justify-between border-t border-mcs-stroke pt-2">
              <span class="font-medium text-mcs-text">{{ $t("accountEdit.netRate") }}</span>
              <span class="mcs-num text-[14px] font-semibold text-mcs-positive">
                {{ formatPct(netRatePercent) }}
              </span>
            </div>
            <div
              v-if="(form.balance ?? 0) > 0"
              class="mt-1 flex items-center justify-between"
            >
              <span class="text-[10.5px] text-mcs-text-3">{{ $t("accountEdit.yearlyNet") }}</span>
              <span class="mcs-num text-[10.5px] text-mcs-text-3">
                ~ {{ formatMoneyEur(yearlyNetEur) }}
              </span>
            </div>
          </div>
        </div>
      </div>

      <!-- Ceiling (independent only) -->
      <div v-if="form.usage === 'independent'">
        <div class="mb-2 flex items-center justify-between">
          <label class="mcs-label">{{ $t("accountEdit.ceilingLabel") }}</label>
          <button
            v-if="form.ceiling !== null"
            type="button"
            class="text-[11px] text-mcs-text-3 hover:text-mcs-text-2"
            @click="form.ceiling = null"
          >
            {{ $t("accountEdit.removeCeiling") }}
          </button>
        </div>
        <MoneyInput
          v-model="form.ceiling"
          prefix="€"
          :placeholder="$t('accountEdit.ceilingPlaceholder')"
          :fraction-digits="0"
        />
      </div>

      <!-- Reserve target + deadline (mirror only) -->
      <div v-if="form.usage === 'mirror'" class="space-y-4">
        <div>
          <div class="mb-2 flex items-center justify-between">
            <label class="mcs-label">{{ $t("accountEdit.reserveTargetLabel") }}</label>
            <button
              v-if="form.reserveTarget !== null"
              type="button"
              class="text-[11px] text-mcs-text-3 hover:text-mcs-text-2"
              @click="form.reserveTarget = null"
            >
              {{ $t("accountEdit.removeReserveTarget") }}
            </button>
          </div>
          <MoneyInput
            v-model="form.reserveTarget"
            prefix="€"
            :placeholder="$t('accountEdit.reserveTargetPlaceholder')"
            :fraction-digits="0"
          />
        </div>
        <div>
          <div class="mb-2 flex items-center justify-between">
            <label class="mcs-label">{{ $t("accountEdit.reserveDeadlineLabel") }}</label>
            <button
              v-if="form.reserveDeadline !== ''"
              type="button"
              class="text-[11px] text-mcs-text-3 hover:text-mcs-text-2"
              @click="form.reserveDeadline = ''"
            >
              {{ $t("accountEdit.removeReserveDeadline") }}
            </button>
          </div>
          <DatePicker
            v-model="reserveDeadlineDate"
            fluid
            show-icon
            icon-display="input"
            date-format="yy-mm-dd"
            :placeholder="$t('accountEdit.reserveDeadlinePlaceholder')"
          />
          <div class="mt-1.5 text-[10.5px] leading-relaxed text-mcs-text-3">
            {{ $t("accountEdit.reserveDeadlineHint") }}
          </div>
        </div>
      </div>

      <!-- Notes -->
      <div>
        <label class="mcs-label mb-2 block">{{ $t("accountEdit.notesLabel") }}</label>
        <Textarea v-model="form.notes" fluid rows="2" class="w-full" />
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
    :title="$t('accountEdit.removeTitle')"
    :message="deleteMessage"
    :confirm-label="$t('accountEdit.removeConfirm')"
    :cancel-label="$t('accountEdit.removeKeep')"
    variant="danger"
    @confirm="onDelete"
  />
</template>

<script setup lang="ts">
import { Check, Layers, Lock, Trash2, Wallet } from "lucide-vue-next";
import DatePicker from "@/volt/DatePicker.vue";
import Drawer from "@/volt/Drawer.vue";
import InputText from "@/volt/InputText.vue";
import InputNumber from "@/volt/InputNumber.vue";
import Select from "@/volt/Select.vue";
import Textarea from "@/volt/Textarea.vue";
import ToggleSwitch from "@/volt/ToggleSwitch.vue";
import MoneyInput from "~/modules/ui/components/MoneyInput.vue";
import ConfirmDialog from "~/modules/ui/components/ConfirmDialog.vue";
import type { Account, AccountType } from "~/types/types";
import {
  ACCOUNT_TEMPLATES,
  ACCOUNT_TYPE_META,
  TAX_PRESETS,
  findAccountTemplate,
} from "~/utils/account-templates";
import { centsToEur, eurToCents, formatMoney } from "~/utils/money";

const props = defineProps<{
  visible: boolean;
  cardId: string;
  account?: Account | null;
  presetMirrorParentId?: string | null;
}>();
const emit = defineEmits<{
  "update:visible": [v: boolean];
  saved: [];
  deleted: [];
}>();

const { t } = useI18n();
const accounts = useAccounts();
const isEdit = computed(() => !!props.account);
const activeTemplateId = ref<string | null>(null);
const confirmVisible = ref(false);

// French banking terms — kept untranslated since they're product names.
const TYPE_OPTIONS: { value: AccountType; label: string }[] = [
  { value: "CURRENT", label: "Compte courant" },
  { value: "SAVINGS", label: "Épargne" },
  { value: "LIVRET_A", label: "Livret A" },
  { value: "LDDS", label: "LDDS" },
  { value: "LEP", label: "LEP" },
  { value: "PEA", label: "PEA" },
  { value: "ASSURANCE_VIE", label: "Assurance vie" },
  { value: "CTO", label: "CTO" },
  { value: "CRYPTO", label: "Crypto" },
  { value: "DEBT", label: "Dette" },
  { value: "OTHER", label: "Autre" },
];

type AccountUsage = "independent" | "mirror";

interface Form {
  usage: AccountUsage;
  name: string;
  type: AccountType;
  balance: number | null;
  ratePercent: number;
  ceiling: number | null;
  taxOnInterest: boolean;
  taxPercent: number | null;
  notes: string;
  mirrorParentId: string | null;
  reserveTarget: number | null;
  reserveDeadline: string;
}

const blank = (): Form => ({
  usage: "independent",
  name: "",
  type: "CURRENT",
  balance: 0,
  ratePercent: 0,
  ceiling: null,
  taxOnInterest: false,
  taxPercent: 30,
  notes: "",
  mirrorParentId: null,
  reserveTarget: null,
  reserveDeadline: "",
});

const form = ref<Form>(blank());
const originalUsage = ref<AccountUsage>("independent");

watch(
  () => [props.visible, props.account] as const,
  ([v, a]) => {
    if (!v) return;
    activeTemplateId.value = null;
    if (a) {
      const isMirror = !!a.mirrorOfAccountId;
      originalUsage.value = isMirror ? "mirror" : "independent";
      form.value = {
        usage: isMirror ? "mirror" : "independent",
        name: a.name,
        type: a.type,
        balance: centsToEur(a.balanceCents),
        ratePercent: +(a.annualRate * 100).toFixed(4),
        ceiling: a.ceilingCents ? centsToEur(a.ceilingCents) : null,
        taxOnInterest: a.taxOnInterest ?? false,
        taxPercent:
          a.taxRate !== undefined ? +(a.taxRate * 100).toFixed(4) : 30,
        notes: a.notes ?? "",
        mirrorParentId: a.mirrorOfAccountId ?? null,
        reserveTarget:
          a.reserveTargetCents !== undefined
            ? centsToEur(a.reserveTargetCents)
            : null,
        reserveDeadline: a.reserveDeadline ?? "",
      };
    } else if (props.presetMirrorParentId) {
      originalUsage.value = "independent";
      const blanked = blank();
      blanked.usage = "mirror";
      blanked.mirrorParentId = props.presetMirrorParentId;
      blanked.type = "OTHER";
      blanked.ratePercent = 0;
      blanked.taxOnInterest = false;
      blanked.taxPercent = 0;
      form.value = blanked;
    } else {
      originalUsage.value = "independent";
      form.value = blank();
    }
  },
  { immediate: true },
);

const mirrorParentOptions = computed<{ value: string; label: string }[]>(() => {
  return accounts.accounts.value
    .filter(
      (a) =>
        a.cardId === props.cardId &&
        !a.mirrorOfAccountId &&
        a.type !== "DEBT" &&
        a.id !== props.account?.id,
    )
    .map((a) => ({ value: a.id, label: a.name }));
});

function onUsageChange(usage: AccountUsage) {
  if (isEdit.value && originalUsage.value !== usage) return;
  form.value.usage = usage;
  if (usage === "mirror") {
    form.value.type = "OTHER";
    form.value.ratePercent = 0;
    form.value.ceiling = null;
    form.value.taxOnInterest = false;
    form.value.taxPercent = 0;
  }
}

function typeMeta(t: AccountType) {
  return ACCOUNT_TYPE_META[t];
}

function applyTemplate(id: string) {
  const tpl = findAccountTemplate(id);
  if (!tpl) return;
  activeTemplateId.value = id;
  form.value.name = tpl.label;
  form.value.type = tpl.type;
  form.value.ratePercent = +(tpl.defaultRate * 100).toFixed(4);
  form.value.ceiling = tpl.defaultCeilingCents
    ? centsToEur(tpl.defaultCeilingCents)
    : null;
  form.value.taxOnInterest = tpl.defaultTaxOnInterest ?? false;
  if (tpl.defaultTaxRate !== undefined) {
    form.value.taxPercent = +(tpl.defaultTaxRate * 100).toFixed(4);
  }
}

const canSave = computed(() => {
  if (form.value.name.trim().length === 0) return false;
  if (form.value.usage === "mirror" && !form.value.mirrorParentId) return false;
  return true;
});

const reserveDeadlineDate = computed<Date | null>({
  get() {
    if (!form.value.reserveDeadline) return null;
    return new Date(`${form.value.reserveDeadline}T00:00:00`);
  },
  set(d: Date | null) {
    if (!d) {
      form.value.reserveDeadline = "";
      return;
    }
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    form.value.reserveDeadline = `${y}-${m}-${day}`;
  },
});

const netRatePercent = computed(() => {
  const gross = form.value.ratePercent ?? 0;
  if (!form.value.taxOnInterest) return gross;
  const tax = (form.value.taxPercent ?? 0) / 100;
  return gross * (1 - tax);
});

const yearlyNetEur = computed(() => {
  const balance = form.value.balance ?? 0;
  if (balance <= 0) return 0;
  return (balance * netRatePercent.value) / 100;
});

function formatPct(v: number): string {
  return `${v.toFixed(v % 1 === 0 ? 0 : 2)}%`;
}

function formatMoneyEur(v: number): string {
  return formatMoney(eurToCents(v));
}

async function onSave() {
  if (!canSave.value) return;
  const isMirror = form.value.usage === "mirror";
  const payload = {
    cardId: props.cardId,
    name: form.value.name,
    type: isMirror ? ("OTHER" as AccountType) : form.value.type,
    annualRate: isMirror ? 0 : form.value.ratePercent / 100,
    balanceCents: eurToCents(form.value.balance ?? 0),
    ceilingCents:
      !isMirror && form.value.ceiling
        ? eurToCents(form.value.ceiling)
        : undefined,
    taxOnInterest: !isMirror && form.value.taxOnInterest,
    taxRate:
      !isMirror && form.value.taxOnInterest
        ? (form.value.taxPercent ?? 0) / 100
        : undefined,
    notes: form.value.notes,
    mirrorOfAccountId: isMirror ? form.value.mirrorParentId! : undefined,
    reserveTargetCents:
      isMirror && form.value.reserveTarget !== null
        ? eurToCents(form.value.reserveTarget)
        : undefined,
    reserveDeadline:
      isMirror && form.value.reserveDeadline
        ? form.value.reserveDeadline
        : undefined,
  };
  if (props.account) {
    await accounts.update(props.account.id, payload);
  } else {
    await accounts.create(payload);
  }
  emit("saved");
  close();
}

const dependentMirrorCount = computed(() => {
  if (!props.account) return 0;
  return accounts.mirrorChildrenCount(props.account.id);
});

const deleteMessage = computed(() => {
  if (!props.account) return "";
  const name = props.account.name;
  const n = dependentMirrorCount.value;
  if (n === 0) {
    return t("accountEdit.removeMessageNoChildren", { name });
  }
  return t("accountEdit.removeMessageWithChildren", { name, count: n });
});

async function onDelete() {
  if (!props.account) return;
  await accounts.remove(props.account.id);
  emit("deleted");
  close();
}

function close() {
  emit("update:visible", false);
}
</script>
