<template>
  <ClientOnly>
    <!-- ── Empty state: question-first onboarding ── -->
    <div v-if="totals.cardCount.value === 0" class="space-y-5 pt-2">
      <section class="mcs-card overflow-hidden p-5 md:p-8">
        <div class="mcs-label mb-2">{{ $t("onboarding.label") }}</div>
        <h1
          class="font-display text-[28px] font-semibold leading-tight tracking-tight md:text-[40px]"
        >
          {{ $t("onboarding.title1")
          }}<span class="text-mcs-positive">{{
            $t("onboarding.titleHighlight")
          }}</span
          >{{ $t("onboarding.title2") }}
        </h1>
        <p class="mt-2 max-w-xl text-[13px] leading-relaxed text-mcs-text-2 md:text-[14px]">
          {{ $t("onboarding.subtitle") }}
        </p>

        <div
          v-if="applying"
          class="mt-6 flex items-center gap-2 text-[13px] text-mcs-text-2"
        >
          <Loader2 :size="14" class="animate-spin" />
          {{ $t("onboarding.modeling") }}
        </div>

        <!-- Template cards -->
        <div
          v-else
          class="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3"
        >
          <button
            v-for="t in SCENARIO_TEMPLATES"
            :key="t.id"
            type="button"
            class="group flex flex-col items-start gap-3 rounded-mcs border border-mcs-stroke bg-white/[.02] p-5 text-left transition hover:border-white/20 hover:bg-white/[.05]"
            @click="onPickTemplate(t.id)"
          >
            <div class="flex h-10 w-10 items-center justify-center rounded-full bg-white/[.06] text-[18px]">
              {{ t.emoji }}
            </div>
            <div>
              <div class="text-[14px] font-semibold tracking-tight text-mcs-text">
                {{ t.title }}
              </div>
              <div class="mt-0.5 text-[11.5px] text-mcs-text-3">
                {{ t.subtitle }}
              </div>
            </div>
            <div class="text-[11.5px] leading-relaxed text-mcs-text-2">
              {{ t.description }}
            </div>
            <div
              class="mt-auto flex items-center gap-1 text-[11px] font-medium text-mcs-text-2 group-hover:text-mcs-text"
            >
              <Sparkles :size="11" :stroke-width="2" />
              {{ $t("onboarding.oneClick") }}
              <ChevronRight :size="11" :stroke-width="2" />
            </div>
          </button>
        </div>

        <!-- Skip -->
        <div class="mt-6 flex items-center justify-between gap-3 text-[12px] text-mcs-text-3">
          <div class="flex items-center gap-1.5">
            <ShieldCheck :size="12" :stroke-width="1.75" />
            {{ $t("onboarding.noUpload") }}
          </div>
          <NuxtLink
            to="/cards"
            class="hover:text-mcs-text-2"
          >
            {{ $t("onboarding.skipBlank") }}
          </NuxtLink>
        </div>
      </section>

      <!-- Why you're here -->
      <section class="mcs-card p-4 md:p-6">
        <div class="mcs-label mb-3">{{ $t("onboarding.whatIsThis") }}</div>
        <p class="text-[13px] leading-relaxed text-mcs-text-2 md:text-[13.5px]">
          {{ $t("onboarding.whatIsThisBody") }}
        </p>
        <div class="mt-4 flex flex-wrap gap-2">
          <span class="rounded-mcs-pill bg-white/[.05] px-2.5 py-1 text-[10.5px] text-mcs-text-2">
            {{ $t("onboarding.tagPrivacy") }}
          </span>
          <span class="rounded-mcs-pill bg-white/[.05] px-2.5 py-1 text-[10.5px] text-mcs-text-2">
            {{ $t("onboarding.tagFR") }}
          </span>
          <span class="rounded-mcs-pill bg-white/[.05] px-2.5 py-1 text-[10.5px] text-mcs-text-2">
            {{ $t("onboarding.tagMC") }}
          </span>
        </div>
      </section>
    </div>

    <!-- ── Has data: dashboard ── -->
    <div v-else class="space-y-5 pt-2">
      <section class="mcs-card p-5 md:p-8">
        <div class="mb-1 flex items-baseline gap-3">
          <h2
            class="font-display text-[34px] font-semibold leading-none tracking-tight md:text-[48px]"
          >
            {{ totals.totalLabel.value }}
          </h2>
          <ChevronDown :size="20" class="text-mcs-text-3" />
        </div>
        <p class="text-[13px] text-mcs-text-2">
          {{ $t("stats.totalWealth") }} ·
          {{ $t("dashboard.subtitleCards", { count: totals.cardCount.value }) }} ·
          {{ $t("dashboard.subtitleAccounts", { count: totals.accountCount.value }) }}
        </p>

        <div
          class="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-mcs bg-mcs-stroke md:mt-8 md:grid-cols-4"
        >
          <div
            v-for="stat in stats"
            :key="stat.label"
            class="bg-mcs-card-2 p-4 md:p-5"
          >
            <div class="mcs-label mb-2">{{ stat.label }}</div>
            <div class="mcs-num text-[20px] font-medium" :class="stat.color">
              {{ stat.value }}
            </div>
          </div>
        </div>

        <!-- Quick action: see the projection -->
        <div class="mt-6 flex flex-wrap items-center gap-2">
          <NuxtLink
            to="/projection"
            class="mcs-pill mcs-pill-primary"
          >
            <TrendingUp :size="13" :stroke-width="2.5" />
            {{ $t("dashboard.seeProjection") }}
          </NuxtLink>
          <NuxtLink to="/simulator" class="mcs-pill">
            <SlidersHorizontal :size="13" :stroke-width="2" />
            {{ $t("dashboard.runSim") }}
          </NuxtLink>
          <NuxtLink to="/insights" class="mcs-pill">
            <Sparkles :size="13" :stroke-width="2" />
            {{ $t("dashboard.getInsights") }}
          </NuxtLink>
        </div>
      </section>

      <!-- Account overview -->
      <section class="mcs-card p-4 md:p-6">
        <div class="mb-4 flex items-center justify-between">
          <div class="text-[15px] font-semibold tracking-tight">
            {{ $t("dashboard.accountsOverview") }}
          </div>
          <NuxtLink
            to="/cards"
            class="text-[12px] text-mcs-text-2 hover:text-mcs-text"
          >
            {{ $t("common.manageArrow") }}
          </NuxtLink>
        </div>
        <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <NuxtLink
            v-for="card in cards.cards.value"
            :key="card.id"
            to="/cards"
            class="flex items-center justify-between rounded-mcs bg-white/[.03] p-3 transition hover:bg-white/[.06]"
          >
            <div class="flex min-w-0 items-center gap-3">
              <div
                class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold tracking-wider"
                :style="cardSwatchStyle(card)"
              >
                {{ card.monogram ?? autoMonogram(card.name) }}
              </div>
              <div class="min-w-0">
                <div class="truncate text-[13px] font-medium text-mcs-text">
                  {{ card.name }}
                </div>
                <div class="text-[11px] text-mcs-text-3">
                  {{ $t("dashboard.comptesCount", { count: countsByCard[card.id] ?? 0 }) }}
                </div>
              </div>
            </div>
            <div class="mcs-num text-[14px] font-semibold text-mcs-text">
              {{ formatMoney(totalsByCard[card.id] ?? 0) }}
            </div>
          </NuxtLink>
        </div>
      </section>
    </div>
  </ClientOnly>
</template>

<script setup lang="ts">
// Timeline-first navigation: redirect "/" → "/projection" so the curve
// (with embedded onboarding when empty) is the canonical landing surface.
definePageMeta({
  middleware: [
    () => {
      if (typeof window !== "undefined") {
        return navigateTo("/projection", { replace: true });
      }
    },
  ],
});

import {
  ChevronDown,
  ChevronRight,
  Loader2,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  TrendingUp,
} from "lucide-vue-next";
import type { Card } from "~/types/types";
import { autoMonogram, isLightTone } from "~/utils/account-templates";
import { formatMoney } from "~/utils/money";
import { isAssetAccount } from "~/utils/wealth";
import { SCENARIO_TEMPLATES } from "~/utils/scenario-templates";

function cardSwatchStyle(card: Card) {
  const light = isLightTone(card.accentColor);
  return {
    background: `var(${card.accentColor})`,
    color: light ? "rgba(20,22,28,0.92)" : "rgba(255,255,255,0.95)",
  };
}

const { t } = useI18n();
const cards = useCards();
const accounts = useAccounts();
const totals = useTotals();
const template = useTemplate();
const router = useRouter();

const applying = ref(false);

onMounted(async () => {
  await totals.refresh();
});

const stats = computed(() => [
  {
    label: t("stats.monthlyNet"),
    value: totals.monthlyNetLabel.value,
    color:
      totals.monthlyNetCents.value > 0
        ? "text-mcs-positive"
        : totals.monthlyNetCents.value < 0
          ? "text-mcs-negative"
          : "text-mcs-text",
  },
  {
    label: t("stats.earnedYTD"),
    value: formatMoney(0, { signed: true }),
    color: "text-mcs-text-2",
  },
  {
    label: t("stats.savedYTD"),
    value: formatMoney(0, { signed: true }),
    color: "text-mcs-text-2",
  },
  {
    label: t("stats.projection12m"),
    value: totals.projection12mLabel.value,
    color: "text-mcs-text",
  },
]);

const wealth = useWealthMode();

const totalsByCard = computed<Record<string, number>>(() => {
  const map: Record<string, number> = {};
  for (const a of accounts.accounts.value) {
    if (!isAssetAccount(a, wealth.mode.value)) continue;
    map[a.cardId] = (map[a.cardId] ?? 0) + a.balanceCents;
  }
  return map;
});

const countsByCard = computed<Record<string, number>>(() => {
  const map: Record<string, number> = {};
  for (const a of accounts.accounts.value) {
    map[a.cardId] = (map[a.cardId] ?? 0) + 1;
  }
  return map;
});

async function onPickTemplate(id: string) {
  if (applying.value) return;
  applying.value = true;
  try {
    await template.apply(id);
    await totals.refresh();
    await router.push("/projection");
  } finally {
    applying.value = false;
  }
}
</script>
