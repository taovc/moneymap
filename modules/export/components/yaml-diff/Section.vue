<template>
  <details
    class="rounded-mcs border bg-white/[.02]"
    :style="borderStyle"
    :open="defaultOpen"
  >
    <summary
      class="flex cursor-pointer items-center gap-2 px-3 py-2 text-[12px]"
    >
      <component
        :is="icon"
        :size="13"
        :stroke-width="1.75"
        :style="{ color: toneVar }"
      />
      <span class="font-semibold" :style="{ color: toneVar }">{{ title }}</span>
      <span class="mcs-num text-[11px]" :style="{ color: toneVar }">
        ({{ count }})
      </span>
      <ChevronDown
        :size="13"
        :stroke-width="1.75"
        class="ml-auto text-mcs-text-3 transition-transform group-open:rotate-180"
      />
    </summary>
    <div class="flex flex-col gap-1.5 px-2 pb-2 pt-0.5">
      <slot />
    </div>
  </details>
</template>

<script setup lang="ts">
import { ChevronDown } from "lucide-vue-next";
import type { Component } from "vue";

type Tone = "positive" | "warning" | "danger" | "muted";

const props = defineProps<{
  title: string;
  count: number;
  tone: Tone;
  icon: Component;
  defaultOpen?: boolean;
}>();

const TONE_VAR: Record<Tone, string> = {
  positive: "--color-mcs-positive",
  warning: "--color-mcs-warning",
  danger: "--color-mcs-danger",
  muted: "--color-mcs-text-3",
};

const toneVar = computed(() => `var(${TONE_VAR[props.tone]})`);
const borderStyle = computed(() => ({
  borderColor: `color-mix(in srgb, var(${TONE_VAR[props.tone]}), transparent 70%)`,
}));
</script>
