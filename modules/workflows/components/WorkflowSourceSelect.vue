<template>
  <div>
    <Select
      :model-value="modelValue"
      :options="enrichedOptions"
      option-label="searchKey"
      option-value="id"
      fluid
      filter
      :filter-fields="['name', 'kindLabel']"
      auto-filter-focus
      reset-filter-on-hide
      :filter-placeholder="$t('workflowSourceSelect.searchPlaceholder')"
      :placeholder="placeholder ?? $t('workflowSourceSelect.placeholder')"
      class="w-full"
      @update:model-value="emit('update:modelValue', $event)"
    >
      <!-- Selected value display -->
      <template #value="{ value }">
        <template v-if="findOption(value)">
          <div class="flex items-center gap-2.5 py-0.5">
            <component
              :is="kindIcon(findOption(value)!.kind)"
              :size="13"
              :stroke-width="1.75"
              :style="{ color: kindColor(findOption(value)!.kind) }"
            />
            <span class="truncate text-[13px] font-medium text-mcs-text">
              {{ findOption(value)!.name }}
            </span>
            <span class="ml-auto mcs-num text-[11.5px] text-mcs-text-3">
              {{ findOption(value)!.amountLabel }}
            </span>
          </div>
        </template>
        <template v-else>
          <span class="text-mcs-text-3">{{
            placeholder ?? $t("workflowSourceSelect.placeholder")
          }}</span>
        </template>
      </template>

      <!-- Dropdown rows -->
      <template #option="{ option }">
        <div class="flex w-full items-center gap-3 py-1">
          <div
            class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full"
            :style="iconBgStyle((option as Enriched).kind)"
          >
            <component
              :is="kindIcon((option as Enriched).kind)"
              :size="13"
              :stroke-width="1.75"
              :style="{ color: kindColor((option as Enriched).kind) }"
            />
          </div>
          <div class="min-w-0 flex-1">
            <div class="flex items-center gap-2">
              <span class="truncate text-[13px] font-medium text-mcs-text">
                {{ (option as Enriched).name }}
              </span>
              <span
                v-if="(option as Enriched).isTriggered"
                class="rounded-full bg-mcs-tone-sky/20 px-1.5 py-0.5 text-[9.5px] font-semibold tracking-wider text-mcs-tone-sky"
                :title="$t('workflowSourceSelect.chainTooltip')"
              >
                {{ $t("workflowSourceSelect.chainBadge") }}
              </span>
              <span
                v-if="!(option as Enriched).enabled"
                class="rounded-full bg-white/[.06] px-1.5 py-0.5 text-[9.5px] font-semibold tracking-wider text-mcs-text-3"
              >
                {{ $t("workflowSourceSelect.disabledBadge") }}
              </span>
            </div>
            <div class="truncate text-[10.5px] text-mcs-text-3">
              {{ (option as Enriched).kindLabel }} ·
              {{ (option as Enriched).scheduleLabel }}
            </div>
          </div>
          <div
            class="mcs-num text-[12px] font-semibold tracking-tight text-mcs-text"
          >
            {{ (option as Enriched).amountLabel }}
          </div>
        </div>
      </template>

      <template #emptyfilter>
        <div class="px-3 py-6 text-center text-[12px] text-mcs-text-3">
          {{ $t("workflowSourceSelect.emptyFilter") }}
        </div>
      </template>

      <template #empty>
        <div class="px-3 py-6 text-center text-[12px] text-mcs-text-3">
          {{ $t("workflowSourceSelect.empty") }}
        </div>
      </template>
    </Select>
  </div>
</template>

<script setup lang="ts">
import {
  ArrowDownLeft,
  ArrowRightLeft,
  ArrowUpRight,
} from "lucide-vue-next";
import Select from "@/volt/Select.vue";
import type { TransactionKind, Workflow } from "~/types/types";
import { describeAmount, describeSchedule } from "~/utils/workflow-engine";

interface Enriched {
  id: string;
  name: string;
  kind: TransactionKind;
  kindLabel: string;
  enabled: boolean;
  isTriggered: boolean;
  scheduleLabel: string;
  amountLabel: string;
  searchKey: string;
}

const props = defineProps<{
  modelValue: string | null;
  excludeIds?: string[];
  placeholder?: string;
}>();
const emit = defineEmits<{
  "update:modelValue": [v: string | null];
}>();

const { t } = useI18n();
const workflowStore = useWorkflows();

function descendantsOf(id: string): Set<string> {
  const result = new Set<string>();
  const queue = [id];
  while (queue.length > 0) {
    const current = queue.shift()!;
    for (const w of workflowStore.workflows.value) {
      if (w.schedule.type !== "TRIGGERED_BY") continue;
      const parentId = (w.schedule as { workflowId: string }).workflowId;
      if (parentId !== current) continue;
      if (result.has(w.id)) continue;
      result.add(w.id);
      queue.push(w.id);
    }
  }
  return result;
}

const enrichedOptions = computed<Enriched[]>(() => {
  const all = workflowStore.workflows.value;
  const skip = new Set(props.excludeIds ?? []);
  for (const id of [...skip]) {
    for (const d of descendantsOf(id)) skip.add(d);
  }
  return all
    .filter((w) => !skip.has(w.id))
    .map((w) => ({
      id: w.id,
      name: w.name,
      kind: w.kind,
      kindLabel: kindLabelOf(w.kind),
      enabled: w.enabled,
      isTriggered: w.schedule.type === "TRIGGERED_BY",
      scheduleLabel: describeSchedule(w.schedule, (pid) =>
        all.find((x) => x.id === pid)?.name ?? "",
      ),
      amountLabel: describeAmount(w.amount),
      searchKey: `${w.name} ${kindLabelOf(w.kind)}`,
    }));
});

function findOption(id: string | null | undefined): Enriched | undefined {
  if (!id) return undefined;
  return enrichedOptions.value.find((o) => o.id === id);
}

function kindLabelOf(k: TransactionKind): string {
  if (k === "INCOME") return t("workflowSourceSelect.kindIncome");
  if (k === "EXPENSE") return t("workflowSourceSelect.kindExpense");
  return t("workflowSourceSelect.kindTransfer");
}

function kindIcon(k: TransactionKind) {
  if (k === "INCOME") return ArrowDownLeft;
  if (k === "EXPENSE") return ArrowUpRight;
  return ArrowRightLeft;
}

function kindColor(k: TransactionKind): string {
  if (k === "INCOME") return "var(--color-mcs-positive)";
  if (k === "EXPENSE") return "var(--color-mcs-text)";
  return "var(--color-mcs-tone-sky)";
}

function iconBgStyle(k: TransactionKind) {
  return {
    background: `color-mix(in srgb, ${kindColor(k)}, transparent 80%)`,
  };
}
</script>
