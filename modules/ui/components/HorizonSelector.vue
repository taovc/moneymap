<template>
  <div class="flex items-center gap-1 rounded-full bg-white/[.04] p-1">
    <button
      v-for="opt in resolvedPresets"
      :key="opt.months"
      type="button"
      class="whitespace-nowrap rounded-full px-3 py-1.5 text-[11.5px] font-medium tracking-tight transition"
      :class="
        !customOpen && modelValue === opt.months
          ? 'bg-white/[.12] text-mcs-text'
          : 'text-mcs-text-2 hover:text-mcs-text'
      "
      @click="onPick(opt.months)"
    >
      {{ opt.label }}
    </button>

    <!-- Custom pill / input -->
    <div class="relative flex items-center gap-1">
      <button
        v-if="!customOpen"
        type="button"
        class="whitespace-nowrap rounded-full px-3 py-1.5 text-[11.5px] font-medium tracking-tight transition"
        :class="
          isCustomActive
            ? 'bg-white/[.12] text-mcs-text'
            : 'text-mcs-text-2 hover:text-mcs-text'
        "
        @click="openCustom"
      >
        <Pencil
          :size="11"
          :stroke-width="2"
          class="mr-1 inline -mt-px"
        />
        {{
          isCustomActive
            ? $t("horizonSelector.customMonths", { n: modelValue })
            : $t("horizonSelector.customLabel")
        }}
      </button>

      <div
        v-else
        class="flex items-center gap-1 rounded-full bg-white/[.10] pl-2 pr-1 py-0.5"
      >
        <input
          ref="inputRef"
          v-model.number="customDraft"
          type="number"
          :min="1"
          :max="600"
          step="1"
          class="w-16 bg-transparent text-[12px] text-mcs-text outline-none mcs-num"
          @keydown.enter.prevent="commitCustom"
          @keydown.escape.prevent="cancelCustom"
        />
        <span class="pr-1 text-[11px] text-mcs-text-3">
          {{ $t("horizonSelector.monthSuffix") }}
        </span>
        <button
          type="button"
          class="flex h-6 w-6 items-center justify-center rounded-full bg-white text-mcs-bg transition hover:bg-white/90 disabled:opacity-30"
          :disabled="!canCommit"
          @click="commitCustom"
        >
          <Check :size="11" :stroke-width="2.5" />
        </button>
        <button
          type="button"
          class="flex h-6 w-6 items-center justify-center rounded-full text-mcs-text-3 transition hover:bg-white/10 hover:text-mcs-text"
          @click="cancelCustom"
        >
          <X :size="11" :stroke-width="2" />
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Check, Pencil, X } from "lucide-vue-next";

const props = defineProps<{
  modelValue: number;
  presets?: { months: number; label: string }[];
}>();

const emit = defineEmits<{
  "update:modelValue": [v: number];
}>();

const { t } = useI18n();

const DEFAULT_PRESETS = computed(() => [
  { months: 6, label: t("horizonSelector.preset6m") },
  { months: 12, label: t("horizonSelector.preset1y") },
  { months: 36, label: t("horizonSelector.preset3y") },
  { months: 60, label: t("horizonSelector.preset5y") },
  { months: 180, label: t("horizonSelector.preset15y") },
]);

const resolvedPresets = computed(() => props.presets ?? DEFAULT_PRESETS.value);

const isCustomActive = computed(
  () => !resolvedPresets.value.some((p) => p.months === props.modelValue),
);

const customOpen = ref(false);
const customDraft = ref<number>(props.modelValue);
const inputRef = ref<HTMLInputElement | null>(null);

function onPick(months: number) {
  customOpen.value = false;
  emit("update:modelValue", months);
}

function openCustom() {
  customDraft.value = props.modelValue;
  customOpen.value = true;
  nextTick(() => {
    inputRef.value?.focus();
    inputRef.value?.select();
  });
}

const canCommit = computed(() => {
  const v = customDraft.value;
  return Number.isFinite(v) && v >= 1 && v <= 600;
});

function commitCustom() {
  if (!canCommit.value) return;
  emit("update:modelValue", Math.round(customDraft.value));
  customOpen.value = false;
}

function cancelCustom() {
  customOpen.value = false;
}
</script>
