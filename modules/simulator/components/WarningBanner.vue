<template>
  <div
    v-if="warnings.length"
    class="rounded-mcs border border-mcs-warning/30 bg-mcs-warning-soft px-4 py-3"
  >
    <div class="flex items-start gap-3">
      <div class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-mcs-warning/20">
        <AlertTriangle :size="15" :stroke-width="1.75" class="text-mcs-warning" />
      </div>
      <div class="flex-1 space-y-3">
        <div
          v-for="(w, idx) in warnings"
          :key="idx"
          class="space-y-2"
        >
          <div class="text-[13px] font-medium text-mcs-text">
            {{ w.message }}
          </div>
          <div v-if="w.suggestions?.length" class="flex flex-wrap gap-2">
            <button
              v-for="(s, i) in w.suggestions"
              :key="i"
              type="button"
              class="rounded-mcs-pill bg-white/[.10] px-3 py-1 text-[12px] font-medium text-mcs-text transition hover:bg-white/[.16]"
              @click="emit('action', { warning: w, suggestion: s })"
            >
              {{ s.label }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { AlertTriangle } from "lucide-vue-next";
import type { Warning, WarningSuggestion } from "~/utils/projection-engine";

defineProps<{ warnings: Warning[] }>();

const emit = defineEmits<{
  action: [payload: { warning: Warning; suggestion: WarningSuggestion }];
}>();
</script>
