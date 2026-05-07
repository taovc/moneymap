<template>
  <div ref="rootRef" class="relative w-full" :style="{ height: `${height}px` }">
    <svg
      :viewBox="`0 0 ${width} ${height}`"
      preserveAspectRatio="none"
      class="absolute inset-0 h-full w-full"
      @pointermove="onMove"
      @pointerleave="hover = null"
    >
      <!-- Y grid -->
      <line
        v-for="(g, i) in gridLines"
        :key="`g-${i}`"
        :x1="paddingX"
        :x2="width - paddingX"
        :y1="g.y"
        :y2="g.y"
        stroke="rgba(255,255,255,0.05)"
        stroke-width="1"
      />
      <text
        v-for="(g, i) in gridLines"
        :key="`gl-${i}`"
        :x="paddingX - 8"
        :y="g.y + 3"
        text-anchor="end"
        class="fill-mcs-text-3"
        style="font-size: 9.5px; font-family: var(--font-mono);"
      >
        {{ g.label }}
      </text>

      <!-- Bars -->
      <g v-for="(b, i) in bars" :key="`b-${i}`">
        <rect
          :x="b.xIn"
          :y="b.yIn"
          :width="barWidth"
          :height="b.hIn"
          rx="2"
          ry="2"
          fill="var(--color-mcs-positive)"
          fill-opacity="0.85"
        />
        <rect
          :x="b.xOut"
          :y="b.yOut"
          :width="barWidth"
          :height="b.hOut"
          rx="2"
          ry="2"
          fill="rgba(255,255,255,0.7)"
        />
      </g>

      <!-- X labels -->
      <text
        v-for="(l, i) in xLabels"
        :key="`xl-${i}`"
        :x="l.x"
        :y="height - paddingY + 14"
        text-anchor="middle"
        class="fill-mcs-text-3"
        style="font-size: 9.5px; font-family: var(--font-mono);"
      >
        {{ l.label }}
      </text>

      <!-- Hover crosshair -->
      <line
        v-if="hover !== null"
        :x1="hoverX"
        :x2="hoverX"
        :y1="paddingY"
        :y2="height - paddingY"
        stroke="rgba(255,255,255,0.15)"
        stroke-width="1"
      />
    </svg>

    <!-- Tooltip -->
    <div
      v-if="hover !== null && data[hover]"
      class="pointer-events-none absolute rounded-mcs border border-mcs-stroke-2 bg-mcs-bg-2/95 px-3 py-2 text-[11.5px] shadow-[var(--shadow-mcs-card-strong)] backdrop-blur-xl"
      :style="tooltipStyle"
    >
      <div class="mcs-label mb-1 text-[9.5px]">
        {{ data[hover]!.monthLabel }}
      </div>
      <div class="space-y-0.5">
        <div class="flex items-center gap-2">
          <span class="h-1.5 w-1.5 rounded-full bg-mcs-positive" />
          <span class="text-mcs-text-2">{{ $t("monthlyBars.tooltipInflow") }}</span>
          <span class="mcs-num text-mcs-positive">
            {{ formatMoney(data[hover]!.inflow) }}
          </span>
        </div>
        <div class="flex items-center gap-2">
          <span class="h-1.5 w-1.5 rounded-full bg-white/80" />
          <span class="text-mcs-text-2">{{ $t("monthlyBars.tooltipOutflow") }}</span>
          <span class="mcs-num text-mcs-text">
            {{ formatMoney(data[hover]!.outflow) }}
          </span>
        </div>
        <div class="flex items-center gap-2 border-t border-mcs-stroke pt-1">
          <span class="text-mcs-text-3">{{ $t("monthlyBars.tooltipNet") }}</span>
          <span
            class="mcs-num"
            :class="
              data[hover]!.inflow - data[hover]!.outflow >= 0
                ? 'text-mcs-positive'
                : 'text-mcs-text'
            "
          >
            {{
              formatMoney(data[hover]!.inflow - data[hover]!.outflow, {
                signed: true,
              })
            }}
          </span>
        </div>
      </div>
    </div>

    <!-- Legend -->
    <div
      class="absolute right-2 top-2 flex items-center gap-3 text-[10.5px] text-mcs-text-2"
    >
      <span class="flex items-center gap-1.5">
        <span class="h-2 w-3 rounded-sm bg-mcs-positive" />
        {{ $t("monthlyBars.legendInflow") }}
      </span>
      <span class="flex items-center gap-1.5">
        <span class="h-2 w-3 rounded-sm bg-white/80" />
        {{ $t("monthlyBars.legendOutflow") }}
      </span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { format, parseISO } from "date-fns";
import { formatMoney } from "~/utils/money";

interface MonthDatum {
  month: string; //  YYYY-MM
  monthLabel: string;
  inflow: number;
  outflow: number;
}

const props = defineProps<{
  data: MonthDatum[];
  height?: number;
}>();

const rootRef = ref<HTMLDivElement | null>(null);
const hover = ref<number | null>(null);
const hoverX = ref(0);
const hoverY = ref(0);

const width = 1000;
const height = computed(() => props.height ?? 220);
const paddingX = 56;
const paddingY = 22;

const yMax = computed(() => {
  if (props.data.length === 0) return 1;
  let m = 0;
  for (const d of props.data) {
    m = Math.max(m, d.inflow, d.outflow);
  }
  return m === 0 ? 100 : m * 1.12;
});

function yAt(value: number): number {
  const innerH = height.value - paddingY * 2;
  return paddingY + innerH - (value / yMax.value) * innerH;
}

function colWidth(): number {
  if (props.data.length === 0) return 0;
  return (width - paddingX * 2) / props.data.length;
}

const barWidth = computed(() => Math.max(4, colWidth() * 0.36));

interface Bar {
  xIn: number;
  yIn: number;
  hIn: number;
  xOut: number;
  yOut: number;
  hOut: number;
}

const bars = computed<Bar[]>(() => {
  const w = colWidth();
  const bw = barWidth.value;
  const baseline = height.value - paddingY;
  return props.data.map((d, i) => {
    const center = paddingX + w * (i + 0.5);
    const xIn = center - bw - 2;
    const xOut = center + 2;
    const yIn = yAt(d.inflow);
    const yOut = yAt(d.outflow);
    return {
      xIn,
      yIn,
      hIn: Math.max(1, baseline - yIn),
      xOut,
      yOut,
      hOut: Math.max(1, baseline - yOut),
    };
  });
});

const gridLines = computed(() => {
  const ticks = 4;
  const lines: { y: number; label: string }[] = [];
  for (let i = 0; i <= ticks; i++) {
    const v = (yMax.value * i) / ticks;
    lines.push({ y: yAt(v), label: shortMoney(v) });
  }
  return lines.reverse();
});

function shortMoney(cents: number): string {
  const eur = cents / 100;
  if (Math.abs(eur) >= 1000) return `${(eur / 1000).toFixed(1)}k €`;
  return `${Math.round(eur)} €`;
}

const xLabels = computed(() => {
  if (props.data.length === 0) return [];
  const stride = Math.max(1, Math.ceil(props.data.length / 6));
  const result: { x: number; label: string }[] = [];
  const w = colWidth();
  for (let i = 0; i < props.data.length; i += stride) {
    const m = props.data[i].month;
    try {
      result.push({
        x: paddingX + w * (i + 0.5),
        label: format(parseISO(`${m}-01`), "MM/yy"),
      });
    } catch {
      result.push({ x: paddingX + w * (i + 0.5), label: m });
    }
  }
  return result;
});

function onMove(ev: PointerEvent) {
  if (!rootRef.value) return;
  const rect = rootRef.value.getBoundingClientRect();
  const localX = ev.clientX - rect.left;
  // Map back to viewBox coords
  const viewboxX = (localX / rect.width) * width;
  const inner = viewboxX - paddingX;
  const w = colWidth();
  if (w <= 0) return;
  const idx = Math.max(0, Math.min(props.data.length - 1, Math.floor(inner / w)));
  hover.value = idx;
  hoverX.value = paddingX + w * (idx + 0.5);
  hoverY.value = ev.clientY - rect.top;
}

const tooltipStyle = computed(() => {
  const left = Math.max(
    8,
    Math.min((rootRef.value?.clientWidth ?? 0) - 180, hoverX.value + 12),
  );
  return { left: `${left}px`, top: "12px" };
});
</script>
