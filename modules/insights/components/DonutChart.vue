<template>
  <div class="relative w-full" :style="{ height: `${size}px` }">
    <svg
      :viewBox="`0 0 ${size} ${size}`"
      class="absolute inset-0 h-full w-full"
    >
      <!-- Background ring -->
      <circle
        :cx="cx"
        :cy="cy"
        :r="radius"
        fill="none"
        stroke="rgba(255,255,255,0.04)"
        :stroke-width="thickness"
      />
      <!-- Segments -->
      <path
        v-for="(seg, i) in segments"
        :key="`seg-${i}`"
        :d="seg.path"
        fill="none"
        :stroke="seg.color"
        :stroke-width="thickness"
        stroke-linecap="butt"
        :class="
          hoverIndex === i
            ? 'opacity-100'
            : hoverIndex !== null
              ? 'opacity-30'
              : 'opacity-90'
        "
        class="transition-opacity duration-150"
        @pointerenter="hoverIndex = i"
        @pointerleave="hoverIndex = null"
      />
    </svg>

    <!-- Center label -->
    <div
      class="pointer-events-none absolute inset-0 flex flex-col items-center justify-center"
    >
      <div class="mcs-label text-[10px]">{{ centerLabel }}</div>
      <div
        class="mcs-num text-[20px] font-semibold tracking-tight text-mcs-text"
      >
        {{ centerValue }}
      </div>
      <div
        v-if="hoverIndex !== null && slices[hoverIndex]"
        class="mt-1 max-w-[140px] truncate text-[11px] text-mcs-text-2"
      >
        {{ slices[hoverIndex]!.label }}
        <span class="mcs-num">
          ({{ Math.round(slices[hoverIndex]!.share * 100) }}%)
        </span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { TagSlice } from "~/utils/insights";
import { formatMoney } from "~/utils/money";

const props = defineProps<{
  slices: TagSlice[];
  size?: number;
  centerLabel?: string;
}>();

const size = computed(() => props.size ?? 220);
const cx = computed(() => size.value / 2);
const cy = computed(() => size.value / 2);
const thickness = 22;
const radius = computed(() => size.value / 2 - thickness / 2 - 6);

const hoverIndex = ref<number | null>(null);

const total = computed(() =>
  props.slices.reduce((s, x) => s + x.cents, 0),
);

const centerValue = computed(() => {
  if (hoverIndex.value !== null && props.slices[hoverIndex.value]) {
    return formatMoney(props.slices[hoverIndex.value]!.cents);
  }
  return formatMoney(total.value);
});

const { t } = useI18n();

const centerLabel = computed(() => {
  if (hoverIndex.value !== null && props.slices[hoverIndex.value]) {
    return t("donutChart.perBucket");
  }
  return props.centerLabel ?? t("donutChart.monthlyTotal");
});

interface Segment {
  path: string;
  color: string;
}

const segments = computed<Segment[]>(() => {
  if (total.value <= 0) return [];
  const r = radius.value;
  const result: Segment[] = [];
  let angle = -Math.PI / 2; //  start at top
  const gap = 0.012; //  small gap between segments
  for (const slice of props.slices) {
    if (slice.cents <= 0) continue;
    const sweep = (slice.cents / total.value) * Math.PI * 2;
    if (sweep < gap * 2) continue;
    const startAngle = angle + gap;
    const endAngle = angle + sweep - gap;
    const sx = cx.value + r * Math.cos(startAngle);
    const sy = cy.value + r * Math.sin(startAngle);
    const ex = cx.value + r * Math.cos(endAngle);
    const ey = cy.value + r * Math.sin(endAngle);
    const largeArc = endAngle - startAngle > Math.PI ? 1 : 0;
    result.push({
      path: `M ${sx} ${sy} A ${r} ${r} 0 ${largeArc} 1 ${ex} ${ey}`,
      color: slice.color,
    });
    angle += sweep;
  }
  return result;
});
</script>
