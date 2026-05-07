<template>
  <div
    class="group flex cursor-pointer items-center gap-3 rounded-mcs px-3 py-3 transition hover:bg-white/[.04] md:gap-4 md:px-4"
    :class="
      isMirror
        ? 'ml-6 border-l border-dashed border-white/10 bg-white/[.015]'
        : ''
    "
    @click="emit('edit')"
  >
    <!-- Icon badge -->
    <div
      class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
      :style="{
        background: isMirror
          ? 'rgba(255,255,255,0.04)'
          : `color-mix(in srgb, var(${meta.tone}), transparent 78%)`,
        color: isMirror
          ? 'var(--color-mcs-text-2)'
          : `var(${meta.tone})`,
      }"
    >
      <Lock v-if="isMirror" :size="14" :stroke-width="1.6" />
      <component v-else :is="meta.icon" :size="17" :stroke-width="1.75" />
    </div>

    <!-- Name + type -->
    <div class="min-w-0 flex-1">
      <div class="flex items-center gap-2">
        <div class="truncate text-[14px] font-medium text-mcs-text">
          {{ account.name }}
        </div>
        <span
          v-if="isMirror"
          class="rounded-mcs-pill bg-white/[.05] px-2 py-0.5 text-[10px] font-semibold tracking-wide text-mcs-text-3"
        >
          {{ $t("accountListItem.mirrorBadge") }}
        </span>
        <span
          v-else-if="account.annualRate !== 0"
          class="rounded-mcs-pill bg-white/5 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-mcs-text-2"
          :title="
            account.taxOnInterest
              ? t('ratePill.tooltip', { gross: ratePercent, tax: taxPercentLabel, net: netRatePercent })
              : undefined
          "
        >
          {{ account.taxOnInterest ? $t("ratePill.netSuffix", { rate: netRatePercent }) : ratePercent }}
        </span>
      </div>
      <div class="text-[12px] text-mcs-text-3">
        <template v-if="isMirror">
          {{ $t("accountListItem.mirrorTypeLabel") }}
          <template v-if="parentName">
            · {{ $t("accountListItem.mirrorRelated", { name: parentName }) }}
          </template>
          <template v-if="reserveProgress !== null">
            · {{ $t("accountListItem.mirrorPercent", { pct: reserveProgress }) }}
          </template>
          <template v-if="deadlineLabel"> · {{ deadlineLabel }}</template>
        </template>
        <template v-else>
          {{ meta.label }}
          <template v-if="ceilingProgress !== null">
            · {{ $t("accountListItem.ceilingProgress", { pct: ceilingProgress }) }}
          </template>
        </template>
      </div>
    </div>

    <!-- Balance + progress -->
    <div class="text-right">
      <div class="mcs-num text-[16px] font-semibold tracking-tight text-mcs-text">
        {{ balanceLabel }}
        <span
          v-if="isMirror && account.reserveTargetCents"
          class="text-[11px] font-normal text-mcs-text-3"
        >
          / {{ formatMoney(account.reserveTargetCents) }}
        </span>
      </div>

      <!-- Ceiling progress (independent only) -->
      <div
        v-if="account.ceilingCents && !isMirror"
        class="mt-1.5 h-[3px] w-24 overflow-hidden rounded-full bg-white/[.06]"
      >
        <div
          class="h-full rounded-full transition-[width]"
          :style="{
            width: `${Math.min(100, ceilingProgress ?? 0)}%`,
            background:
              (ceilingProgress ?? 0) >= 90
                ? 'var(--color-mcs-warning)'
                : `var(${meta.tone})`,
          }"
        />
      </div>

      <!-- Reserve progress (mirror only) -->
      <div
        v-else-if="isMirror && reserveProgress !== null"
        class="mt-1.5 h-[3px] w-24 overflow-hidden rounded-full bg-white/[.06]"
      >
        <div
          class="h-full rounded-full transition-[width]"
          :style="{
            width: `${Math.min(100, reserveProgress)}%`,
            background:
              reserveProgress >= 100
                ? 'var(--color-mcs-positive)'
                : 'var(--color-mcs-text-2)',
          }"
        />
      </div>

      <!-- Reserved summary (independent parent that has mirror children) -->
      <div
        v-if="hasReserves"
        class="mt-1 flex items-center justify-end gap-1 text-[10.5px] text-mcs-text-3"
      >
        <Lock :size="10" :stroke-width="1.6" />
        <span>
          {{ $t("accountListItem.reserved") }}
          <span class="mcs-num font-medium text-mcs-text-2">
            {{ formatMoney(reservedSum) }}
          </span>
        </span>
        <span class="text-mcs-text-3">·</span>
        <span>
          {{ $t("accountListItem.available") }}
          <span
            class="mcs-num font-medium"
            :class="
              availableCents >= 0 ? 'text-mcs-text-2' : 'text-mcs-warning'
            "
          >
            {{ formatMoney(availableCents) }}
          </span>
        </span>
        <AlertTriangle
          v-if="availableCents < 0"
          :size="10"
          :stroke-width="1.75"
          class="ml-0.5 text-mcs-warning"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { AlertTriangle, Lock } from "lucide-vue-next";
import type { Account } from "~/types/types";
import { ACCOUNT_TYPE_META } from "~/utils/account-templates";
import { formatMoney } from "~/utils/money";

const props = defineProps<{ account: Account }>();
const emit = defineEmits<{ edit: [] }>();

const { t } = useI18n();
const accounts = useAccounts();

const meta = computed(() => ACCOUNT_TYPE_META[props.account.type]);
const isMirror = computed(() => !!props.account.mirrorOfAccountId);

const parentName = computed(() => {
  if (!props.account.mirrorOfAccountId) return null;
  return (
    accounts.accounts.value.find(
      (a) => a.id === props.account.mirrorOfAccountId,
    )?.name ?? null
  );
});

/** Mirror children of this account (only meaningful when this is independent) */
const mirrorChildren = computed(() => {
  if (isMirror.value) return [];
  return accounts.accounts.value.filter(
    (a) => a.mirrorOfAccountId === props.account.id,
  );
});

const reservedSum = computed(() =>
  mirrorChildren.value.reduce((s, m) => s + m.balanceCents, 0),
);

const availableCents = computed(
  () => props.account.balanceCents - reservedSum.value,
);

const hasReserves = computed(() => mirrorChildren.value.length > 0);

const balanceLabel = computed(() => formatMoney(props.account.balanceCents));

const ratePercent = computed(() => {
  const r = props.account.annualRate * 100;
  return `${r.toFixed(r % 1 === 0 ? 0 : 2)}%`;
});

const netRatePercent = computed(() => {
  const gross = props.account.annualRate;
  const tax = props.account.taxOnInterest ? (props.account.taxRate ?? 0) : 0;
  const net = gross * (1 - tax) * 100;
  return `${net.toFixed(net % 1 === 0 ? 0 : 2)}%`;
});

const taxPercentLabel = computed(() => {
  const r = (props.account.taxRate ?? 0) * 100;
  return `${r.toFixed(r % 1 === 0 ? 0 : 2)}%`;
});

const ceilingProgress = computed(() => {
  if (!props.account.ceilingCents) return null;
  return Math.round(
    (props.account.balanceCents / props.account.ceilingCents) * 100,
  );
});

const reserveProgress = computed(() => {
  if (!props.account.reserveTargetCents) return null;
  if (props.account.reserveTargetCents <= 0) return null;
  return Math.round(
    (props.account.balanceCents / props.account.reserveTargetCents) * 100,
  );
});

const deadlineLabel = computed(() => {
  const d = props.account.reserveDeadline;
  if (!d) return null;
  try {
    const date = new Date(`${d}T00:00:00`);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const diffDays = Math.round(
      (date.getTime() - today.getTime()) / (1000 * 60 * 60 * 24),
    );
    if (diffDays < 0)
      return t("accountListItem.deadlineExpired", { days: Math.abs(diffDays) });
    if (diffDays === 0) return t("accountListItem.deadlineToday");
    if (diffDays <= 60) return t("accountListItem.deadlineWithin", { days: diffDays });
    return t("accountListItem.deadlineUntil", { date: d });
  } catch {
    return t("accountListItem.deadlineUntil", { date: d });
  }
});
</script>
