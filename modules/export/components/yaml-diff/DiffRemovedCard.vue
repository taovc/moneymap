<template>
  <div
    class="rounded-mcs border border-mcs-danger/25 bg-mcs-danger/[.04] px-3 py-2"
  >
    <div class="flex flex-wrap items-baseline gap-x-2 gap-y-1">
      <span class="text-[13px] font-semibold text-mcs-text-2 line-through">
        {{ workflow.name }}
      </span>
      <span class="text-[10.5px] text-mcs-text-3">
        {{ kindLabel(workflow.kind) }} ·
        {{ summariseSchedule(workflow.schedule) }} ·
        {{ summariseAmount(workflow.amount) }}
      </span>
    </div>
    <div class="mt-1 text-[10.5px] text-mcs-text-3">
      {{ resolveAccount(workflow.fromAccountId) }} →
      {{ resolveAccount(workflow.toAccountId) }}
    </div>
  </div>
</template>

<script setup lang="ts">
import type { AmountMode, Schedule, TransactionKind, Workflow } from "~/types/types";

defineProps<{
  workflow: Workflow;
  resolveAccount: (id: string | undefined) => string;
}>();

function kindLabel(k: TransactionKind) {
  return k === "INCOME" ? "收入" : k === "EXPENSE" ? "支出" : "转账";
}
function summariseSchedule(s: Schedule): string {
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
      return `→ 父触发`;
  }
}
function summariseAmount(a: AmountMode): string {
  if (a.type === "FIXED") return `${(a.cents / 100).toFixed(2)} €`;
  return `${(a.ratio * 100).toFixed(0)}%`;
}
</script>
