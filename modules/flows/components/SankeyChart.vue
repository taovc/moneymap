<template>
  <div ref="wrapRef" class="relative w-full" :style="{ height: `${height}px` }">
    <svg
      :viewBox="`0 0 ${width} ${height}`"
      preserveAspectRatio="xMidYMid meet"
      class="absolute inset-0 h-full w-full"
    >
      <!-- Gradient defs (one per link, source → target colour fade) -->
      <defs>
        <linearGradient
          v-for="(g, i) in gradients"
          :key="`g-${i}`"
          :id="g.id"
          x1="0"
          x2="1"
          y1="0"
          y2="0"
          gradientUnits="userSpaceOnUse"
          :x1.attr="g.x1"
          :x2.attr="g.x2"
        >
          <stop :offset="0" :stop-color="g.colorFrom" />
          <stop :offset="1" :stop-color="g.colorTo" />
        </linearGradient>
      </defs>

      <!-- Links -->
      <g>
        <path
          v-for="(l, i) in renderedLinks"
          :key="`l-${i}`"
          :d="l.path"
          :stroke="`url(#${l.gradientId})`"
          :stroke-width="Math.max(1, l.width)"
          fill="none"
          stroke-opacity="0.42"
          class="transition-[stroke-opacity] duration-150"
          :class="
            hover && hover.workflowId === l.workflowId
              ? '!stroke-opacity-90'
              : hover
                ? '!stroke-opacity-15'
                : ''
          "
          @pointerenter="hover = l"
          @pointerleave="hover = null"
        />
      </g>

      <!-- Nodes -->
      <g>
        <g v-for="n in renderedNodes" :key="n.id">
          <rect
            :x="n.x"
            :y="n.y"
            :width="n.width"
            :height="n.height"
            :fill="n.color"
            rx="3"
            ry="3"
          />
          <text
            :x="n.labelX"
            :y="n.labelY"
            :text-anchor="n.labelAnchor"
            class="fill-mcs-text"
            style="font-size: 11.5px;"
            dominant-baseline="middle"
          >
            {{ n.label }}
          </text>
          <text
            :x="n.labelX"
            :y="n.labelY + 14"
            :text-anchor="n.labelAnchor"
            class="fill-mcs-text-3 mcs-num"
            style="font-size: 9.5px;"
            dominant-baseline="middle"
          >
            {{ n.amountLabel }}{{ $t("sankeyChart.perMonthSuffix") }}
          </text>
        </g>
      </g>
    </svg>

    <!-- Tooltip -->
    <div
      v-if="hover"
      class="pointer-events-none absolute rounded-mcs border border-mcs-stroke-2 bg-mcs-bg-2/95 px-3 py-2 text-[11.5px] shadow-[var(--shadow-mcs-card-strong)] backdrop-blur-xl"
      :style="tooltipStyle"
    >
      <div class="font-medium text-mcs-text">{{ hover.workflowName }}</div>
      <div class="mt-0.5 text-mcs-text-3">
        {{ hover.sourceLabel }} → {{ hover.targetLabel }}
      </div>
      <div class="mt-1 mcs-num text-[14px] font-semibold tracking-tight text-mcs-text">
        {{ formatMoney(hover.value) }}{{ $t("sankeyChart.perMonthSuffix") }}
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { sankey, sankeyLinkHorizontal } from "d3-sankey";
import { ACCOUNT_TYPE_META } from "~/utils/account-templates";
import { formatMoney } from "~/utils/money";
import type { SankeyDataset, SankeyLink, SankeyNode } from "~/utils/sankey-data";
import type { Account } from "~/types/types";

const props = defineProps<{
  data: SankeyDataset;
  accounts: Account[];
  height?: number;
}>();

const wrapRef = ref<HTMLDivElement | null>(null);
const width = 1100; // intrinsic viewBox width
const height = computed(() => props.height ?? 460);
const margin = { top: 24, right: 200, bottom: 24, left: 200 };

interface RenderedNode {
  id: string;
  label: string;
  amountLabel: string;
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
  labelX: number;
  labelY: number;
  labelAnchor: "start" | "end";
  kind: SankeyNode["kind"];
}

interface RenderedLink {
  path: string;
  width: number;
  workflowId: string;
  workflowName: string;
  value: number;
  sourceLabel: string;
  targetLabel: string;
  gradientId: string;
}

interface Gradient {
  id: string;
  x1: number;
  x2: number;
  colorFrom: string;
  colorTo: string;
}

const hover = ref<RenderedLink | null>(null);

function colorForNode(n: SankeyNode): string {
  if (n.kind === "external-in") return "var(--color-mcs-positive)";
  if (n.kind === "external-out") return "var(--color-mcs-tone-coral)";
  // account
  const acc = props.accounts.find((a) => a.id === n.accountId);
  if (!acc) return "var(--color-mcs-tone-slate)";
  const tone = ACCOUNT_TYPE_META[acc.type].tone;
  return `var(${tone})`;
}

const layout = computed(() => {
  if (props.data.nodes.length === 0 || props.data.links.length === 0) {
    return { renderedNodes: [], renderedLinks: [], gradients: [] };
  }

  // Clone for d3-sankey (it mutates).
  const sankeyNodes = props.data.nodes.map((n) => ({ ...n }));
  const sankeyLinks = props.data.links.map((l) => ({ ...l }));

  const gen = sankey<SankeyNode, SankeyLink>()
    .nodeId((n) => n.id)
    .nodeWidth(14)
    .nodePadding(14)
    .extent([
      [margin.left, margin.top],
      [width - margin.right, height.value - margin.bottom],
    ]);

  const graph = gen({
    nodes: sankeyNodes as any,
    links: sankeyLinks as any,
  });

  const linkPath = sankeyLinkHorizontal();

  const gradients: Gradient[] = [];
  const renderedLinks: RenderedLink[] = graph.links.map((l, i) => {
    const id = `mcs-grad-${i}`;
    const sourceNode = l.source as SankeyNode & { x1: number };
    const targetNode = l.target as SankeyNode & { x0: number };
    gradients.push({
      id,
      x1: sourceNode.x1,
      x2: targetNode.x0,
      colorFrom: colorForNode(l.source as SankeyNode),
      colorTo: colorForNode(l.target as SankeyNode),
    });
    return {
      path: linkPath(l as any) ?? "",
      width: (l as any).width ?? 0,
      workflowId: (l as any).workflowId,
      workflowName: (l as any).workflowName,
      value: (l as any).value,
      sourceLabel: (l.source as SankeyNode).label,
      targetLabel: (l.target as SankeyNode).label,
      gradientId: id,
    };
  });

  // Sum incoming + outgoing per node for label
  const totals: Record<string, number> = {};
  for (const l of props.data.links) {
    totals[l.source] = (totals[l.source] ?? 0) + l.value;
    totals[l.target] = (totals[l.target] ?? 0) + l.value;
  }
  // For each node, the amount shown is the larger of in/out (typically equal for accounts).
  const inSum: Record<string, number> = {};
  const outSum: Record<string, number> = {};
  for (const l of props.data.links) {
    outSum[l.source] = (outSum[l.source] ?? 0) + l.value;
    inSum[l.target] = (inSum[l.target] ?? 0) + l.value;
  }

  const renderedNodes: RenderedNode[] = graph.nodes.map((n) => {
    const node = n as SankeyNode & {
      x0: number;
      x1: number;
      y0: number;
      y1: number;
    };
    const isLeft = node.x0 < width / 2;
    const labelAnchor: "start" | "end" = isLeft ? "end" : "start";
    const labelX = isLeft ? node.x0 - 10 : node.x1 + 10;
    const labelY = (node.y0 + node.y1) / 2;
    const total = Math.max(inSum[node.id] ?? 0, outSum[node.id] ?? 0);
    return {
      id: node.id,
      label: node.label,
      amountLabel: formatMoney(total),
      x: node.x0,
      y: node.y0,
      width: node.x1 - node.x0,
      height: Math.max(2, node.y1 - node.y0),
      color: colorForNode(node),
      labelX,
      labelY,
      labelAnchor,
      kind: node.kind,
    };
  });

  return { renderedNodes, renderedLinks, gradients };
});

const renderedNodes = computed(() => layout.value.renderedNodes);
const renderedLinks = computed(() => layout.value.renderedLinks);
const gradients = computed(() => layout.value.gradients);

// Tooltip placement — follow the cursor approximately
const tooltipStyle = computed(() => {
  // Position roughly at center of currently hovered link's path mid-point.
  // Without storing pointer position we just stick the tooltip to the
  // top-left of the wrapper for simplicity.
  return {
    left: "12px",
    top: "12px",
  };
});
</script>

<style scoped>
/* Tailwind 4 doesn't have stroke-opacity utilities — use direct attr selectors. */
path[stroke-opacity] {
  stroke-opacity: 0.42;
}
.\!stroke-opacity-90 {
  stroke-opacity: 0.9 !important;
}
.\!stroke-opacity-15 {
  stroke-opacity: 0.15 !important;
}
</style>
