<template>
  <div
    class="group flex cursor-pointer items-center gap-3 rounded-mcs px-3 py-3 transition hover:bg-white/[.04] md:gap-4 md:px-4"
    @click="emit('edit')"
  >
    <!-- Kind icon -->
    <div
      class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
      :style="iconBgStyle"
    >
      <component
        :is="kindIcon"
        :size="16"
        :stroke-width="1.75"
        :style="{ color: iconColor }"
      />
    </div>

    <!-- Label + counterparty -->
    <div class="min-w-0 flex-1">
      <div class="flex items-center gap-2">
        <div class="truncate text-[14px] font-medium text-mcs-text">
          {{ tx.label ?? defaultLabel }}
        </div>
        <span
          v-for="tagId in tx.tagIds.slice(0, 3)"
          :key="tagId"
          class="rounded-mcs-pill bg-white/[.05] px-2 py-0.5 text-[10px] font-medium tracking-wide text-mcs-text-2"
        >
          {{ tagLabel(tagId) }}
        </span>
      </div>
      <div class="truncate text-[12px] text-mcs-text-3">
        {{ formattedDate }} · {{ counterpartyText }}
      </div>
    </div>

    <!-- Amount -->
    <div class="text-right">
      <div
        class="mcs-num text-[15px] font-semibold tracking-tight"
        :class="amountClass"
      >
        {{ amountLabel }}
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { format, parseISO } from "date-fns";
import { ArrowDownLeft, ArrowUpRight, ArrowRightLeft } from "lucide-vue-next";
import type { Transaction } from "~/types/types";
import { formatMoney } from "~/utils/money";

const props = defineProps<{ tx: Transaction }>();
const emit = defineEmits<{ edit: [] }>();

const { t } = useI18n();
const accounts = useAccounts();
const tags = useTags();

const kindIcon = computed(() => {
  switch (props.tx.kind) {
    case "INCOME":
      return ArrowDownLeft;
    case "EXPENSE":
      return ArrowUpRight;
    case "TRANSFER":
      return ArrowRightLeft;
  }
  return ArrowRightLeft;
});

const iconColor = computed(() => {
  switch (props.tx.kind) {
    case "INCOME":
      return "var(--color-mcs-positive)";
    case "EXPENSE":
      return "var(--color-mcs-text)";
    case "TRANSFER":
      return "var(--color-mcs-tone-sky)";
  }
  return "var(--color-mcs-text)";
});

const iconBgStyle = computed(() => {
  switch (props.tx.kind) {
    case "INCOME":
      return { background: "rgba(0, 214, 143, 0.12)" };
    case "EXPENSE":
      return { background: "rgba(255, 255, 255, 0.06)" };
    case "TRANSFER":
      return { background: "rgba(155, 180, 206, 0.14)" };
  }
  return { background: "rgba(255, 255, 255, 0.06)" };
});

const amountLabel = computed(() => {
  const sign = props.tx.kind === "INCOME" ? 1 : props.tx.kind === "EXPENSE" ? -1 : 0;
  if (sign === 0) {
    // TRANSFER — no sign, just amount
    return formatMoney(props.tx.amountCents);
  }
  return formatMoney(sign * props.tx.amountCents, { signed: true });
});

const amountClass = computed(() => {
  if (props.tx.kind === "INCOME") return "text-mcs-positive";
  if (props.tx.kind === "EXPENSE") return "text-mcs-text";
  return "text-mcs-text-2";
});

const counterpartyText = computed(() => {
  const fromName =
    accounts.accounts.value.find((a) => a.id === props.tx.fromAccountId)?.name ??
    (props.tx.fromAccountId
      ? t("transactionListItem.unknownAccount")
      : t("transactionListItem.externalAccount"));
  const toName =
    accounts.accounts.value.find((a) => a.id === props.tx.toAccountId)?.name ??
    (props.tx.toAccountId
      ? t("transactionListItem.unknownAccount")
      : t("transactionListItem.externalAccount"));
  switch (props.tx.kind) {
    case "INCOME":
      return `→ ${toName}`;
    case "EXPENSE":
      return `${fromName} →`;
    case "TRANSFER":
      return `${fromName} → ${toName}`;
  }
  return "";
});

const defaultLabel = computed(() => {
  switch (props.tx.kind) {
    case "INCOME":
      return t("transactionListItem.kindIncome");
    case "EXPENSE":
      return t("transactionListItem.kindExpense");
    case "TRANSFER":
      return t("transactionListItem.kindTransfer");
  }
  return t("transactionListItem.fallbackLabel");
});

const formattedDate = computed(() => {
  try {
    return format(parseISO(props.tx.date), "MM-dd");
  } catch {
    return props.tx.date;
  }
});

function tagLabel(id: string): string {
  return tags.tags.value.find((t) => t.id === id)?.label ?? "";
}
</script>
