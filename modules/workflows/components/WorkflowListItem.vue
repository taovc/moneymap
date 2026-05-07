<template>
  <div
    class="group flex cursor-pointer items-center gap-3 rounded-mcs px-3 py-3 transition hover:bg-white/[.04] md:gap-4 md:px-4"
    :class="{ 'opacity-50': !wf.enabled }"
    @click="emit('edit')"
  >
    <!-- Kind icon -->
    <div
      class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
      :style="iconBgStyle"
    >
      <component
        :is="kindIcon"
        :size="16"
        :stroke-width="1.75"
        :style="{ color: iconColor }"
      />
    </div>

    <!-- Name + path -->
    <div class="min-w-0 flex-1">
      <div class="flex items-center gap-2">
        <div class="truncate text-[14px] font-medium text-mcs-text">
          {{ wf.name }}
        </div>
        <span
          v-for="tagId in wf.tagIds.slice(0, 2)"
          :key="tagId"
          class="rounded-mcs-pill bg-white/[.05] px-2 py-0.5 text-[10px] font-medium tracking-wide text-mcs-text-2"
        >
          {{ tagLabel(tagId) }}
        </span>
      </div>
      <div class="truncate text-[12px] text-mcs-text-3">
        {{ scheduleText }} · {{ pathText }}
      </div>
    </div>

    <!-- Amount + toggle -->
    <div class="flex items-center gap-3">
      <div class="text-right">
        <div
          class="mcs-num text-[14px] font-semibold tracking-tight"
          :class="amountClass"
        >
          {{ amountLabel }}
        </div>
      </div>
      <button
        type="button"
        class="flex h-7 w-7 items-center justify-center rounded-full transition hover:bg-white/10"
        :title="wf.enabled ? $t('workflowListItem.tooltipPause') : $t('workflowListItem.tooltipEnable')"
        @click.stop="toggle"
      >
        <component
          :is="wf.enabled ? Pause : Play"
          :size="13"
          :stroke-width="2"
          class="text-mcs-text-2"
        />
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import {
  ArrowDownLeft,
  ArrowRightLeft,
  ArrowUpRight,
  Pause,
  Play,
} from "lucide-vue-next";
import type { Workflow } from "~/types/types";
import { describeAmount, describeSchedule } from "~/utils/workflow-engine";

const props = defineProps<{ wf: Workflow }>();
const emit = defineEmits<{ edit: []; toggle: [] }>();

const { t } = useI18n();
const accounts = useAccounts();
const tags = useTags();
const workflows = useWorkflows();

const kindIcon = computed(() => {
  switch (props.wf.kind) {
    case "INCOME":
      return ArrowDownLeft;
    case "EXPENSE":
      return ArrowUpRight;
    case "TRANSFER":
      return ArrowRightLeft;
  }
  return ArrowRightLeft;
});

const iconColor = computed(() => {
  switch (props.wf.kind) {
    case "INCOME":
      return "var(--color-mcs-positive)";
    case "EXPENSE":
      return "var(--color-mcs-text)";
    case "TRANSFER":
      return "var(--color-mcs-tone-sky)";
  }
  return "var(--color-mcs-text)";
});

const iconBgStyle = computed(() => {
  switch (props.wf.kind) {
    case "INCOME":
      return { background: "rgba(0, 214, 143, 0.12)" };
    case "EXPENSE":
      return { background: "rgba(255, 255, 255, 0.06)" };
    case "TRANSFER":
      return { background: "rgba(155, 180, 206, 0.14)" };
  }
  return { background: "rgba(255, 255, 255, 0.06)" };
});

const scheduleText = computed(() =>
  describeSchedule(props.wf.schedule, (id) =>
    workflows.workflows.value.find((w) => w.id === id)?.name ?? "",
  ),
);

const amountLabel = computed(() => {
  return describeAmount(props.wf.amount);
});

const amountClass = computed(() => {
  if (props.wf.kind === "INCOME") return "text-mcs-positive";
  if (props.wf.kind === "EXPENSE") return "text-mcs-text";
  return "text-mcs-text-2";
});

const pathText = computed(() => {
  const fromName =
    accounts.accounts.value.find((a) => a.id === props.wf.fromAccountId)?.name ??
    (props.wf.fromAccountId
      ? t("workflowListItem.unknownAccount")
      : t("workflowListItem.externalAccount"));
  const toName =
    accounts.accounts.value.find((a) => a.id === props.wf.toAccountId)?.name ??
    (props.wf.toAccountId
      ? t("workflowListItem.unknownAccount")
      : t("workflowListItem.externalAccount"));
  return `${fromName} → ${toName}`;
});

function tagLabel(id: string): string {
  return tags.tags.value.find((t) => t.id === id)?.label ?? "";
}

function toggle() {
  emit("toggle");
}
</script>
