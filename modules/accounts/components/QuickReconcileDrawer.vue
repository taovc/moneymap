<template>
  <Drawer
    :visible="visible"
    position="right"
    :modal="true"
    :dismissable="true"
    class="!bg-mcs-card-2 !text-mcs-text"
    @update:visible="emit('update:visible', $event)"
  >
    <template #header>
      <div class="flex items-center gap-3">
        <div
          class="flex h-9 w-9 items-center justify-center rounded-full bg-white/5"
        >
          <RefreshCcw :size="16" :stroke-width="1.75" class="text-mcs-text" />
        </div>
        <div>
          <div class="text-[15px] font-semibold tracking-tight">
            {{ $t("quickReconcile.title") }}
          </div>
          <div class="text-[12px] text-mcs-text-3">
            {{ $t("quickReconcile.subtitle") }}
          </div>
        </div>
      </div>
    </template>

    <div class="flex flex-col gap-5 px-1 pt-1">
      <div
        v-for="group in groups"
        :key="group.card.id"
        class="rounded-mcs-lg border border-mcs-stroke bg-white/[.02] p-3"
      >
        <div class="mb-2 flex items-center gap-2">
          <div
            class="flex h-6 w-6 items-center justify-center rounded-full text-[9px] font-semibold tracking-wider"
            :style="cardSwatchStyle(group.card)"
          >
            {{ group.card.monogram ?? autoMonogram(group.card.name) }}
          </div>
          <div class="flex-1 truncate text-[13px] font-medium">
            {{ group.card.name }}
          </div>
          <div class="text-[11px] text-mcs-text-3">
            {{
              $t("quickReconcile.accountCount", {
                count: group.accounts.length,
              })
            }}
          </div>
        </div>

        <div class="flex flex-col divide-y divide-mcs-stroke/40">
          <div
            v-for="row in group.accounts"
            :key="row.account.id"
            class="grid grid-cols-[1fr_auto] items-center gap-3 py-2.5"
          >
            <div class="min-w-0">
              <div class="truncate text-[13px] text-mcs-text">
                {{ row.account.name }}
              </div>
              <div class="text-[10.5px] text-mcs-text-3">
                {{ $t("quickReconcile.currentBalance") }}
                <span class="mcs-num">{{ formatMoney(row.account.balanceCents) }}</span>
                <span v-if="row.changed" class="ml-2 text-mcs-accent">
                  → <span class="mcs-num">{{ formatMoney(toCents(row.value)) }}</span>
                  ({{ deltaLabel(row) }})
                </span>
              </div>
            </div>
            <div class="w-[140px]">
              <MoneyInput
                v-model="row.value"
                :placeholder="(row.account.balanceCents / 100).toFixed(2)"
                allow-negative
              />
            </div>
          </div>
        </div>
      </div>
    </div>

    <template #footer>
      <div class="flex items-center justify-between gap-3 px-1">
        <div class="text-[11.5px] text-mcs-text-3">
          {{
            changedCount === 0
              ? $t("quickReconcile.noChanges")
              : $t("quickReconcile.changedSummary", { count: changedCount })
          }}
        </div>
        <div class="flex items-center gap-2">
          <button
            type="button"
            class="mcs-pill"
            @click="emit('update:visible', false)"
          >
            {{ $t("common.cancel") }}
          </button>
          <button
            type="button"
            class="mcs-pill mcs-pill-primary"
            :disabled="changedCount === 0 || saving"
            :class="(changedCount === 0 || saving) && 'opacity-50'"
            @click="save"
          >
            {{
              saving
                ? $t("quickReconcile.savingLabel")
                : $t("quickReconcile.applyButton")
            }}
          </button>
        </div>
      </div>
    </template>
  </Drawer>
</template>

<script setup lang="ts">
import { RefreshCcw } from "lucide-vue-next";
import Drawer from "@/volt/Drawer.vue";
import MoneyInput from "~/modules/ui/components/MoneyInput.vue";
import { useToast } from "primevue/usetoast";
import type { Account, Card } from "~/types/types";
import { autoMonogram, isLightTone } from "~/utils/account-templates";
import { formatMoney } from "~/utils/money";

interface Row {
  account: Account;
  value: number | null;
  changed: boolean;
}

const props = defineProps<{ visible: boolean }>();
const emit = defineEmits<{
  "update:visible": [v: boolean];
  saved: [];
}>();

const { t } = useI18n();
const cards = useCards();
const accounts = useAccounts();
const toast = useToast();

const rows = ref<Row[]>([]);
const saving = ref(false);

watch(
  () => props.visible,
  async (v) => {
    if (!v) return;
    await Promise.all([cards.refresh(), accounts.refresh()]);
    rows.value = accounts.accounts.value.map((a) => ({
      account: a,
      value: a.balanceCents / 100,
      changed: false,
    }));
  },
  { immediate: true },
);

watch(
  rows,
  (list) => {
    for (const r of list) {
      const next = toCents(r.value);
      r.changed = next !== r.account.balanceCents;
    }
  },
  { deep: true },
);

const groups = computed<{ card: Card; accounts: Row[] }[]>(() => {
  const map = new Map<string, Row[]>();
  for (const r of rows.value) {
    const list = map.get(r.account.cardId) ?? [];
    list.push(r);
    map.set(r.account.cardId, list);
  }
  const out: { card: Card; accounts: Row[] }[] = [];
  for (const c of cards.cards.value) {
    const list = map.get(c.id);
    if (list && list.length > 0) out.push({ card: c, accounts: list });
  }
  return out;
});

const changedCount = computed(() => rows.value.filter((r) => r.changed).length);

function toCents(v: number | null): number {
  if (v === null || v === undefined || Number.isNaN(v)) return 0;
  return Math.round(v * 100);
}

function deltaLabel(r: Row): string {
  const delta = toCents(r.value) - r.account.balanceCents;
  const sign = delta > 0 ? "+" : "";
  return `${sign}${formatMoney(delta)}`;
}

function cardSwatchStyle(card: Card) {
  const light = isLightTone(card.accentColor);
  return {
    background: `var(${card.accentColor})`,
    color: light ? "rgba(20,22,28,0.92)" : "rgba(255,255,255,0.95)",
  };
}

async function save() {
  if (changedCount.value === 0) return;
  saving.value = true;
  try {
    const updates = rows.value.filter((r) => r.changed);
    for (const r of updates) {
      await accounts.update(
        r.account.id,
        { balanceCents: toCents(r.value) },
        { skipRefresh: true },
      );
    }
    await accounts.refresh();
    toast.add({
      severity: "success",
      summary: t("quickReconcile.savedToast"),
      detail: t("quickReconcile.savedToastDetail", {
        count: updates.length,
      }),
      life: 2400,
    });
    emit("saved");
    emit("update:visible", false);
  } finally {
    saving.value = false;
  }
}
</script>
