<template>
  <div
    class="rounded-mcs border border-mcs-warning/30 bg-white/[.02] px-3 py-2"
  >
    <div class="flex flex-wrap items-baseline gap-x-2 gap-y-1">
      <span class="text-[13px] font-semibold text-mcs-text">
        {{ after.name }}
      </span>
      <span class="text-[10.5px] text-mcs-text-3">
        {{ changes.length }} 处改动
      </span>
    </div>

    <!-- Field-level diffs -->
    <div class="mt-2 flex flex-col gap-1">
      <div
        v-for="(c, i) in changes"
        :key="i"
        class="grid grid-cols-[64px_1fr] items-baseline gap-2 text-[11px]"
      >
        <span class="mcs-label text-[9.5px]">{{ c.label }}</span>
        <div class="flex flex-wrap items-center gap-1.5">
          <span class="text-mcs-text-3 line-through">{{ c.before }}</span>
          <ArrowRight :size="11" :stroke-width="2" class="text-mcs-text-3" />
          <span class="font-medium text-mcs-warning">{{ c.after }}</span>
        </div>
      </div>
    </div>

    <!-- AI rationale -->
    <div
      v-if="after.rationale"
      class="mt-2 rounded-mcs bg-white/[.03] px-2.5 py-1.5 text-[11px] leading-relaxed text-mcs-text-2"
    >
      <span class="text-[9.5px] font-semibold tracking-wider text-mcs-text-3">
        AI 理由
      </span>
      <div class="mt-0.5 whitespace-pre-wrap">{{ after.rationale }}</div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ArrowRight } from "lucide-vue-next";
import type { Workflow } from "~/types/types";
import type { WorkflowParseResult } from "~/utils/scenario-yaml";

interface FieldChange {
  field: string;
  label: string;
  before: string;
  after: string;
}

defineProps<{
  before: Workflow;
  after: WorkflowParseResult;
  changes: FieldChange[];
  resolveAccount: (id: string | undefined) => string;
  resolveWorkflow: (yamlId: string) => string;
  resolveTag: (id: string) => string;
}>();
</script>
