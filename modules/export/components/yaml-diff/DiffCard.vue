<template>
  <div
    class="rounded-mcs border bg-white/[.02] px-3 py-2"
    :style="borderStyle"
  >
    <div class="flex flex-wrap items-baseline gap-x-2 gap-y-1">
      <span class="text-[13px] font-semibold text-mcs-text">{{ workflow.name }}</span>
      <span
        class="rounded-full px-1.5 py-0.5 text-[9px] font-semibold tracking-wider"
        :style="kindBadge"
      >
        {{ kindLabel(workflow.kind) }}
      </span>
      <span class="text-[10.5px] text-mcs-text-3">
        {{ summariseSchedule(workflow.schedule, resolveWorkflow) }}
      </span>
    </div>
    <div
      class="mt-1 flex flex-wrap items-center gap-x-2 text-[11px] text-mcs-text-2"
    >
      <span class="mcs-num text-mcs-text">{{ summariseAmount(workflow.amount) }}</span>
      <span class="text-mcs-text-3">·</span>
      <span>
        {{ resolveAccount(workflow.fromAccountId) }} →
        {{ resolveAccount(workflow.toAccountId) }}
      </span>
      <span v-if="workflow.tagIds.length" class="text-mcs-text-3">
        · 🏷 {{ workflow.tagIds.map(resolveTag).join(", ") }}
      </span>
    </div>
    <div
      v-if="workflow.rationale"
      class="mt-2 rounded-mcs bg-white/[.03] px-2.5 py-1.5 text-[11px] leading-relaxed text-mcs-text-2"
    >
      <span class="text-[9.5px] font-semibold tracking-wider text-mcs-text-3">
        AI 理由
      </span>
      <div class="mt-0.5 whitespace-pre-wrap">{{ workflow.rationale }}</div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { WorkflowParseResult } from "~/utils/scenario-yaml";
import type { AmountMode, Schedule, TransactionKind } from "~/types/types";

type Tone = "positive" | "warning";

const props = defineProps<{
  workflow: WorkflowParseResult;
  resolveAccount: (id: string | undefined) => string;
  resolveWorkflow: (yamlId: string) => string;
  resolveTag: (id: string) => string;
  tone: Tone;
}>();

const TONE_VAR: Record<Tone, string> = {
  positive: "--color-mcs-positive",
  warning: "--color-mcs-warning",
};

const borderStyle = computed(() => ({
  borderColor: `color-mix(in srgb, var(${TONE_VAR[props.tone]}), transparent 75%)`,
}));

const kindBadge = computed(() => {
  const k = props.workflow.kind;
  const v =
    k === "INCOME"
      ? "--color-mcs-positive"
      : k === "EXPENSE"
        ? "--color-mcs-text-2"
        : "--color-mcs-tone-sky";
  return {
    background: `color-mix(in srgb, var(${v}), transparent 85%)`,
    color: `var(${v})`,
  };
});

function kindLabel(k: TransactionKind) {
  return k === "INCOME" ? "收入" : k === "EXPENSE" ? "支出" : "转账";
}
function summariseSchedule(
  s: Schedule,
  resolveWorkflow: (yamlId: string) => string,
): string {
  switch (s.type) {
    case "MONTHLY":
      return `每月 ${s.dayOfMonth} 号`;
    case "QUARTERLY":
      return `每季 M${s.monthInQuarter}/${s.dayOfMonth}`;
    case "YEARLY":
      return `每年 ${s.month}/${s.dayOfMonth}`;
    case "CUSTOM_DATES":
      return `指定日 (${s.dates.length} 个)`;
    case "TRIGGERED_BY":
      return `→ 父触发 ${resolveWorkflow(s.workflowId)}`;
  }
}
function summariseAmount(a: AmountMode): string {
  if (a.type === "FIXED") return `${(a.cents / 100).toFixed(2)} €`;
  return `${(a.ratio * 100).toFixed(0)}% × ${a.basis === "TRIGGER_AMOUNT" ? "父级" : "源余额"}`;
}
</script>
