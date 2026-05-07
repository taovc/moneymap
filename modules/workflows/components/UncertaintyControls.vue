<template>
  <div class="rounded-mcs bg-white/[.03] p-3 space-y-3">
    <div class="flex items-baseline justify-between">
      <div>
        <div class="text-[12px] font-medium text-mcs-text">
          {{ $t("uncertaintyControls.title") }}
        </div>
        <div class="mt-0.5 text-[10px] text-mcs-text-3">
          {{ $t("uncertaintyControls.subtitle") }}
        </div>
      </div>
      <span
        v-if="modelValue.volatilityPercent > 0 || modelValue.probabilityPercent < 100"
        class="rounded-mcs-pill bg-mcs-tone-sky/20 px-1.5 py-0.5 text-[9px] font-semibold tracking-wide text-mcs-tone-sky"
      >
        {{ $t("uncertaintyControls.randomBadge") }}
      </span>
    </div>

    <!-- Volatility -->
    <div>
      <div class="mb-1 flex items-baseline justify-between">
        <label class="mcs-label text-[10px]">{{ $t("uncertaintyControls.volatility") }}</label>
        <span class="mcs-num text-[10.5px] text-mcs-text-2">
          ±{{ modelValue.volatilityPercent.toFixed(0) }}%
        </span>
      </div>
      <input
        :value="modelValue.volatilityPercent"
        type="range"
        :min="0"
        :max="50"
        :step="1"
        class="mcs-range w-full"
        @input="onVolatility(($event.target as HTMLInputElement).valueAsNumber)"
      />
      <div class="mt-1 text-[10px] text-mcs-text-3">{{ volatilityHint }}</div>
    </div>

    <!-- Probability -->
    <div>
      <div class="mb-1 flex items-baseline justify-between">
        <label class="mcs-label text-[10px]">{{ $t("uncertaintyControls.probability") }}</label>
        <span class="mcs-num text-[10.5px] text-mcs-text-2">
          {{ modelValue.probabilityPercent.toFixed(0) }}%
        </span>
      </div>
      <input
        :value="modelValue.probabilityPercent"
        type="range"
        :min="0"
        :max="100"
        :step="5"
        class="mcs-range w-full"
        @input="onProbability(($event.target as HTMLInputElement).valueAsNumber)"
      />
      <div class="mt-1 text-[10px] text-mcs-text-3">{{ probabilityHint }}</div>
    </div>
  </div>
</template>

<script setup lang="ts">
interface Uncertainty {
  volatilityPercent: number;
  probabilityPercent: number;
}

const props = defineProps<{ modelValue: Uncertainty }>();
const emit = defineEmits<{ "update:modelValue": [v: Uncertainty] }>();
const { t } = useI18n();

function onVolatility(n: number) {
  emit("update:modelValue", {
    volatilityPercent: n,
    probabilityPercent: props.modelValue.probabilityPercent,
  });
}

function onProbability(n: number) {
  emit("update:modelValue", {
    volatilityPercent: props.modelValue.volatilityPercent,
    probabilityPercent: n,
  });
}

const volatilityHint = computed(() => {
  const v = props.modelValue.volatilityPercent;
  if (v === 0) return t("uncertaintyControls.volatility0");
  if (v <= 5) return t("uncertaintyControls.volatility5");
  if (v <= 15) return t("uncertaintyControls.volatility15");
  if (v <= 30) return t("uncertaintyControls.volatility30");
  return t("uncertaintyControls.volatilityHigh");
});

const probabilityHint = computed(() => {
  const p = props.modelValue.probabilityPercent;
  if (p === 100) return t("uncertaintyControls.probability100");
  if (p >= 80) return t("uncertaintyControls.probability80");
  if (p >= 30) return t("uncertaintyControls.probability30");
  if (p >= 10) return t("uncertaintyControls.probability10");
  return t("uncertaintyControls.probabilityLow");
});
</script>
