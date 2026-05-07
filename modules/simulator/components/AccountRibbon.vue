<template>
  <div class="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
    <div
      v-for="acc in accounts"
      :key="acc.id"
      class="flex items-center justify-between gap-3 rounded-mcs bg-white/[.03] px-3 py-2.5 transition"
      :class="[
        deltaSign(acc.id) > 0 && 'ring-1 ring-mcs-positive/30',
        deltaSign(acc.id) < 0 && 'ring-1 ring-white/15',
      ]"
    >
      <div class="flex min-w-0 items-center gap-2.5">
        <div
          class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
          :style="{
            background: `color-mix(in srgb, var(${meta(acc.type).tone}), transparent 78%)`,
            color: `var(${meta(acc.type).tone})`,
          }"
        >
          <component
            :is="meta(acc.type).icon"
            :size="14"
            :stroke-width="1.75"
          />
        </div>
        <div class="min-w-0">
          <div class="truncate text-[12.5px] font-medium text-mcs-text">
            {{ acc.name }}
          </div>
          <div
            v-if="deltaSign(acc.id) !== 0"
            class="text-[10.5px]"
            :class="
              deltaSign(acc.id) > 0
                ? 'text-mcs-positive'
                : 'text-mcs-text-3'
            "
          >
            {{ deltaLabel(acc.id) }}
          </div>
        </div>
      </div>
      <div class="text-right">
        <AnimatedAmount
          :cents="balances[acc.id] ?? 0"
          class="text-[14px] font-semibold tracking-tight"
          :class="
            (balances[acc.id] ?? 0) < 0
              ? 'text-mcs-text-2'
              : 'text-mcs-text'
          "
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { Account } from "~/types/types";
import { ACCOUNT_TYPE_META } from "~/utils/account-templates";
import { formatMoney } from "~/utils/money";
import AnimatedAmount from "./AnimatedAmount.vue";

const props = defineProps<{
  accounts: Account[];
  /** Current month-end balances. */
  balances: Record<string, number>;
  /** Previous month-end balances (for delta arrows). */
  prevBalances: Record<string, number>;
}>();

function meta(type: Account["type"]) {
  return ACCOUNT_TYPE_META[type];
}

function deltaSign(id: string): number {
  const cur = props.balances[id] ?? 0;
  const prev = props.prevBalances[id] ?? 0;
  return Math.sign(cur - prev);
}

function deltaLabel(id: string): string {
  const cur = props.balances[id] ?? 0;
  const prev = props.prevBalances[id] ?? 0;
  const diff = cur - prev;
  if (diff === 0) return "";
  return formatMoney(diff, { signed: true });
}
</script>
