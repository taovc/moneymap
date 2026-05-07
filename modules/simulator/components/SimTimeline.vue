<template>
  <div class="flex flex-col gap-2">
    <div class="flex items-center justify-between">
      <span class="mcs-label">{{ startLabel }}</span>
      <span class="text-[12px] font-medium text-mcs-text">
        {{ currentLabel }}
      </span>
      <span class="mcs-label">{{ endLabel }}</span>
    </div>
    <div
      class="relative h-1.5 overflow-hidden rounded-full bg-white/[.06]"
    >
      <div
        class="absolute left-0 top-0 h-full rounded-full transition-[width] duration-300 ease-out"
        :style="{
          width: `${progress * 100}%`,
          background:
            'linear-gradient(90deg, var(--color-mcs-tone-mint), var(--color-mcs-tone-sky))',
        }"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { format, parseISO } from "date-fns";

const props = defineProps<{
  /** Index 0 = start, value of monthIndex. */
  current: number;
  /** Total ticks (horizon). */
  total: number;
  /** Current month iso "YYYY-MM" */
  currentMonth: string;
  /** Start month iso */
  startMonth: string;
  /** End month iso */
  endMonth: string;
}>();

const progress = computed(() => {
  if (props.total <= 0) return 0;
  return Math.min(1, props.current / props.total);
});

const fmt = (m: string) => {
  try {
    return format(parseISO(`${m}-01`), "yyyy · MM");
  } catch {
    return m;
  }
};

const startLabel = computed(() => fmt(props.startMonth));
const currentLabel = computed(() => fmt(props.currentMonth));
const endLabel = computed(() => fmt(props.endMonth));
</script>
