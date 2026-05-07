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
          <ArrowRightLeft :size="16" :stroke-width="1.75" class="text-mcs-text" />
        </div>
        <div>
          <div class="text-[15px] font-semibold tracking-tight">
            {{
              isEdit
                ? $t("transactionEdit.editTitle")
                : $t("transactionEdit.newTitle")
            }}
          </div>
          <div class="text-[12px] text-mcs-text-3">
            {{ $t("transactionEdit.subtitle") }}
          </div>
        </div>
      </div>
    </template>

    <div class="flex flex-col gap-6 px-1 pt-2">
      <!-- Kind tabs -->
      <div>
        <label class="mcs-label mb-2 block">{{ $t("transactionEdit.kindLabel") }}</label>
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

      <!-- Amount -->
      <div>
        <label class="mcs-label mb-2 block">
          {{ $t("transactionEdit.amountLabel") }}
          <span class="text-mcs-warning">*</span>
          <span class="ml-2 text-[10.5px] font-normal text-mcs-text-3">
            {{ $t("transactionEdit.amountHint") }}
          </span>
        </label>
        <MoneyInput
          v-model="form.amount"
          prefix="€"
          :placeholder="$t('transactionEdit.amountPlaceholder')"
        />
      </div>

      <!-- Accounts -->
      <div v-if="form.kind !== 'INCOME'">
        <label class="mcs-label mb-2 block">
          {{ $t("transactionEdit.fromAccount") }}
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
              ? $t("transactionEdit.toIncomeAccount")
              : $t("transactionEdit.toAccount")
          }}
          <span class="text-mcs-warning">*</span>
        </label>
        <AccountSelect
          v-model="form.toAccountId"
          :exclude-ids="form.kind === 'TRANSFER' && form.fromAccountId ? [form.fromAccountId] : []"
        />
      </div>

      <!-- Date -->
      <div>
        <label class="mcs-label mb-2 block">{{ $t("transactionEdit.dateLabel") }}</label>
        <DateInput v-model="form.date" />
      </div>

      <!-- Label -->
      <div>
        <label class="mcs-label mb-2 block">{{ $t("transactionEdit.labelLabel") }}</label>
        <InputText
          v-model="form.label"
          fluid
          :placeholder="$t('transactionEdit.labelPlaceholder')"
          class="w-full"
        />
      </div>

      <!-- Tags -->
      <div>
        <label class="mcs-label mb-2 block">{{ $t("transactionEdit.tagsLabel") }}</label>
        <TagPicker v-model="form.tagIds" />
      </div>

      <!-- Note -->
      <div>
        <label class="mcs-label mb-2 block">{{ $t("transactionEdit.noteLabel") }}</label>
        <Textarea v-model="form.note" fluid rows="2" class="w-full" />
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
    :title="$t('transactionEdit.removeTitle')"
    :message="$t('transactionEdit.removeMessage')"
    :confirm-label="$t('transactionEdit.removeConfirm')"
    :cancel-label="$t('transactionEdit.removeKeep')"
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
  Trash2,
} from "lucide-vue-next";
import Drawer from "@/volt/Drawer.vue";
import InputText from "@/volt/InputText.vue";
import Textarea from "@/volt/Textarea.vue";
import AccountSelect from "~/modules/accounts/components/AccountSelect.vue";
import DateInput from "~/modules/ui/components/DateInput.vue";
import MoneyInput from "~/modules/ui/components/MoneyInput.vue";
import ConfirmDialog from "~/modules/ui/components/ConfirmDialog.vue";
import TagPicker from "~/modules/tags/components/TagPicker.vue";
import type { Transaction, TransactionKind } from "~/types/types";
import { centsToEur, eurToCents } from "~/utils/money";

const props = defineProps<{
  visible: boolean;
  tx?: Transaction | null;
}>();
const emit = defineEmits<{
  "update:visible": [v: boolean];
  saved: [];
  deleted: [];
}>();

const { t } = useI18n();
const transactions = useTransactions();
const accounts = useAccounts();
const isEdit = computed(() => !!props.tx);
const confirmVisible = ref(false);

const KIND_OPTIONS = computed<{
  value: TransactionKind;
  label: string;
  icon: any;
  color: string;
}[]>(() => [
  {
    value: "INCOME",
    label: t("transactionEdit.kindIncome"),
    icon: ArrowDownLeft,
    color: "var(--color-mcs-positive)",
  },
  {
    value: "EXPENSE",
    label: t("transactionEdit.kindExpense"),
    icon: ArrowUpRight,
    color: "var(--color-mcs-text)",
  },
  {
    value: "TRANSFER",
    label: t("transactionEdit.kindTransfer"),
    icon: ArrowRightLeft,
    color: "var(--color-mcs-tone-sky)",
  },
]);

interface Form {
  kind: TransactionKind;
  amount: number | null;
  fromAccountId: string | null;
  toAccountId: string | null;
  date: string;
  label: string;
  tagIds: string[];
  note: string;
}

const blank = (): Form => ({
  kind: "EXPENSE",
  amount: 0,
  fromAccountId: accounts.accounts.value[0]?.id ?? null,
  toAccountId: null,
  date: new Date().toISOString().slice(0, 10),
  label: "",
  tagIds: [],
  note: "",
});

const form = ref<Form>(blank());

watch(
  () => [props.visible, props.tx] as const,
  ([v, tx]) => {
    if (!v) return;
    form.value = tx
      ? {
          kind: tx.kind,
          amount: centsToEur(tx.amountCents),
          fromAccountId: tx.fromAccountId ?? null,
          toAccountId: tx.toAccountId ?? null,
          date: tx.date,
          label: tx.label ?? "",
          tagIds: [...tx.tagIds],
          note: tx.note ?? "",
        }
      : blank();
  },
  { immediate: true },
);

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
  } else {
    if (!form.value.fromAccountId) {
      form.value.fromAccountId = accounts.accounts.value[0]?.id ?? null;
    }
    if (!form.value.toAccountId) {
      form.value.toAccountId =
        accounts.accounts.value.find((a) => a.id !== form.value.fromAccountId)
          ?.id ?? null;
    }
  }
}

const canSave = computed(() => {
  if ((form.value.amount ?? 0) <= 0) return false;
  if (form.value.kind === "INCOME") return !!form.value.toAccountId;
  if (form.value.kind === "EXPENSE") return !!form.value.fromAccountId;
  return (
    !!form.value.fromAccountId &&
    !!form.value.toAccountId &&
    form.value.fromAccountId !== form.value.toAccountId
  );
});

async function onSave() {
  if (!canSave.value) return;
  const payload = {
    date: form.value.date,
    kind: form.value.kind,
    fromAccountId: form.value.fromAccountId ?? undefined,
    toAccountId: form.value.toAccountId ?? undefined,
    amountCents: eurToCents(form.value.amount ?? 0),
    tagIds: form.value.tagIds,
    label: form.value.label,
    note: form.value.note,
  };
  if (props.tx) {
    await transactions.update(props.tx.id, payload);
  } else {
    await transactions.create(payload);
  }
  await accounts.refresh();
  emit("saved");
  close();
}

async function onDelete() {
  if (!props.tx) return;
  await transactions.remove(props.tx.id);
  await accounts.refresh();
  emit("deleted");
  close();
}

function close() {
  emit("update:visible", false);
}
</script>
