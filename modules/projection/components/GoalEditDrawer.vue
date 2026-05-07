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
          <Target :size="16" :stroke-width="1.75" class="text-mcs-text" />
        </div>
        <div>
          <div class="text-[15px] font-semibold tracking-tight">
            {{ isEdit ? $t("goalEdit.editTitle") : $t("goalEdit.newTitle") }}
          </div>
          <div class="text-[12px] text-mcs-text-3">
            {{ $t("goalEdit.subtitle") }}
          </div>
        </div>
      </div>
    </template>

    <div class="flex flex-col gap-4 px-1 pt-1">
      <div class="flex flex-col gap-1.5">
        <label class="mcs-label">{{ $t("goalEdit.name") }}</label>
        <InputText
          v-model="form.name"
          :placeholder="$t('goalEdit.namePlaceholder')"
          fluid
        />
      </div>

      <div class="flex flex-col gap-1.5">
        <label class="mcs-label">{{ $t("goalEdit.emoji") }}</label>
        <div class="flex flex-wrap gap-1.5">
          <button
            v-for="e in EMOJI_PRESETS"
            :key="e"
            type="button"
            class="flex h-8 w-8 items-center justify-center rounded-full border border-mcs-stroke bg-white/[.03] text-[14px] transition hover:bg-white/[.08]"
            :class="form.emoji === e && 'border-white/30 bg-white/[.10]'"
            @click="form.emoji = form.emoji === e ? undefined : e"
          >
            {{ e }}
          </button>
        </div>
      </div>

      <div class="flex flex-col gap-1.5">
        <label class="mcs-label">{{ $t("goalEdit.target") }}</label>
        <MoneyInput v-model="form.targetEur" />
      </div>

      <div class="flex flex-col gap-1.5">
        <label class="mcs-label">{{ $t("goalEdit.date") }}</label>
        <DateInput v-model="form.targetDate" />
      </div>
    </div>

    <template #footer>
      <div class="flex items-center justify-between gap-2 px-1">
        <button
          v-if="isEdit"
          type="button"
          class="mcs-pill text-mcs-danger hover:bg-mcs-danger/10"
          @click="onDelete"
        >
          <Trash2 :size="13" :stroke-width="2" /> {{ $t("common.delete") }}
        </button>
        <button
          v-else
          type="button"
          class="mcs-pill"
          @click="emit('update:visible', false)"
        >
          {{ $t("common.cancel") }}
        </button>
        <button
          type="button"
          class="mcs-pill mcs-pill-primary"
          :disabled="!canSave || saving"
          :class="(!canSave || saving) && 'opacity-50'"
          @click="onSave"
        >
          {{ saving ? $t("goalEdit.savingLabel") : $t("common.save") }}
        </button>
      </div>
    </template>
  </Drawer>
</template>

<script setup lang="ts">
import { Target, Trash2 } from "lucide-vue-next";
import { format, addYears } from "date-fns";
import Drawer from "@/volt/Drawer.vue";
import InputText from "@/volt/InputText.vue";
import MoneyInput from "~/modules/ui/components/MoneyInput.vue";
import DateInput from "~/modules/ui/components/DateInput.vue";
import { useToast } from "primevue/usetoast";
import type { Goal } from "~/types/types";

const EMOJI_PRESETS = ["🎯", "🏠", "🌅", "🚗", "🏝️", "🎓", "👶", "💍"];

const props = defineProps<{
  visible: boolean;
  goal?: Goal | null;
}>();
const emit = defineEmits<{
  "update:visible": [v: boolean];
  saved: [];
  deleted: [];
}>();

const { t } = useI18n();
const goals = useGoals();
const toast = useToast();
const saving = ref(false);

interface FormState {
  name: string;
  emoji?: string;
  targetEur: number | null;
  targetDate: string;
}

const form = ref<FormState>(emptyForm());

const isEdit = computed(() => Boolean(props.goal));

watch(
  () => props.visible,
  (v) => {
    if (!v) return;
    if (props.goal) {
      form.value = {
        name: props.goal.name,
        emoji: props.goal.emoji,
        targetEur: props.goal.targetCents / 100,
        targetDate: props.goal.targetDate,
      };
    } else {
      form.value = emptyForm();
    }
  },
  { immediate: true },
);

function emptyForm(): FormState {
  return {
    name: "",
    emoji: "🎯",
    targetEur: 100_000,
    targetDate: format(addYears(new Date(), 5), "yyyy-MM-dd"),
  };
}

const canSave = computed(() => {
  if (!form.value.name.trim()) return false;
  if (form.value.targetEur === null || form.value.targetEur <= 0) return false;
  if (!form.value.targetDate) return false;
  return true;
});

async function onSave() {
  if (!canSave.value) return;
  saving.value = true;
  try {
    const payload = {
      name: form.value.name.trim(),
      emoji: form.value.emoji,
      targetCents: Math.round((form.value.targetEur ?? 0) * 100),
      targetDate: form.value.targetDate,
    };
    if (props.goal) {
      await goals.update(props.goal.id, payload);
    } else {
      await goals.create({ ...payload, enabled: true });
    }
    toast.add({
      severity: "success",
      summary: props.goal
        ? t("goalEdit.savedToast")
        : t("goalEdit.createdToast"),
      life: 1800,
    });
    emit("saved");
    emit("update:visible", false);
  } finally {
    saving.value = false;
  }
}

async function onDelete() {
  if (!props.goal) return;
  await goals.remove(props.goal.id);
  toast.add({
    severity: "info",
    summary: t("goalEdit.deletedToast"),
    life: 1800,
  });
  emit("deleted");
  emit("update:visible", false);
}
</script>
