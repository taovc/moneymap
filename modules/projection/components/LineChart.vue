<template>
  <div ref="rootRef" class="relative w-full" :style="{ height: `${height}px` }">
    <svg
      ref="svgRef"
      :viewBox="`0 0 ${width} ${height}`"
      preserveAspectRatio="none"
      class="absolute inset-0 h-full w-full"
      @pointermove="onPointerMove"
      @pointerleave="onPointerLeave"
    >
      <!-- Y grid -->
      <g>
        <line
          v-for="(g, i) in gridLines"
          :key="`grid-${i}`"
          :x1="paddingX"
          :x2="width - paddingX"
          :y1="g.y"
          :y2="g.y"
          stroke="rgba(255,255,255,0.05)"
          stroke-width="1"
        />
      </g>

      <!-- Y axis labels -->
      <g>
        <text
          v-for="(g, i) in gridLines"
          :key="`yl-${i}`"
          :x="paddingX - 8"
          :y="g.y + 3"
          text-anchor="end"
          class="fill-mcs-text-3"
          style="font-size: 9.5px; font-family: var(--font-mono);"
        >
          {{ g.label }}
        </text>
      </g>

      <!-- Monte-Carlo P10–P90 band (when bands provided) -->
      <path
        v-if="bandPath"
        :d="bandPath"
        fill="rgba(155, 180, 206, 0.16)"
        stroke="none"
      />
      <path
        v-if="bandLineP10Path"
        :d="bandLineP10Path"
        fill="none"
        stroke="rgba(155, 180, 206, 0.55)"
        stroke-width="1"
        stroke-dasharray="3 3"
      />
      <path
        v-if="bandLineP90Path"
        :d="bandLineP90Path"
        fill="none"
        stroke="rgba(155, 180, 206, 0.55)"
        stroke-width="1"
        stroke-dasharray="3 3"
      />

      <!-- Per-account thin lines -->
      <path
        v-for="series in subSeries"
        :key="series.id"
        :d="series.path"
        fill="none"
        :stroke="series.color"
        stroke-width="1.5"
        stroke-linecap="round"
        stroke-linejoin="round"
        opacity="0.55"
      />

      <!-- Compare series (dashed) — one line per selected scenario -->
      <path
        v-for="(c, i) in compareSeriesPaths"
        :key="`cmp-${i}`"
        :d="c.path"
        fill="none"
        :stroke="c.color"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        stroke-dasharray="6 4"
        opacity="0.95"
      />

      <!-- Inflation-adjusted real-value line (dotted, muted) -->
      <path
        v-if="realPath"
        :d="realPath"
        fill="none"
        stroke="rgba(255,255,255,0.55)"
        stroke-width="1.5"
        stroke-linecap="round"
        stroke-linejoin="round"
        stroke-dasharray="2 4"
      />

      <!-- Total line (bold) -->
      <path
        :d="totalPath"
        fill="none"
        stroke="white"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
      />

      <!-- Goal reference lines -->
      <g v-if="props.goalLines && props.goalLines.length > 0">
        <g v-for="(g, i) in props.goalLines" :key="`goal-${i}`">
          <line
            :x1="paddingX"
            :x2="width - paddingX"
            :y1="yAt(g.cents)"
            :y2="yAt(g.cents)"
            :stroke="g.color ?? 'var(--color-mcs-warning)'"
            stroke-width="1.25"
            stroke-dasharray="5 4"
            opacity="0.85"
          />
          <text
            :x="width - paddingX - 4"
            :y="yAt(g.cents) - 4"
            text-anchor="end"
            :fill="g.color ?? 'var(--color-mcs-warning)'"
            style="font-size: 9.5px; font-family: var(--font-mono);"
          >
            {{ g.label }}
          </text>
        </g>
      </g>

      <!-- Total area gradient -->
      <defs>
        <linearGradient id="totalArea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="rgba(255,255,255,0.18)" />
          <stop offset="100%" stop-color="rgba(255,255,255,0)" />
        </linearGradient>
      </defs>
      <path :d="totalAreaPath" fill="url(#totalArea)" stroke="none" />

      <!-- Hover crosshair -->
      <g v-if="hoverIndex !== null">
        <line
          :x1="xAt(hoverIndex)"
          :x2="xAt(hoverIndex)"
          :y1="paddingY"
          :y2="height - paddingY"
          stroke="rgba(255,255,255,0.18)"
          stroke-width="1"
        />
        <circle
          :cx="xAt(hoverIndex)"
          :cy="yAt(props.totalSeries[hoverIndex])"
          r="4"
          fill="white"
          stroke="rgba(0,0,0,0.6)"
          stroke-width="1.5"
        />
      </g>

      <!-- X axis ticks -->
      <g>
        <text
          v-for="t in xTicks"
          :key="`xt-${t.index}`"
          :x="xAt(t.index)"
          :y="height - paddingY + 14"
          text-anchor="middle"
          class="fill-mcs-text-3"
          style="font-size: 9.5px; font-family: var(--font-mono);"
        >
          {{ t.label }}
        </text>
      </g>
    </svg>

    <!-- Tooltip -->
    <div
      v-if="hoverIndex !== null"
      class="pointer-events-none absolute rounded-mcs border border-mcs-stroke-2 bg-mcs-bg-2/95 px-3 py-2 text-[11.5px] shadow-[var(--shadow-mcs-card-strong)] backdrop-blur-xl"
      :style="tooltipStyle"
    >
      <div class="mcs-label mb-1 text-[9.5px]">
        {{ monthLabels[hoverIndex] ?? "" }}
      </div>
      <div class="mcs-num text-[14px] font-semibold tracking-tight text-mcs-text">
        {{ formatMoney(totalSeries[hoverIndex] ?? 0) }}
      </div>
      <div
        v-if="hoverIndex > 0"
        class="mcs-num text-[10.5px]"
        :class="
          totalSeries[hoverIndex] - totalSeries[0] >= 0
            ? 'text-mcs-positive'
            : 'text-mcs-text-2'
        "
      >
        {{
          formatMoney(totalSeries[hoverIndex] - totalSeries[0], { signed: true })
        }}
        {{ $t("lineChart.tooltipSinceStart") }}
      </div>
      <div
        v-if="props.realSeries && props.realSeries[hoverIndex] !== undefined"
        class="mt-1 mcs-num text-[10.5px] text-mcs-text-3"
        :title="$t('lineChart.tooltipRealTitle')"
      >
        {{ $t("lineChart.tooltipReal") }}
        {{ formatMoney(props.realSeries[hoverIndex]) }}
      </div>
      <div
        v-for="(c, i) in compareSeriesPaths"
        :key="`tt-cmp-${i}`"
        class="mt-1 mcs-num text-[10.5px]"
        :style="{ color: c.color }"
      >
        <template v-if="(props.compareSeries?.[i]?.values[hoverIndex] !== undefined)">
          {{ c.label ?? $t("lineChart.compareDefault", { n: i + 1 }) }}:
          {{ formatMoney(props.compareSeries![i].values[hoverIndex]) }}
        </template>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { format, parseISO } from "date-fns";
import { formatMoney } from "~/utils/money";

interface SubSeries {
  id: string;
  values: number[];
  color: string;
  label: string;
}

interface GoalLine {
  /** Cents — drawn as a horizontal dashed reference line. */
  cents: number;
  label: string;
  /** CSS color or var(--…). Default: warning tone. */
  color?: string;
}

interface CompareSeries {
  /** Total cents at each month boundary (must align in length with totalSeries). */
  values: number[];
  color?: string;
  label?: string;
}

const props = defineProps<{
  /** Total wealth in cents at each month boundary (length = N+1). */
  totalSeries: number[];
  /** ISO month strings parallel to totalSeries. */
  months: string[];
  /** Optional sub-series for individual accounts. */
  subSeries?: SubSeries[];
  /** Optional P10 percentile band (Monte-Carlo). */
  bandP10?: number[];
  /** Optional P90 percentile band (Monte-Carlo). */
  bandP90?: number[];
  /** Optional horizontal goal reference lines. */
  goalLines?: GoalLine[];
  /** Optional dashed comparison total lines (one per scenario). */
  compareSeries?: CompareSeries[];
  /**
   * Optional inflation-adjusted (real purchasing power) total series,
   * parallel to totalSeries. When provided, drawn as a dotted muted line
   * underneath the bold total — same shape, lower values.
   */
  realSeries?: number[];
  height?: number;
}>();

const rootRef = ref<HTMLDivElement | null>(null);
const svgRef = ref<SVGSVGElement | null>(null);
const hoverIndex = ref<number | null>(null);
const hoverX = ref<number>(0);
const hoverY = ref<number>(0);

const width = 1000; //  intrinsic viewBox width; SVG scales to container
const height = computed(() => props.height ?? 280);
const paddingX = 56;
const paddingY = 24;

// ── Y range ──
const yRange = computed(() => {
  const all: number[] = [...props.totalSeries];
  if (props.subSeries) {
    for (const s of props.subSeries) all.push(...s.values);
  }
  if (props.bandP10) all.push(...props.bandP10);
  if (props.bandP90) all.push(...props.bandP90);
  if (props.realSeries) all.push(...props.realSeries);
  if (props.compareSeries) {
    for (const c of props.compareSeries) all.push(...c.values);
  }
  if (props.goalLines) {
    for (const g of props.goalLines) all.push(g.cents);
  }
  if (all.length === 0) return { min: 0, max: 1 };
  let min = Math.min(...all);
  let max = Math.max(...all);
  if (min === max) {
    min -= 100_00;
    max += 100_00;
  } else {
    const pad = (max - min) * 0.1;
    min -= pad;
    max += pad;
  }
  return { min, max };
});

const monthLabels = computed(() =>
  props.months.map((m) => {
    try {
      return format(parseISO(`${m}-01`), "yyyy · MM");
    } catch {
      return m;
    }
  }),
);

// ── X / Y mapping ──
function xAt(i: number): number {
  const n = Math.max(1, props.totalSeries.length - 1);
  const innerW = width - paddingX * 2;
  return paddingX + (i / n) * innerW;
}

function yAt(value: number): number {
  const { min, max } = yRange.value;
  const innerH = height.value - paddingY * 2;
  if (max === min) return paddingY + innerH / 2;
  return paddingY + innerH - ((value - min) / (max - min)) * innerH;
}

// ── Path builders ──
function buildPath(values: number[]): string {
  if (values.length === 0) return "";
  let d = `M ${xAt(0)} ${yAt(values[0])}`;
  for (let i = 1; i < values.length; i++) {
    d += ` L ${xAt(i)} ${yAt(values[i])}`;
  }
  return d;
}

const totalPath = computed(() => buildPath(props.totalSeries));

const realPath = computed(() =>
  props.realSeries && props.realSeries.length > 0
    ? buildPath(props.realSeries)
    : "",
);

const COMPARE_PALETTE = [
  "var(--color-mcs-tone-amber)",
  "var(--color-mcs-tone-sky)",
  "var(--color-mcs-tone-coral)",
  "var(--color-mcs-tone-pine)",
  "var(--color-mcs-tone-violet)",
];

const compareSeriesPaths = computed(() => {
  const list = props.compareSeries ?? [];
  return list.map((c, i) => ({
    path: c.values.length > 0 ? buildPath(c.values) : "",
    color: c.color ?? COMPARE_PALETTE[i % COMPARE_PALETTE.length],
    label: c.label,
  }));
});

const bandLineP10Path = computed(() =>
  props.bandP10 && props.bandP10.length > 0
    ? buildPath(props.bandP10)
    : "",
);
const bandLineP90Path = computed(() =>
  props.bandP90 && props.bandP90.length > 0
    ? buildPath(props.bandP90)
    : "",
);

const bandPath = computed(() => {
  if (!props.bandP10 || !props.bandP90) return "";
  if (props.bandP10.length === 0 || props.bandP90.length === 0) return "";
  // Build closed band: P90 forward + P10 backward
  let d = `M ${xAt(0)} ${yAt(props.bandP90[0])}`;
  for (let i = 1; i < props.bandP90.length; i++) {
    d += ` L ${xAt(i)} ${yAt(props.bandP90[i])}`;
  }
  for (let i = props.bandP10.length - 1; i >= 0; i--) {
    d += ` L ${xAt(i)} ${yAt(props.bandP10[i])}`;
  }
  d += " Z";
  return d;
});

const totalAreaPath = computed(() => {
  if (props.totalSeries.length === 0) return "";
  let d = buildPath(props.totalSeries);
  d += ` L ${xAt(props.totalSeries.length - 1)} ${height.value - paddingY}`;
  d += ` L ${xAt(0)} ${height.value - paddingY} Z`;
  return d;
});

const subSeries = computed(() => {
  if (!props.subSeries) return [];
  return props.subSeries.map((s) => ({
    ...s,
    path: buildPath(s.values),
  }));
});

// ── Y grid ──
const gridLines = computed(() => {
  const { min, max } = yRange.value;
  const ticks = 5;
  const lines: { y: number; label: string }[] = [];
  for (let i = 0; i <= ticks; i++) {
    const v = min + ((max - min) * i) / ticks;
    lines.push({ y: yAt(v), label: shortMoney(v) });
  }
  return lines;
});

function shortMoney(cents: number): string {
  const eur = cents / 100;
  if (Math.abs(eur) >= 1000) {
    return `${(eur / 1000).toFixed(1)}k €`;
  }
  return `${Math.round(eur)} €`;
}

// ── X ticks ──
const xTicks = computed(() => {
  const n = props.totalSeries.length;
  if (n === 0) return [];
  // Show ~6 ticks max
  const stride = Math.max(1, Math.ceil(n / 6));
  const result: { index: number; label: string }[] = [];
  for (let i = 0; i < n; i += stride) {
    const m = props.months[i];
    if (!m) continue;
    try {
      result.push({ index: i, label: format(parseISO(`${m}-01`), "MM/yy") });
    } catch {
      result.push({ index: i, label: m });
    }
  }
  // Always include the last month
  if (result[result.length - 1]?.index !== n - 1) {
    const m = props.months[n - 1];
    try {
      result.push({
        index: n - 1,
        label: format(parseISO(`${m}-01`), "MM/yy"),
      });
    } catch {
      result.push({ index: n - 1, label: m });
    }
  }
  return result;
});

// ── Hover ──
function onPointerMove(ev: PointerEvent) {
  if (!svgRef.value) return;
  const rect = svgRef.value.getBoundingClientRect();
  const localX = ev.clientX - rect.left;
  const ratio = (localX - (paddingX / width) * rect.width) /
    (rect.width - (paddingX * 2 / width) * rect.width);
  const n = Math.max(1, props.totalSeries.length - 1);
  const idx = Math.round(Math.max(0, Math.min(1, ratio)) * n);
  hoverIndex.value = idx;
  hoverX.value = ev.clientX - rect.left;
  hoverY.value = ev.clientY - rect.top;
}

function onPointerLeave() {
  hoverIndex.value = null;
}

// Tooltip placed near hover, clamped to viewport edges
const tooltipStyle = computed(() => {
  const left = Math.max(8, Math.min((rootRef.value?.clientWidth ?? 0) - 180, hoverX.value + 12));
  const top = Math.max(8, hoverY.value - 50);
  return { left: `${left}px`, top: `${top}px` };
});
</script>
