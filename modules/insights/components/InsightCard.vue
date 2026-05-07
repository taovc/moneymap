<template>
  <div
    class="flex items-start gap-3 rounded-mcs border border-mcs-stroke bg-white/[.03] p-4 transition hover:bg-white/[.05]"
  >
    <div
      class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
      :style="iconStyle"
    >
      <component :is="icon" :size="15" :stroke-width="1.75" />
    </div>
    <div class="min-w-0 flex-1">
      <div class="text-[13.5px] font-medium tracking-tight text-mcs-text">
        {{ insight.title }}
      </div>
      <div class="mt-1 text-[12px] leading-relaxed text-mcs-text-2">
        {{ insight.body }}
      </div>
      <NuxtLink
        v-if="insight.actionRoute && insight.actionLabel"
        :to="insight.actionRoute"
        class="mt-2.5 inline-flex items-center gap-1 rounded-mcs-pill bg-white/[.06] px-2.5 py-1 text-[11px] font-medium text-mcs-text transition hover:bg-white/[.10]"
      >
        {{ insight.actionLabel }}
        <ChevronRight :size="11" :stroke-width="2" />
      </NuxtLink>
    </div>
  </div>
</template>

<script setup lang="ts">
import {
  AlertTriangle,
  ChevronRight,
  Lightbulb,
  Sparkles,
} from "lucide-vue-next";
import type { Insight } from "~/utils/insights";

const props = defineProps<{ insight: Insight }>();

const icon = computed(() => {
  if (props.insight.severity === "warning") return AlertTriangle;
  if (props.insight.severity === "tip") return Lightbulb;
  return Sparkles;
});

const iconStyle = computed(() => {
  if (props.insight.severity === "warning") {
    return {
      background: "rgba(255, 91, 91, 0.14)",
      color: "var(--color-mcs-danger)",
    };
  }
  if (props.insight.severity === "tip") {
    return {
      background: "rgba(255, 181, 71, 0.14)",
      color: "var(--color-mcs-warning)",
    };
  }
  return {
    background: "rgba(155, 180, 206, 0.14)",
    color: "var(--color-mcs-tone-sky)",
  };
});
</script>
