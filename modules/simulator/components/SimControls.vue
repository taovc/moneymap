<template>
  <div class="flex items-center gap-2">
    <!-- Step back -->
    <button
      type="button"
      class="flex h-9 w-9 items-center justify-center rounded-full bg-white/[.06] text-mcs-text transition hover:bg-white/[.12] disabled:opacity-30 disabled:cursor-not-allowed"
      :disabled="!canStepBack"
      :title="$t('simControls.stepBack')"
      @click="emit('stepBack')"
    >
      <SkipBack :size="14" :stroke-width="2" />
    </button>

    <!-- Play / Pause -->
    <button
      type="button"
      class="flex h-10 min-w-[52px] items-center justify-center gap-1.5 rounded-full bg-white text-mcs-bg transition hover:bg-white/90 disabled:opacity-30 disabled:cursor-not-allowed"
      :disabled="atEnd"
      :title="isRunning ? $t('simControls.pause') : $t('simControls.play')"
      @click="emit('togglePlay')"
    >
      <component
        :is="isRunning ? Pause : Play"
        :size="15"
        :stroke-width="2.25"
      />
    </button>

    <!-- Step forward -->
    <button
      type="button"
      class="flex h-9 w-9 items-center justify-center rounded-full bg-white/[.06] text-mcs-text transition hover:bg-white/[.12] disabled:opacity-30 disabled:cursor-not-allowed"
      :disabled="atEnd"
      :title="$t('simControls.stepForward')"
      @click="emit('stepOne')"
    >
      <SkipForward :size="14" :stroke-width="2" />
    </button>

    <!-- Reset -->
    <button
      type="button"
      class="flex h-9 w-9 items-center justify-center rounded-full bg-white/[.06] text-mcs-text transition hover:bg-white/[.12]"
      :title="$t('simControls.reset')"
      @click="emit('reset')"
    >
      <RotateCcw :size="13" :stroke-width="2" />
    </button>

    <!-- Speed pills -->
    <div class="ml-3 flex items-center gap-1 rounded-full bg-white/[.04] p-1">
      <button
        v-for="opt in SPEED_OPTIONS"
        :key="opt.value"
        type="button"
        class="whitespace-nowrap rounded-full px-3 py-1 text-[11.5px] font-medium tracking-tight transition"
        :class="
          speed === opt.value
            ? 'bg-white/[.12] text-mcs-text'
            : 'text-mcs-text-2 hover:text-mcs-text'
        "
        @click="emit('setSpeed', opt.value)"
      >
        {{ opt.label }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Pause, Play, RotateCcw, SkipBack, SkipForward } from "lucide-vue-next";
import type { SimulationSpeed } from "~/composables/useSimulation";

const { t } = useI18n();

const SPEED_OPTIONS = computed<{ value: SimulationSpeed; label: string }[]>(() => [
  { value: "step", label: t("simControls.speedStep") },
  { value: "normal", label: t("simControls.speedNormal") },
  { value: "fast", label: t("simControls.speedFast") },
]);

defineProps<{
  isRunning: boolean;
  speed: SimulationSpeed;
  canStepBack: boolean;
  atEnd: boolean;
}>();

const emit = defineEmits<{
  togglePlay: [];
  stepOne: [];
  stepBack: [];
  reset: [];
  setSpeed: [s: SimulationSpeed];
}>();
</script>
