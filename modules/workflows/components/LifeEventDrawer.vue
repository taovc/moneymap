<template>
  <Drawer
    :visible="visible"
    position="right"
    :modal="true"
    :dismissable="true"
    class="!bg-mcs-card-2 !text-mcs-text"
    @update:visible="onVisibleChange"
  >
    <template #header>
      <div class="flex items-center gap-3">
        <div
          class="flex h-9 w-9 items-center justify-center rounded-full bg-white/5"
        >
          <Sparkles :size="16" :stroke-width="1.75" class="text-mcs-text" />
        </div>
        <div>
          <div class="text-[15px] font-semibold tracking-tight">
            {{ $t("lifeEvent.title") }}
          </div>
          <div class="text-[12px] text-mcs-text-3">
            {{ $t("lifeEvent.subtitle") }}
          </div>
        </div>
      </div>
    </template>

    <!-- ── Step 1: Picker ── -->
    <div v-if="!selected" class="grid grid-cols-2 gap-2 px-1 pt-1">
      <button
        v-for="ev in LIFE_EVENTS"
        :key="ev.id"
        type="button"
        class="flex flex-col gap-2 rounded-mcs-lg border border-mcs-stroke bg-white/[.03] p-3 text-left transition hover:border-white/15 hover:bg-white/[.06]"
        @click="select(ev.id)"
      >
        <div class="flex items-center gap-2">
          <div
            class="flex h-7 w-7 items-center justify-center rounded-full text-[16px]"
            :style="toneStyle(ev.tone)"
          >
            {{ ev.emoji }}
          </div>
          <div class="text-[13px] font-semibold tracking-tight">
            {{ ev.title }}
          </div>
        </div>
        <div class="text-[11px] text-mcs-text-3">{{ ev.subtitle }}</div>
      </button>
    </div>

    <!-- ── Step 2: Form ── -->
    <div v-else class="flex flex-col gap-4 px-1 pt-1">
      <!-- Header card -->
      <div
        class="flex items-start gap-3 rounded-mcs-lg border border-mcs-stroke bg-white/[.03] p-3"
      >
        <div
          class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[18px]"
          :style="toneStyle(selected.tone)"
        >
          {{ selected.emoji }}
        </div>
        <div class="min-w-0">
          <div class="text-[13px] font-semibold tracking-tight">
            {{ selected.title }}
          </div>
          <div class="mt-1 text-[11.5px] leading-relaxed text-mcs-text-3">
            {{ selected.description }}
          </div>
        </div>
      </div>

      <!-- Fields -->
      <div class="flex flex-col gap-3">
        <div
          v-for="f in selected.fields"
          :key="f.key"
          class="flex flex-col gap-1.5"
        >
          <label class="mcs-label">{{ f.label }}</label>

          <MoneyInput
            v-if="f.kind === 'amount'"
            :model-value="amountFor(f.key)"
            @update:model-value="setAmount(f.key, $event)"
            :prefix="'€'"
          />

          <InputNumber
            v-else-if="f.kind === 'duration-months'"
            :model-value="numberFor(f.key)"
            @update:model-value="(v) => setNumber(f.key, v ?? 0)"
            :min="1"
            :max="600"
            fluid
          />

          <DateInput
            v-else-if="f.kind === 'date'"
            :model-value="stringFor(f.key)"
            @update:model-value="setString(f.key, $event)"
          />

          <AccountSelect
            v-else-if="f.kind === 'account'"
            :model-value="stringFor(f.key)"
            @update:model-value="setString(f.key, String($event ?? ''))"
            :exclude-ids="debtAccountIds"
          />

          <div v-if="f.hint" class="text-[10.5px] text-mcs-text-3">
            {{ f.hint }}
          </div>
        </div>
      </div>

      <!-- Preview -->
      <div
        class="rounded-mcs border border-mcs-stroke bg-white/[.02] p-3 text-[11.5px] text-mcs-text-3"
      >
        <div class="mb-1.5 font-semibold text-mcs-text-2">
          {{ $t("lifeEvent.previewTitle") }}
        </div>
        <ul class="space-y-1">
          <li
            v-for="(b, i) in preview"
            :key="i"
            class="flex items-center gap-2"
          >
            <span
              class="inline-block h-1.5 w-1.5 rounded-full"
              :style="{
                background:
                  b.kind === 'INCOME'
                    ? 'var(--color-mcs-positive)'
                    : 'var(--color-mcs-text-3)',
              }"
            />
            <span class="truncate">{{ b.name }}</span>
            <span class="ml-auto mcs-num text-mcs-text">
              {{ formatMoney(b.amountCents) }}
            </span>
            <span class="text-mcs-text-3">{{ scheduleLabel(b) }}</span>
          </li>
        </ul>
      </div>
    </div>

    <template v-if="selected" #footer>
      <div class="flex items-center justify-between gap-2 px-1">
        <button type="button" class="mcs-pill" @click="back">
          <ArrowLeft :size="13" :stroke-width="2" /> {{ $t("lifeEvent.back") }}
        </button>
        <button
          type="button"
          class="mcs-pill mcs-pill-primary"
          :disabled="!canApply || saving"
          :class="(!canApply || saving) && 'opacity-50'"
          @click="apply"
        >
          {{
            saving
              ? $t("lifeEvent.applyingLabel")
              : $t("lifeEvent.applyButton", { count: preview.length })
          }}
        </button>
      </div>
    </template>
  </Drawer>
</template>

<script setup lang="ts">
import { ArrowLeft, Sparkles } from "lucide-vue-next";
import Drawer from "@/volt/Drawer.vue";
import InputNumber from "@/volt/InputNumber.vue";
import MoneyInput from "~/modules/ui/components/MoneyInput.vue";
import DateInput from "~/modules/ui/components/DateInput.vue";
import AccountSelect from "~/modules/accounts/components/AccountSelect.vue";
import { useToast } from "primevue/usetoast";
import { format } from "date-fns";
import {
  LIFE_EVENTS,
  findLifeEvent,
  type LifeEvent,
  type BuiltWorkflow,
} from "~/utils/life-events";
import { formatMoney } from "~/utils/money";

const props = defineProps<{ visible: boolean }>();
const emit = defineEmits<{
  "update:visible": [v: boolean];
  saved: [];
}>();

const { t } = useI18n();
const toast = useToast();
const accounts = useAccounts();
const lifeEvent = useLifeEvent();

const selectedId = ref<string | null>(null);
const params = ref<Record<string, number | string>>({});
const saving = ref(false);

const selected = computed<LifeEvent | null>(() =>
  selectedId.value ? findLifeEvent(selectedId.value) ?? null : null,
);

const assetAccountOptions = computed(() =>
  accounts.accounts.value.filter((a) => a.type !== "DEBT"),
);
const debtAccountIds = computed(() =>
  accounts.accounts.value.filter((a) => a.type === "DEBT").map((a) => a.id),
);

watch(
  () => props.visible,
  (v) => {
    if (v) {
      selectedId.value = null;
      params.value = {};
    }
  },
);

function onVisibleChange(v: boolean) {
  emit("update:visible", v);
}

function back() {
  selectedId.value = null;
  params.value = {};
}

function select(id: string) {
  const ev = findLifeEvent(id);
  if (!ev) return;
  selectedId.value = id;

  const today = format(new Date(), "yyyy-MM-dd");
  const defaults: Record<string, number | string> = {};
  for (const f of ev.fields) {
    switch (f.kind) {
      case "amount":
        defaults[f.key] = (f.defaultCents ?? 0) / 100;
        break;
      case "duration-months":
        defaults[f.key] = f.defaultMonths ?? 1;
        break;
      case "date": {
        if (f.defaultDateOffset === "next-month-1st") {
          const d = new Date();
          const nextFirst = new Date(d.getFullYear(), d.getMonth() + 1, 1);
          defaults[f.key] = format(nextFirst, "yyyy-MM-dd");
        } else {
          defaults[f.key] = today;
        }
        break;
      }
      case "account": {
        const first = assetAccountOptions.value[0];
        defaults[f.key] = first?.id ?? "";
        break;
      }
    }
  }
  params.value = defaults;
}

function amountFor(key: string): number | null {
  const v = params.value[key];
  if (typeof v === "number") return v;
  return null;
}

function setAmount(key: string, v: number | null) {
  params.value = { ...params.value, [key]: v ?? 0 };
}

function numberFor(key: string): number {
  const v = params.value[key];
  return typeof v === "number" ? v : 0;
}

function setNumber(key: string, v: number) {
  params.value = { ...params.value, [key]: v };
}

function stringFor(key: string): string {
  const v = params.value[key];
  return typeof v === "string" ? v : "";
}

function setString(key: string, v: string) {
  params.value = { ...params.value, [key]: v };
}

const paramsForBuild = computed<Record<string, number | string>>(() => {
  if (!selected.value) return {};
  const out: Record<string, number | string> = {};
  for (const f of selected.value.fields) {
    const v = params.value[f.key];
    if (f.kind === "amount") {
      out[f.key] = Math.round(((typeof v === "number" ? v : 0) || 0) * 100);
    } else {
      out[f.key] = v ?? "";
    }
  }
  return out;
});

const preview = computed<BuiltWorkflow[]>(() => {
  if (!selected.value) return [];
  try {
    return selected.value.build({ params: paramsForBuild.value });
  } catch {
    return [];
  }
});

const canApply = computed(() => {
  if (!selected.value) return false;
  if (preview.value.length === 0) return false;
  for (const f of selected.value.fields) {
    const v = params.value[f.key];
    if (f.kind === "amount" && (v === null || v === undefined)) return false;
    if (f.kind === "account" && !v) return false;
    if (f.kind === "date" && !v) return false;
    if (f.kind === "duration-months" && !v) return false;
  }
  return true;
});

function scheduleLabel(b: BuiltWorkflow): string {
  switch (b.schedule.type) {
    case "MONTHLY":
      return t("lifeEvent.scheduleMonthly", { day: b.schedule.dayOfMonth });
    case "YEARLY":
      return t("lifeEvent.scheduleYearly", {
        month: b.schedule.month,
        day: b.schedule.dayOfMonth,
      });
    case "CUSTOM_DATES":
      return t("lifeEvent.scheduleOnce", { date: b.schedule.dates[0] });
  }
}

function toneStyle(tone: LifeEvent["tone"]) {
  const map: Record<LifeEvent["tone"], string> = {
    danger: "--color-mcs-danger",
    positive: "--color-mcs-positive",
    warning: "--color-mcs-warning",
    info: "--color-mcs-tone-sky",
  };
  const v = map[tone];
  return {
    background: `color-mix(in srgb, var(${v}), transparent 80%)`,
    color: `var(${v})`,
  };
}

async function apply() {
  if (!selected.value || !canApply.value) return;
  saving.value = true;
  try {
    const { created } = await lifeEvent.apply(
      selected.value.id,
      paramsForBuild.value,
    );
    toast.add({
      severity: "success",
      summary: t("lifeEvent.toastTitle"),
      detail: t("lifeEvent.toastDetail", {
        title: selected.value.title,
        count: created,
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
