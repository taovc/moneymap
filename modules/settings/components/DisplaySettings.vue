<template>
  <div class="space-y-3">
    <!-- Net worth display mode -->
    <div class="rounded-mcs bg-white/[.03] p-4">
      <div class="mb-3 flex items-center justify-between gap-3">
        <div class="min-w-0">
          <div class="text-[13px] font-medium text-mcs-text">
            {{ $t("display.modeTitle") }}
          </div>
          <div class="mt-0.5 text-[11px] text-mcs-text-3">
            {{ $t("display.modeSubtitle") }}
          </div>
        </div>
      </div>
      <div class="flex items-center gap-1 rounded-full bg-white/[.04] p-1">
        <button
          type="button"
          class="flex-1 whitespace-nowrap rounded-full px-3 py-1.5 text-[12px] font-medium tracking-tight transition"
          :class="
            wealth.mode.value === 'cashflow'
              ? 'bg-white/[.12] text-mcs-text'
              : 'text-mcs-text-2 hover:text-mcs-text'
          "
          @click="wealth.setMode('cashflow')"
        >
          <Wallet :size="11" :stroke-width="2" class="mr-1 inline -mt-px" />
          {{ $t("display.cashflowMode") }}
        </button>
        <button
          type="button"
          class="flex-1 whitespace-nowrap rounded-full px-3 py-1.5 text-[12px] font-medium tracking-tight transition"
          :class="
            wealth.mode.value === 'total'
              ? 'bg-white/[.12] text-mcs-text'
              : 'text-mcs-text-2 hover:text-mcs-text'
          "
          @click="wealth.setMode('total')"
        >
          <Scale :size="11" :stroke-width="2" class="mr-1 inline -mt-px" />
          {{ $t("display.totalMode") }}
        </button>
      </div>
    </div>

    <!-- Inflation adjustment -->
    <div class="rounded-mcs bg-white/[.03] p-4">
      <div class="flex items-center justify-between gap-3">
        <div class="min-w-0">
          <div class="text-[13px] font-medium text-mcs-text">
            {{ $t("display.inflationTitle") }}
          </div>
          <div class="mt-0.5 text-[11px] text-mcs-text-3">
            {{ $t("display.inflationSubtitle") }}
          </div>
        </div>
        <button
          type="button"
          role="switch"
          :aria-checked="inflation.enabled.value"
          class="relative h-5 w-9 rounded-full transition"
          :class="
            inflation.enabled.value
              ? 'bg-mcs-tone-sky/70'
              : 'bg-white/[.10]'
          "
          @click="inflation.toggle()"
        >
          <span
            class="absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all"
            :style="{ left: inflation.enabled.value ? '18px' : '2px' }"
          />
        </button>
      </div>

      <div
        v-if="inflation.enabled.value"
        class="mt-3 border-t border-white/[.05] pt-3"
      >
        <div class="mb-2 flex items-center justify-between text-[11.5px]">
          <span class="text-mcs-text-2">{{ $t("display.inflationRate") }}</span>
          <span class="mcs-num font-medium text-mcs-text">
            {{ (inflation.rate.value * 100).toFixed(1) }}%
          </span>
        </div>
        <input
          type="range"
          :min="0"
          :max="0.08"
          :step="0.001"
          :value="inflation.rate.value"
          class="mcs-range w-full"
          @input="onRateInput($event)"
        />
        <div class="mt-1.5 flex items-center justify-between text-[10px] text-mcs-text-3">
          <span>{{ $t("display.inflationLow") }}</span>
          <span>{{ $t("display.inflationMid") }}</span>
          <span>{{ $t("display.inflationHigh") }}</span>
        </div>

        <div class="mt-3 flex flex-wrap gap-1.5">
          <button
            v-for="preset in PRESETS"
            :key="preset.value"
            type="button"
            class="rounded-mcs-pill bg-white/[.05] px-2.5 py-1 text-[10.5px] font-medium text-mcs-text-2 transition hover:bg-white/[.10] hover:text-mcs-text"
            :class="{
              'bg-white/[.12] text-mcs-text':
                Math.abs(inflation.rate.value - preset.value) < 0.0005,
            }"
            @click="inflation.setRate(preset.value)"
          >
            {{ preset.label }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Scale, Wallet } from "lucide-vue-next";

const { t } = useI18n();
const wealth = useWealthMode();
const inflation = useInflation();

onMounted(() => {
  inflation.ensureLoaded();
});

const PRESETS = computed(() => [
  { value: 0.015, label: t("display.preset15") },
  { value: 0.02, label: t("display.preset20") },
  { value: 0.025, label: t("display.preset25") },
  { value: 0.03, label: t("display.preset30") },
  { value: 0.05, label: t("display.preset50") },
]);

function onRateInput(ev: Event) {
  const v = parseFloat((ev.target as HTMLInputElement).value);
  if (!Number.isNaN(v)) inflation.setRate(v);
}
</script>

<style scoped>
.mcs-range {
  -webkit-appearance: none;
  appearance: none;
  height: 4px;
  border-radius: 999px;
  background: linear-gradient(to right,
    var(--color-mcs-tone-sky, #6dafe3) 0%,
    var(--color-mcs-tone-sky, #6dafe3) calc(var(--mcs-range-pct, 25%)),
    rgba(255, 255, 255, 0.08) calc(var(--mcs-range-pct, 25%)),
    rgba(255, 255, 255, 0.08) 100%);
  outline: none;
}

.mcs-range::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: white;
  cursor: pointer;
  border: 2px solid rgba(0, 0, 0, 0.2);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.25);
}

.mcs-range::-moz-range-thumb {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: white;
  cursor: pointer;
  border: 2px solid rgba(0, 0, 0, 0.2);
}
</style>
