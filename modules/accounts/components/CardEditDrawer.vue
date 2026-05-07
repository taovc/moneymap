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
          <CreditCard :size="16" :stroke-width="1.75" class="text-mcs-text" />
        </div>
        <div>
          <div class="text-[15px] font-semibold tracking-tight">
            {{ isEdit ? $t("cardEdit.editTitle") : $t("cardEdit.newTitle") }}
          </div>
          <div class="text-[12px] text-mcs-text-3">
            {{ $t("cardEdit.subtitle") }}
          </div>
        </div>
      </div>
    </template>

    <div class="flex flex-col gap-6 px-1 pt-2">
      <!-- Live preview -->
      <div>
        <label class="mcs-label mb-2 block">{{ $t("cardEdit.preview") }}</label>
        <BankCard
          :card="previewCard"
          :total-cents="0"
          :account-count="0"
          :active="false"
        />
      </div>

      <!-- Quick presets (only for new) -->
      <div v-if="!isEdit">
        <label class="mcs-label mb-2 block">{{ $t("cardEdit.bankPresets") }}</label>
        <div class="grid grid-cols-2 gap-2">
          <button
            v-for="preset in BANK_PRESETS"
            :key="preset.id"
            type="button"
            class="flex items-center gap-3 rounded-mcs border border-mcs-stroke bg-white/[.03] px-3 py-2 text-left transition hover:border-white/15 hover:bg-white/[.06]"
            @click="applyPreset(preset)"
          >
            <div
              class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold tracking-wider"
              :style="presetSwatchStyle(preset)"
            >
              {{ preset.monogram }}
            </div>
            <span class="text-[13px] font-medium">{{ preset.name }}</span>
          </button>
        </div>
      </div>

      <!-- Name -->
      <div>
        <label class="mcs-label mb-2 block">
          {{ $t("cardEdit.name") }}
          <span class="text-mcs-warning">*</span>
        </label>
        <InputText
          v-model="form.name"
          fluid
          :placeholder="$t('cardEdit.namePlaceholder')"
          class="w-full"
        />
      </div>

      <!-- Bank brand -->
      <div>
        <label class="mcs-label mb-2 block">{{ $t("cardEdit.bank") }}</label>
        <InputText
          v-model="form.bank"
          fluid
          :placeholder="$t('cardEdit.bankPlaceholder')"
          class="w-full"
        />
      </div>

      <!-- Monogram -->
      <div>
        <div class="mb-2 flex items-baseline justify-between">
          <label class="mcs-label">{{ $t("cardEdit.monogram") }}</label>
          <span class="text-[11px] text-mcs-text-3">
            {{ $t("cardEdit.monogramHint") }}
          </span>
        </div>
        <InputText
          v-model="form.monogram"
          fluid
          maxlength="3"
          :placeholder="autoMonogram(form.name || '·')"
          class="w-28 uppercase"
        />
      </div>

      <!-- Card face tone -->
      <div>
        <label class="mcs-label mb-2 block">{{ $t("cardEdit.color") }}</label>
        <div class="grid grid-cols-7 gap-2">
          <button
            v-for="opt in CARD_TONES"
            :key="opt.var"
            type="button"
            class="relative flex aspect-square items-center justify-center rounded-mcs ring-1 ring-white/5 transition hover:ring-white/30"
            :style="{ background: `var(${opt.var})` }"
            :title="opt.name"
            @click="form.accentColor = opt.var"
          >
            <Check
              v-if="form.accentColor === opt.var"
              :size="14"
              :stroke-width="3"
              :class="opt.isLight ? 'text-mcs-bg' : 'text-white'"
            />
          </button>
        </div>
      </div>

      <!-- Notes -->
      <div>
        <label class="mcs-label mb-2 block">{{ $t("cardEdit.notes") }}</label>
        <Textarea
          v-model="form.notes"
          fluid
          rows="2"
          :placeholder="$t('cardEdit.notesPlaceholder')"
          class="w-full"
        />
      </div>
    </div>

    <template #footer>
      <div class="flex items-center justify-between gap-3">
        <button
          v-if="isEdit"
          type="button"
          class="rounded-mcs-pill bg-mcs-danger-soft px-4 py-2 text-[13px] font-medium text-mcs-danger transition hover:bg-mcs-danger/20"
          @click="confirmVisible = true"
        >
          <Trash2 :size="13" :stroke-width="2" class="inline -mt-px mr-1" />
          {{ $t("common.delete") }}
        </button>
        <div class="ml-auto flex items-center gap-2">
          <button class="mcs-pill" type="button" @click="close">
            {{ $t("common.cancel") }}
          </button>
          <button
            class="mcs-pill mcs-pill-primary"
            type="button"
            :disabled="!canSave"
            @click="onSave"
          >
            <Check :size="13" :stroke-width="2.5" />
            {{ $t("common.save") }}
          </button>
        </div>
      </div>
    </template>
  </Drawer>

  <ConfirmDialog
    v-model:visible="confirmVisible"
    :title="$t('cardEdit.removeTitle')"
    :message="$t('cardEdit.removeMessage', { name: props.card?.name ?? '' })"
    :confirm-label="$t('cardEdit.removeConfirm')"
    :cancel-label="$t('cardEdit.removeKeep')"
    variant="danger"
    @confirm="onDelete"
  />
</template>

<script setup lang="ts">
import { Check, CreditCard, Trash2 } from "lucide-vue-next";
import Drawer from "@/volt/Drawer.vue";
import InputText from "@/volt/InputText.vue";
import Textarea from "@/volt/Textarea.vue";
import BankCard from "./BankCard.vue";
import ConfirmDialog from "~/modules/ui/components/ConfirmDialog.vue";
import type { Card } from "~/types/types";
import {
  autoMonogram,
  BANK_PRESETS,
  CARD_TONES,
  isLightTone,
  type BankPreset,
} from "~/utils/account-templates";

const props = defineProps<{
  visible: boolean;
  card?: Card | null;
}>();
const emit = defineEmits<{
  "update:visible": [v: boolean];
  saved: [];
  deleted: [];
}>();

const { t } = useI18n();
const cards = useCards();
const isEdit = computed(() => !!props.card);
const confirmVisible = ref(false);

interface Form {
  name: string;
  bank: string;
  monogram: string;
  accentColor: string;
  notes: string;
}

const blank = (): Form => ({
  name: "",
  bank: "",
  monogram: "",
  accentColor: CARD_TONES[0].var,
  notes: "",
});

const form = ref<Form>(blank());

watch(
  () => [props.visible, props.card] as const,
  ([v, c]) => {
    if (!v) return;
    form.value = c
      ? {
          name: c.name,
          bank: c.bank ?? "",
          monogram: c.monogram ?? "",
          accentColor: c.accentColor,
          notes: c.notes ?? "",
        }
      : blank();
  },
  { immediate: true },
);

const canSave = computed(() => form.value.name.trim().length > 0);

function applyPreset(p: BankPreset) {
  form.value.name = p.name;
  form.value.bank = p.name;
  form.value.monogram = p.monogram;
  form.value.accentColor = p.tone;
}

function presetSwatchStyle(p: BankPreset) {
  const light = isLightTone(p.tone);
  return {
    background: `var(${p.tone})`,
    color: light ? "rgba(20,22,28,0.92)" : "rgba(255,255,255,0.95)",
  };
}

const previewCard = computed<Card>(() => ({
  id: "preview",
  name: form.value.name || t("cardEdit.previewName"),
  bank: form.value.bank || undefined,
  monogram: form.value.monogram || autoMonogram(form.value.name || "·"),
  accentColor: form.value.accentColor,
  order: 0,
  createdAt: "",
  updatedAt: "",
}));

async function onSave() {
  if (!canSave.value) return;
  if (props.card) {
    await cards.update(props.card.id, { ...form.value });
  } else {
    await cards.create({ ...form.value });
  }
  emit("saved");
  close();
}

async function onDelete() {
  if (!props.card) return;
  await cards.remove(props.card.id);
  emit("deleted");
  close();
}

function close() {
  emit("update:visible", false);
}
</script>
