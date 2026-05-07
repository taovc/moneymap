<template>
  <ClientOnly>
    <div class="space-y-6 pt-2">
      <PageGuideBanner
        page-key="cards"
        :icon="Wallet"
        :title="$t('cards.banner.title')"
        :body="$t('cards.banner.body')"
      />

      <!-- Auto-entrepreneur hint about reserved funds -->
      <div
        v-if="showReserveHint"
        class="mcs-card relative flex items-start gap-3 px-4 py-3 md:px-5"
      >
        <div
          class="flex h-9 w-9 shrink-0 items-center justify-center rounded-mcs bg-mcs-tone-amber/15 ring-1 ring-inset ring-mcs-tone-amber/20"
        >
          <Lock :size="14" :stroke-width="1.6" class="text-mcs-tone-amber" />
        </div>
        <div class="min-w-0 flex-1 pt-0.5">
          <div class="text-[13px] font-medium tracking-tight text-mcs-text">
            {{ $t("cards.reserveHint.title") }}
          </div>
          <div class="mt-0.5 text-[11.5px] leading-relaxed text-mcs-text-2">
            {{ $t("cards.reserveHint.body") }}
          </div>
        </div>
        <button
          type="button"
          :aria-label="$t('common.close')"
          class="absolute right-2 top-2 rounded-full p-1 text-mcs-text-3 transition hover:bg-white/[.05] hover:text-mcs-text-2"
          @click="dismissReserveHint"
        >
          <X :size="13" :stroke-width="1.75" />
        </button>
      </div>

      <!-- Card carousel -->
      <section class="mcs-card p-4 md:p-6">
        <div class="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <div class="text-[15px] font-semibold tracking-tight">
              {{ $t("cards.list.title") }}
            </div>
            <div class="text-[12px] text-mcs-text-3">
              {{
                $t("cards.list.totalsLine", {
                  count: cards.cards.value.length,
                  total: totalLabel,
                })
              }}
            </div>
          </div>
          <button
            type="button"
            class="mcs-pill mcs-pill-primary"
            @click="openNewCard"
          >
            <Plus :size="14" :stroke-width="2.5" />
            {{ $t("cards.list.addCard") }}
          </button>
        </div>

        <div v-if="cards.cards.value.length === 0">
          <PagePlaceholder
            :icon="Wallet"
            :title="$t('cards.empty.title')"
            :subtitle="$t('cards.empty.subtitle')"
          >
            <button
              class="mcs-pill mcs-pill-primary mt-2"
              type="button"
              @click="openNewCard"
            >
              <Plus :size="14" :stroke-width="2.5" />
              {{ $t("cards.empty.cta") }}
            </button>
          </PagePlaceholder>
        </div>

        <CardCarousel
          v-else
          :cards="cards.cards.value"
          :totals-by-card="totalsByCard"
          :counts-by-card="countsByCard"
          :active-card-id="activeCardId"
          @select="activeCardId = $event"
          @add="openNewCard"
        />
      </section>

      <!-- Accounts under selected card -->
      <section v-if="activeCard" class="mcs-card p-6">
        <div class="mb-4 flex items-center justify-between">
          <div>
            <div class="flex items-center gap-3">
              <div
                class="flex h-7 w-7 items-center justify-center rounded-full text-[10px] font-semibold tracking-wider"
                :style="cardSwatchStyle(activeCard)"
              >
                {{ activeCard.monogram ?? autoMonogram(activeCard.name) }}
              </div>
              <div class="text-[15px] font-semibold tracking-tight">
                {{ $t("cards.subAccounts.title", { name: activeCard.name }) }}
              </div>
            </div>
            <div class="mt-1 text-[12px] text-mcs-text-3">
              {{
                $t("cards.subAccounts.subtitle", {
                  count: accountsForCard.length,
                  total: activeCardTotal,
                })
              }}
            </div>
          </div>
          <div class="flex items-center gap-2">
            <button class="mcs-pill" type="button" @click="openEditCard">
              <Pencil :size="13" /> {{ $t("cards.subAccounts.editCard") }}
            </button>
            <button
              type="button"
              class="mcs-pill mcs-pill-primary"
              @click="openNewAccount"
            >
              <Plus :size="14" :stroke-width="2.5" />
              {{ $t("cards.subAccounts.addAccount") }}
            </button>
          </div>
        </div>

        <div v-if="accountsForCard.length === 0" class="py-12 text-center">
          <div
            class="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-white/[.05]"
          >
            <Layers :size="18" :stroke-width="1.75" class="text-mcs-text-3" />
          </div>
          <div class="text-[14px] text-mcs-text-2">
            {{ $t("cards.subAccountsEmpty.title") }}
          </div>
          <div class="mt-1 text-[12px] text-mcs-text-3">
            {{ $t("cards.subAccountsEmpty.subtitle") }}
          </div>
          <button
            class="mcs-pill mcs-pill-primary mt-4"
            type="button"
            @click="openNewAccount"
          >
            <Plus :size="14" :stroke-width="2.5" />
            {{ $t("cards.subAccountsEmpty.cta") }}
          </button>
        </div>

        <div v-else class="flex flex-col gap-1">
          <template v-for="group in accountGroups" :key="group.parent.id">
            <AccountListItem
              :account="group.parent"
              @edit="openEditAccount(group.parent)"
            />
            <AccountListItem
              v-for="mirror in group.mirrors"
              :key="mirror.id"
              :account="mirror"
              @edit="openEditAccount(mirror)"
            />
            <button
              v-if="group.parent.type !== 'DEBT'"
              type="button"
              class="ml-6 mr-3 mt-0.5 mb-1 flex items-center gap-1.5 self-start rounded-mcs px-2 py-1.5 text-[11px] text-mcs-text-3 transition hover:bg-white/[.04] hover:text-mcs-text-2"
              @click="openNewMirror(group.parent)"
            >
              <Plus :size="11" :stroke-width="1.75" />
              <Lock :size="10" :stroke-width="1.6" />
              {{ $t("cards.reserveCta", { name: group.parent.name }) }}
            </button>
          </template>
        </div>
      </section>

      <CardEditDrawer
        v-model:visible="cardDrawerVisible"
        :card="cardDrawerTarget"
        @saved="onSavedAny"
        @deleted="onCardDeleted"
      />

      <AccountEditDrawer
        v-if="activeCardId"
        v-model:visible="accountDrawerVisible"
        :card-id="activeCardId"
        :account="accountDrawerTarget"
        :preset-mirror-parent-id="accountDrawerMirrorParent"
        @saved="onSavedAny"
        @deleted="onSavedAny"
      />

      <QuickReconcileDrawer
        v-model:visible="reconcileVisible"
        @saved="onSavedAny"
      />

      <button
        v-if="accounts.accounts.value.length > 0"
        type="button"
        class="pointer-events-auto fixed bottom-[88px] right-3 z-40 flex items-center gap-2 rounded-mcs-pill border border-mcs-stroke-2 bg-mcs-card-2/95 px-4 py-2.5 text-[12.5px] font-medium text-mcs-text shadow-[var(--shadow-mcs-card-strong)] backdrop-blur-xl transition hover:border-white/20 md:bottom-6 md:right-6"
        :title="$t('cards.reconcile.tooltip')"
        @click="reconcileVisible = true"
      >
        <RefreshCcw :size="14" :stroke-width="2" class="text-mcs-accent" />
        {{ $t("cards.reconcile.label") }}
      </button>
    </div>
  </ClientOnly>
</template>

<script setup lang="ts">
import {
  Layers,
  Lock,
  Pencil,
  Plus,
  RefreshCcw,
  Wallet,
  X,
} from "lucide-vue-next";
import PagePlaceholder from "~/modules/ui/components/PagePlaceholder.vue";
import PageGuideBanner from "~/modules/ui/components/PageGuideBanner.vue";
import CardCarousel from "~/modules/accounts/components/CardCarousel.vue";
import AccountListItem from "~/modules/accounts/components/AccountListItem.vue";
import CardEditDrawer from "~/modules/accounts/components/CardEditDrawer.vue";
import AccountEditDrawer from "~/modules/accounts/components/AccountEditDrawer.vue";
import QuickReconcileDrawer from "~/modules/accounts/components/QuickReconcileDrawer.vue";
import type { Account, Card } from "~/types/types";
import { autoMonogram, isLightTone } from "~/utils/account-templates";
import { formatMoney } from "~/utils/money";
import { isAssetAccount, totalByMode } from "~/utils/wealth";

const { t } = useI18n();
useHead({
  title: t("cards.head.title"),
  meta: [{ name: "description", content: t("cards.head.description") }],
});

function cardSwatchStyle(card: Card) {
  const light = isLightTone(card.accentColor);
  return {
    background: `var(${card.accentColor})`,
    color: light ? "rgba(20,22,28,0.92)" : "rgba(255,255,255,0.95)",
  };
}

const cards = useCards();
const accounts = useAccounts();
const profile = useProfile();

const RESERVE_HINT_KEY = "mcs:hint:cards-reserve-ae";
const reserveHintDismissed = ref(true);

onMounted(() => {
  try {
    reserveHintDismissed.value =
      localStorage.getItem(RESERVE_HINT_KEY) === "1";
  } catch {
    reserveHintDismissed.value = false;
  }
});

const showReserveHint = computed(() => {
  if (reserveHintDismissed.value) return false;
  if (profile.profile.value?.status !== "AUTO_ENTREPRENEUR") return false;
  if (cards.cards.value.length === 0) return false;
  const hasMirror = accounts.accounts.value.some(
    (a) => !!a.mirrorOfAccountId,
  );
  return !hasMirror;
});

function dismissReserveHint() {
  reserveHintDismissed.value = true;
  try {
    localStorage.setItem(RESERVE_HINT_KEY, "1");
  } catch {
    // ignore
  }
}

const activeCardId = ref<string | null>(null);
const cardDrawerVisible = ref(false);
const cardDrawerTarget = ref<Card | null>(null);
const accountDrawerVisible = ref(false);
const accountDrawerTarget = ref<Account | null>(null);
const accountDrawerMirrorParent = ref<string | null>(null);
const reconcileVisible = ref(false);

onMounted(async () => {
  await Promise.all([
    cards.refresh(),
    accounts.refresh(),
    profile.refresh(),
  ]);
  if (!activeCardId.value && cards.cards.value.length > 0) {
    activeCardId.value = cards.cards.value[0].id;
  }
});

const activeCard = computed<Card | null>(
  () => cards.cards.value.find((c) => c.id === activeCardId.value) ?? null,
);

const accountsForCard = computed(() =>
  accounts.accounts.value.filter((a) => a.cardId === activeCardId.value),
);

interface AccountGroup {
  parent: Account;
  mirrors: Account[];
  reservedSum: number;
}

const accountGroups = computed<AccountGroup[]>(() => {
  const list = accountsForCard.value;
  const independents = list.filter((a) => !a.mirrorOfAccountId);
  return independents.map((parent) => {
    const mirrors = list.filter(
      (a) => a.mirrorOfAccountId === parent.id,
    );
    const reservedSum = mirrors.reduce((s, m) => s + m.balanceCents, 0);
    return { parent, mirrors, reservedSum };
  });
});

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

const activeCardTotal = computed(() => {
  const cents = totalsByCard.value[activeCardId.value ?? ""] ?? 0;
  return formatMoney(cents);
});

const totalLabel = computed(() => {
  const map: Record<string, number> = {};
  for (const a of accounts.accounts.value) map[a.id] = a.balanceCents;
  return formatMoney(
    totalByMode(map, accounts.accounts.value, wealth.mode.value),
  );
});

function openNewCard() {
  cardDrawerTarget.value = null;
  cardDrawerVisible.value = true;
}

function openEditCard() {
  if (!activeCard.value) return;
  cardDrawerTarget.value = activeCard.value;
  cardDrawerVisible.value = true;
}

function openNewAccount() {
  accountDrawerTarget.value = null;
  accountDrawerMirrorParent.value = null;
  accountDrawerVisible.value = true;
}

function openEditAccount(a: Account) {
  accountDrawerTarget.value = a;
  accountDrawerMirrorParent.value = null;
  accountDrawerVisible.value = true;
}

function openNewMirror(parent: Account) {
  activeCardId.value = parent.cardId;
  accountDrawerTarget.value = null;
  accountDrawerMirrorParent.value = parent.id;
  accountDrawerVisible.value = true;
}

async function onSavedAny() {
  await Promise.all([cards.refresh(), accounts.refresh()]);
  if (!activeCardId.value && cards.cards.value.length > 0) {
    activeCardId.value = cards.cards.value[cards.cards.value.length - 1].id;
  }
}

async function onCardDeleted() {
  await onSavedAny();
  if (
    activeCardId.value &&
    !cards.cards.value.some((c) => c.id === activeCardId.value)
  ) {
    activeCardId.value = cards.cards.value[0]?.id ?? null;
  }
}
</script>
