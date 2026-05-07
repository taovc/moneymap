<template>
  <div class="space-y-3">
    <div class="rounded-mcs bg-white/[.03] px-4 py-3 text-[12px] text-mcs-text-2">
      <Info :size="13" :stroke-width="1.75" class="mr-1.5 inline -mt-px text-mcs-text-3" />
      {{ $t("csvImport.info") }}
    </div>

    <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <button
        type="button"
        class="flex items-center gap-3 rounded-mcs border border-mcs-stroke bg-white/[.02] p-4 text-left transition hover:border-white/15 hover:bg-white/[.05]"
        :class="{ 'cursor-not-allowed opacity-50': accounts.accounts.value.length === 0 }"
        :disabled="accounts.accounts.value.length === 0"
        @click="fileInput?.click()"
      >
        <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/[.06]">
          <FileSpreadsheet :size="14" :stroke-width="1.75" class="text-mcs-text" />
        </div>
        <div class="min-w-0 flex-1">
          <div class="text-[13px] font-medium text-mcs-text">
            {{ $t("csvImport.importTitle") }}
          </div>
          <div class="text-[11px] text-mcs-text-3">
            {{
              accounts.accounts.value.length === 0
                ? $t("csvImport.noAccountsHint")
                : $t("csvImport.importHint")
            }}
          </div>
        </div>
      </button>

      <div class="flex items-center gap-3 rounded-mcs border border-mcs-stroke bg-white/[.02] p-4">
        <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/[.06]">
          <BellRing :size="14" :stroke-width="1.75" class="text-mcs-text" />
        </div>
        <div class="min-w-0 flex-1">
          <div class="text-[13px] font-medium text-mcs-text">
            {{ $t("csvImport.monthlyReconcile") }}
          </div>
          <div class="text-[11px] text-mcs-text-3">
            {{ reconcileHint }}
          </div>
        </div>
      </div>
    </div>

    <input
      ref="fileInput"
      type="file"
      accept=".csv,text/csv"
      class="hidden"
      @change="onFileChosen"
    />

    <!-- Preview drawer -->
    <Drawer
      :visible="previewVisible"
      position="right"
      :modal="true"
      :dismissable="true"
      class="!bg-mcs-card-2 !text-mcs-text"
      @update:visible="previewVisible = $event"
    >
      <template #header>
        <div class="flex items-center gap-3">
          <div class="flex h-9 w-9 items-center justify-center rounded-full bg-white/5">
            <FileSpreadsheet
              :size="16"
              :stroke-width="1.75"
              class="text-mcs-text"
            />
          </div>
          <div>
            <div class="text-[15px] font-semibold tracking-tight">
              {{ $t("csvImport.previewTitle") }}
            </div>
            <div class="text-[12px] text-mcs-text-3">
              <template v-if="parsed">
                {{
                  $t("csvImport.previewMeta", {
                    dialect: DIALECT_LABEL[parsed.dialect],
                    count: parsed.transactions.length,
                  })
                }}
                <template v-if="parsed.unparsedRows">
                  {{ $t("csvImport.previewParseFails", { count: parsed.unparsedRows }) }}
                </template>
              </template>
            </div>
          </div>
        </div>
      </template>

      <div v-if="parsed" class="flex flex-col gap-5 px-1 pt-2">
        <!-- Target account -->
        <div>
          <label class="mcs-label mb-2 block">
            {{ $t("csvImport.targetAccount") }}
            <span class="text-mcs-warning">*</span>
          </label>
          <AccountSelect v-model="targetAccountId" />
        </div>

        <!-- Date range info -->
        <div
          v-if="parsed.dateRange"
          class="rounded-mcs bg-white/[.03] p-3 text-[12px] text-mcs-text-2"
        >
          <div class="mcs-label mb-1">{{ $t("csvImport.dateRange") }}</div>
          <span class="mcs-num">
            {{ parsed.dateRange.from }} → {{ parsed.dateRange.to }}
          </span>
        </div>

        <!-- Balance update -->
        <div class="rounded-mcs bg-white/[.03] p-3 space-y-2">
          <label class="mcs-label">{{ $t("csvImport.newBalance") }}</label>
          <div class="flex items-center gap-2">
            <span class="text-mcs-text-3">€</span>
            <MoneyInput
              v-model="newBalance"
              prefix=""
              :placeholder="$t('csvImport.newBalancePlaceholder')"
            />
          </div>
          <div class="text-[10.5px] text-mcs-text-3">
            {{ $t("csvImport.newBalanceHint") }}
          </div>
        </div>

        <!-- Transaction preview -->
        <div>
          <div class="mcs-label mb-2">{{ $t("csvImport.txPreview") }}</div>
          <div class="space-y-1 rounded-mcs border border-mcs-stroke">
            <div
              v-for="(tx, i) in parsed.transactions.slice(0, 20)"
              :key="i"
              class="flex items-center justify-between gap-2 border-b border-mcs-stroke px-3 py-2 text-[11.5px] last:border-b-0"
            >
              <div class="min-w-0 flex-1">
                <div class="truncate text-mcs-text">{{ tx.label || "—" }}</div>
                <div class="text-mcs-text-3 mcs-num">{{ tx.date }}</div>
              </div>
              <div
                class="mcs-num font-semibold"
                :class="
                  tx.amountCents > 0 ? 'text-mcs-positive' : 'text-mcs-text'
                "
              >
                {{ formatMoney(tx.amountCents, { signed: true }) }}
              </div>
            </div>
          </div>
        </div>

        <!-- Tag and import options -->
        <label
          class="flex cursor-pointer items-center justify-between rounded-mcs bg-white/[.03] px-3 py-2.5"
        >
          <div>
            <div class="text-[13px] font-medium text-mcs-text">
              {{ $t("csvImport.alsoImportTx") }}
            </div>
            <div class="text-[10.5px] text-mcs-text-3">
              {{ $t("csvImport.alsoImportTxSub") }}
            </div>
          </div>
          <ToggleSwitch v-model="importTransactions" />
        </label>
      </div>

      <template #footer>
        <div class="ml-auto flex items-center gap-2">
          <button class="mcs-pill" type="button" @click="previewVisible = false">
            {{ $t("common.cancel") }}
          </button>
          <button
            class="mcs-pill mcs-pill-primary"
            type="button"
            :disabled="!canApply"
            @click="onApply"
          >
            <Check :size="13" :stroke-width="2.5" />
            {{ $t("csvImport.apply") }}
          </button>
        </div>
      </template>
    </Drawer>
  </div>
</template>

<script setup lang="ts">
import {
  BellRing,
  Check,
  FileSpreadsheet,
  Info,
} from "lucide-vue-next";
import { differenceInDays, parseISO } from "date-fns";
import Drawer from "@/volt/Drawer.vue";
import ToggleSwitch from "@/volt/ToggleSwitch.vue";
import AccountSelect from "~/modules/accounts/components/AccountSelect.vue";
import MoneyInput from "~/modules/ui/components/MoneyInput.vue";
import {
  DIALECT_LABEL,
  parseCsv,
  type CsvParseResult,
} from "~/utils/csv-import";
import { centsToEur, eurToCents, formatMoney } from "~/utils/money";

const { t } = useI18n();
const fileInput = ref<HTMLInputElement | null>(null);
const previewVisible = ref(false);
const parsed = ref<CsvParseResult | null>(null);
const targetAccountId = ref<string | null>(null);
const newBalance = ref<number | null>(null);
const importTransactions = ref(false);

const accounts = useAccounts();
const transactions = useTransactions();

async function onFileChosen(ev: Event) {
  const input = ev.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  try {
    const text = await file.text();
    parsed.value = parseCsv(text);
    targetAccountId.value = accounts.accounts.value[0]?.id ?? null;
    newBalance.value = null;
    importTransactions.value = false;
    previewVisible.value = true;
  } catch (e) {
    alert(t("csvImport.parseError", { msg: (e as Error).message }));
  } finally {
    input.value = "";
  }
}

const canApply = computed(() => {
  if (!parsed.value) return false;
  if (!targetAccountId.value) return false;
  return (
    (newBalance.value !== null && newBalance.value !== undefined) ||
    importTransactions.value
  );
});

async function onApply() {
  if (!parsed.value || !targetAccountId.value) return;

  const acc = accounts.accounts.value.find(
    (a) => a.id === targetAccountId.value,
  );
  if (!acc) return;

  if (newBalance.value !== null && newBalance.value !== undefined) {
    await accounts.update(acc.id, {
      balanceCents: eurToCents(newBalance.value),
    });
  }

  if (importTransactions.value) {
    for (const tx of parsed.value.transactions) {
      const isIncome = tx.amountCents > 0;
      await transactions.create({
        date: tx.date,
        kind: isIncome ? "INCOME" : "EXPENSE",
        fromAccountId: isIncome ? undefined : acc.id,
        toAccountId: isIncome ? acc.id : undefined,
        amountCents: Math.abs(tx.amountCents),
        tagIds: [],
        label: tx.label || t("csvImport.importLabel"),
      });
    }
  }

  previewVisible.value = false;
  parsed.value = null;
}

const reconcileHint = computed(() => {
  const list = accounts.accounts.value;
  if (list.length === 0) return t("csvImport.reconcileNoAccounts");
  const oldest = list.reduce((min, a) => {
    const d = parseISO(a.balanceAsOf);
    return d < min ? d : min;
  }, new Date());
  const days = differenceInDays(new Date(), oldest);
  if (days < 1) return t("csvImport.reconcileToday");
  if (days < 7) return t("csvImport.reconcileDays", { days });
  if (days < 30) return t("csvImport.reconcileWeek", { days });
  return t("csvImport.reconcileOverdue", { days });
});
</script>
