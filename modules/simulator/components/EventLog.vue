<template>
  <div class="flex flex-col gap-1">
    <div
      v-if="events.length === 0"
      class="rounded-mcs bg-white/[.02] px-4 py-6 text-center text-[12.5px] text-mcs-text-3"
    >
      {{ $t("eventLog.empty") }}
    </div>

    <div
      v-for="ev in events"
      :key="ev.date + ev.label"
      class="group flex items-center gap-3 rounded-mcs px-3 py-2 transition hover:bg-white/[.03]"
    >
      <div
        class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full"
        :style="iconBgStyle(ev)"
      >
        <component
          :is="iconFor(ev)"
          :size="13"
          :stroke-width="1.75"
          :style="{ color: iconColor(ev) }"
        />
      </div>

      <div class="min-w-0 flex-1">
        <div class="flex items-center gap-2">
          <span class="truncate text-[12.5px] font-medium text-mcs-text">
            {{ ev.label }}
          </span>
          <span
            v-if="ev.redirectedFrom"
            class="rounded-mcs-pill bg-mcs-tone-sky/20 px-1.5 py-0.5 text-[9.5px] font-semibold tracking-wide text-mcs-tone-sky"
            :title="$t('eventLog.redirectedTooltip', { name: ev.redirectedFrom })"
          >
            {{ $t("eventLog.redirectedBadge") }}
          </span>
          <span
            v-if="ev.source !== 'INTEREST'"
            class="rounded-mcs-pill bg-white/[.05] px-1.5 py-0.5 text-[9.5px] font-semibold tracking-wide text-mcs-text-3"
          >
            {{
              ev.source === "WORKFLOW"
                ? $t("eventLog.sourceWorkflow")
                : $t("eventLog.sourceTransaction")
            }}
          </span>
        </div>
        <div class="text-[10.5px] text-mcs-text-3">
          {{ formatDay(ev.date) }} · {{ pathFor(ev) }}
        </div>
      </div>

      <div
        class="mcs-num text-[12.5px] font-medium tracking-tight"
        :class="amountClass(ev)"
      >
        {{ amountLabel(ev) }}
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { format, parseISO } from "date-fns";
import {
  ArrowDownLeft,
  ArrowRightLeft,
  ArrowUpRight,
  Coins,
} from "lucide-vue-next";
import type { Account } from "~/types/types";
import { formatMoney } from "~/utils/money";
import type { ExecutedEvent } from "~/utils/projection-engine";

const props = defineProps<{
  events: ExecutedEvent[];
  accounts: Account[];
}>();

const { t } = useI18n();

function nameOf(id: string | undefined): string {
  if (!id) return t("eventLog.externalAccount");
  return props.accounts.find((a) => a.id === id)?.name ?? t("eventLog.unknownAccount");
}

function pathFor(ev: ExecutedEvent): string {
  if (ev.source === "INTEREST") {
    return t("eventLog.interestLabel");
  }
  if (ev.fromAccountId && ev.toAccountId) {
    return `${nameOf(ev.fromAccountId)} → ${nameOf(ev.toAccountId)}`;
  }
  if (ev.toAccountId) return `→ ${nameOf(ev.toAccountId)}`;
  if (ev.fromAccountId) return `${nameOf(ev.fromAccountId)} →`;
  return "";
}

function iconFor(ev: ExecutedEvent) {
  if (ev.source === "INTEREST") return Coins;
  // Heuristic from net direction
  const accountIds = Object.keys(ev.net);
  if (accountIds.length === 1) {
    return ev.net[accountIds[0]] > 0 ? ArrowDownLeft : ArrowUpRight;
  }
  if (ev.fromAccountId && ev.toAccountId) return ArrowRightLeft;
  if (ev.toAccountId) return ArrowDownLeft;
  return ArrowUpRight;
}

function iconColor(ev: ExecutedEvent): string {
  if (ev.source === "INTEREST") {
    const totalInterest = Object.values(ev.net).reduce((s, v) => s + v, 0);
    return totalInterest >= 0
      ? "var(--color-mcs-positive)"
      : "var(--color-mcs-tone-coral)";
  }
  if (ev.fromAccountId && ev.toAccountId) {
    return "var(--color-mcs-tone-sky)";
  }
  if (ev.toAccountId) return "var(--color-mcs-positive)";
  return "var(--color-mcs-text)";
}

function iconBgStyle(ev: ExecutedEvent) {
  return {
    background: `color-mix(in srgb, ${iconColor(ev)}, transparent 80%)`,
  };
}

function amountClass(ev: ExecutedEvent): string {
  if (ev.source === "INTEREST") {
    const total = Object.values(ev.net).reduce((s, v) => s + v, 0);
    return total >= 0 ? "text-mcs-positive" : "text-mcs-text-2";
  }
  if (ev.fromAccountId && ev.toAccountId) return "text-mcs-text-2";
  if (ev.toAccountId) return "text-mcs-positive";
  return "text-mcs-text";
}

function amountLabel(ev: ExecutedEvent): string {
  if (ev.source === "INTEREST") {
    const total = Object.values(ev.net).reduce((s, v) => s + v, 0);
    return formatMoney(total, { signed: true });
  }
  if (ev.fromAccountId && ev.toAccountId) {
    // transfer — no sign
    return formatMoney(ev.amountCents);
  }
  if (ev.toAccountId) {
    return formatMoney(ev.amountCents, { signed: true });
  }
  // expense
  return formatMoney(-ev.amountCents, { signed: true });
}

function formatDay(iso: string): string {
  try {
    return format(parseISO(iso), "MM-dd");
  } catch {
    return iso;
  }
}
</script>
