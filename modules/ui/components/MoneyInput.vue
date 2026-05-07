<template>
  <div class="flex flex-col gap-1">
    <div
      class="flex items-center gap-2 rounded-mcs border border-mcs-stroke-2 bg-white/[.03] px-3 py-2 transition focus-within:border-white/30"
      :class="invalid && 'border-mcs-danger/40'"
    >
      <span v-if="prefix" class="text-[12px] text-mcs-text-3">{{
        prefix
      }}</span>
      <input
        ref="inputRef"
        type="text"
        inputmode="decimal"
        :value="text"
        :placeholder="placeholder ?? '0.00'"
        class="flex-1 bg-transparent text-[14px] text-mcs-text mcs-num placeholder-mcs-text-3 outline-none"
        @input="onInput(($event.target as HTMLInputElement).value)"
        @blur="commit"
        @keydown.enter.prevent="commit"
      />
    </div>
    <div
      v-if="hint"
      class="px-1 text-[10.5px]"
      :class="invalid ? 'text-mcs-danger' : 'text-mcs-text-3'"
    >
      {{ hint }}
    </div>
  </div>
</template>

<script setup lang="ts">
import { evalExpression, isExpression } from "~/utils/expr";

const props = defineProps<{
  /** EUR amount (not cents). */
  modelValue: number | null;
  prefix?: string;
  placeholder?: string;
  /** When false, treat negative results as invalid. Default true. */
  allowNegative?: boolean;
  /** Decimal places to show on commit. Default 2. */
  fractionDigits?: number;
}>();

const emit = defineEmits<{
  "update:modelValue": [v: number | null];
}>();

const inputRef = ref<HTMLInputElement | null>(null);
const text = ref<string>(formatPlain(props.modelValue));

// Sync from outside changes (only when input not focused, to avoid clobbering)
watch(
  () => props.modelValue,
  (v) => {
    if (document.activeElement === inputRef.value) return;
    text.value = formatPlain(v);
  },
);

// Live evaluation while typing
const evaluated = computed<{ value: number | null; isExpr: boolean }>(() => {
  const raw = text.value;
  if (raw === "") return { value: null, isExpr: false };
  const isExpr = isExpression(raw);
  // Allow lone leading minus while still typing (-)
  if (raw === "-" || raw.endsWith(".") || raw.endsWith(",")) {
    return { value: null, isExpr };
  }
  const value = evalExpression(raw);
  return { value, isExpr };
});

const invalid = computed(() => {
  const raw = text.value.trim();
  if (!raw) return false;
  if (raw === "-") return false;
  return evaluated.value.value === null;
});

const { t } = useI18n();

const hint = computed(() => {
  const { value, isExpr } = evaluated.value;
  if (invalid.value) return t("moneyInput.parseError");
  if (!isExpr) return undefined;
  if (value === null) return undefined;
  return `= ${formatHint(value)}`;
});

function formatHint(value: number): string {
  return value.toLocaleString("fr-FR", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: 0,
    maximumFractionDigits: props.fractionDigits ?? 2,
  });
}

function formatPlain(v: number | null): string {
  if (v === null || v === undefined) return "";
  if (Number.isNaN(v)) return "";
  // Use plain string with up to fractionDigits, no thousands separator
  // (so re-editing is easy).
  const fd = props.fractionDigits ?? 2;
  if (Number.isInteger(v)) return String(v);
  return Number(v.toFixed(fd)).toString();
}

function onInput(next: string) {
  text.value = next;
  // Emit live updates — null while expression is incomplete.
  if (next.trim() === "") {
    emit("update:modelValue", null);
    return;
  }
  const { value } = evaluated.value;
  if (value !== null) {
    emit("update:modelValue", value);
  }
}

function commit() {
  const raw = text.value.trim();
  if (raw === "") {
    emit("update:modelValue", null);
    text.value = "";
    return;
  }
  const value = evalExpression(raw);
  if (value === null) return; // leave invalid text for user to fix
  if (!props.allowNegative && value < 0) {
    text.value = "0";
    emit("update:modelValue", 0);
    return;
  }
  emit("update:modelValue", value);
  text.value = formatPlain(value);
}
</script>
