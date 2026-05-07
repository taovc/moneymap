<template>
  <Select
    :model-value="modelValue"
    :options="options"
    option-label="name"
    option-value="id"
    fluid
    filter
    :filter-fields="['name', 'bankName', 'typeLabel']"
    auto-filter-focus
    reset-filter-on-hide
    :filter-placeholder="$t('accountSelect.searchPlaceholder')"
    :placeholder="placeholder ?? $t('accountSelect.placeholder')"
    class="w-full"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <template #emptyfilter>
      <div class="px-3 py-6 text-center text-[12px] text-mcs-text-3">
        {{ $t("accountSelect.emptyFilter") }}
      </div>
    </template>
    <!-- Selected value displayed in the trigger -->
    <template #value="{ value }">
      <template v-if="findAccount(value)">
        <div class="flex items-center gap-2.5 py-0.5">
          <div
            class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full"
            :style="iconStyle(findAccount(value)!)"
          >
            <component
              :is="meta(findAccount(value)!.type).icon"
              :size="13"
              :stroke-width="1.75"
            />
          </div>
          <div class="min-w-0 flex-1">
            <div class="truncate text-[13px] font-medium text-mcs-text">
              {{ findAccount(value)!.name }}
            </div>
            <div class="truncate text-[10.5px] text-mcs-text-3">
              {{ cardName(findAccount(value)!.cardId) }} ·
              <span class="mcs-num">
                {{ formatMoney(findAccount(value)!.balanceCents) }}
              </span>
            </div>
          </div>
        </div>
      </template>
      <template v-else>
        <span class="text-mcs-text-3">
          {{ placeholder ?? $t("accountSelect.placeholder") }}
        </span>
      </template>
    </template>

    <!-- Dropdown rows -->
    <template #option="{ option }">
      <div
        class="flex w-full items-center gap-3 py-1"
        :class="(option as Account).mirrorOfAccountId ? 'pl-4' : ''"
      >
        <div
          class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
          :style="iconStyle(option as Account)"
        >
          <Lock
            v-if="(option as Account).mirrorOfAccountId"
            :size="13"
            :stroke-width="1.6"
          />
          <component
            v-else
            :is="meta((option as Account).type).icon"
            :size="14"
            :stroke-width="1.75"
          />
        </div>
        <div class="min-w-0 flex-1">
          <div class="truncate text-[13px] font-medium text-mcs-text">
            {{ (option as Account).name }}
          </div>
          <div class="truncate text-[10.5px] text-mcs-text-3">
            {{ cardName((option as Account).cardId) }} ·
            <template v-if="(option as Account).mirrorOfAccountId">
              <span class="text-mcs-text-3">{{ $t("accountSelect.mirrorTag") }} ·</span>
              {{ parentName(option as Account) }}
            </template>
            <template v-else>
              {{ meta((option as Account).type).label }}
              <span
                v-if="(option as Account).annualRate !== 0"
                class="ml-1 rounded-full bg-white/[.06] px-1.5 py-0.5 text-[9.5px] font-semibold tracking-wide"
              >
                {{ ratePercent(option as Account) }}
              </span>
            </template>
          </div>
        </div>
        <div
          class="mcs-num text-[12.5px] font-semibold tracking-tight"
          :class="
            (option as Account).balanceCents < 0
              ? 'text-mcs-text-2'
              : 'text-mcs-text'
          "
        >
          {{ formatMoney((option as Account).balanceCents) }}
        </div>
      </div>
    </template>
  </Select>
</template>

<script setup lang="ts">
import { Lock } from "lucide-vue-next";
import Select from "@/volt/Select.vue";
import type { Account } from "~/types/types";
import { ACCOUNT_TYPE_META } from "~/utils/account-templates";
import { formatMoney } from "~/utils/money";

const props = defineProps<{
  modelValue: string | null;
  /** Optional filter — exclude these account ids from the list. */
  excludeIds?: string[];
  placeholder?: string;
}>();
const emit = defineEmits<{ "update:modelValue": [v: string | null] }>();

const { t } = useI18n();
const accountsStore = useAccounts();
const cardsStore = useCards();

const options = computed(() => {
  const ids = new Set(props.excludeIds ?? []);
  const all = accountsStore.accounts.value.filter((a) => !ids.has(a.id));

  // Reorder so each independent account is followed by its mirrors,
  // making the dropdown read like the cards page (parent → reserved pockets).
  const independents = all.filter((a) => !a.mirrorOfAccountId);
  const mirrorsByParent = new Map<string, Account[]>();
  for (const a of all) {
    if (!a.mirrorOfAccountId) continue;
    const arr = mirrorsByParent.get(a.mirrorOfAccountId) ?? [];
    arr.push(a);
    mirrorsByParent.set(a.mirrorOfAccountId, arr);
  }
  const orderedIds = new Set<string>();
  const ordered: Account[] = [];
  for (const indep of independents) {
    ordered.push(indep);
    orderedIds.add(indep.id);
    for (const m of mirrorsByParent.get(indep.id) ?? []) {
      ordered.push(m);
      orderedIds.add(m.id);
    }
  }
  // Orphan mirrors (parent missing or filtered out) — append last
  for (const a of all) {
    if (!orderedIds.has(a.id)) ordered.push(a);
  }

  // Decorate each account with searchable secondary fields so PrimeVue's
  // filter can match on bank name and account type (in addition to name).
  return ordered.map((a) => ({
    ...a,
    bankName: cardName(a.cardId),
    typeLabel: ACCOUNT_TYPE_META[a.type].label,
  }));
});

function parentName(a: Account): string {
  if (!a.mirrorOfAccountId) return "";
  return (
    accountsStore.accounts.value.find((x) => x.id === a.mirrorOfAccountId)
      ?.name ?? t("accountSelect.deletedParent")
  );
}

function findAccount(id: string | null): Account | undefined {
  if (!id) return undefined;
  return accountsStore.accounts.value.find((a) => a.id === id);
}

function cardName(cardId: string): string {
  return (
    cardsStore.cards.value.find((c) => c.id === cardId)?.name ??
    t("accountSelect.noCardLabel")
  );
}

function meta(t: Account["type"]) {
  return ACCOUNT_TYPE_META[t];
}

function iconStyle(a: Account) {
  const tone = meta(a.type).tone;
  return {
    background: `color-mix(in srgb, var(${tone}), transparent 78%)`,
    color: `var(${tone})`,
  };
}

function ratePercent(a: Account): string {
  const r = a.annualRate * 100;
  return `${r.toFixed(r % 1 === 0 ? 0 : 2)}%`;
}
</script>
