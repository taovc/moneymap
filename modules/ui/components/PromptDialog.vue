<template>
  <Dialog
    :visible="visible"
    :modal="true"
    :dismissable-mask="true"
    :close-on-escape="true"
    :draggable="false"
    :show-header="false"
    class="!w-[480px] !bg-mcs-card-2 !text-mcs-text"
    @update:visible="emit('update:visible', $event)"
    @show="onShow"
  >
    <div class="flex flex-col gap-6 px-3 pb-4 pt-5">
      <div class="flex items-start gap-4">
        <div
          class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/[.06]"
        >
          <component
            :is="icon ?? Pencil"
            :size="18"
            :stroke-width="1.75"
            class="text-mcs-text"
          />
        </div>
        <div class="flex-1 pt-0.5">
          <h3 class="text-[17px] font-semibold tracking-tight text-mcs-text">
            {{ title }}
          </h3>
          <p
            v-if="message"
            class="mt-1.5 text-[13.5px] leading-relaxed text-mcs-text-2"
          >
            {{ message }}
          </p>
        </div>
      </div>

      <div>
        <InputText
          ref="inputRef"
          v-model="text"
          fluid
          :placeholder="placeholder"
          class="w-full"
          @keydown.enter.prevent="confirm"
        />
      </div>

      <div class="flex items-center justify-end gap-2 pt-1">
        <button type="button" class="mcs-pill" @click="cancel">
          {{ cancelLabel ?? $t("common.cancel") }}
        </button>
        <button
          type="button"
          class="mcs-pill mcs-pill-primary"
          :disabled="!canConfirm"
          @click="confirm"
        >
          <Check :size="13" :stroke-width="2.5" />
          {{ confirmLabel ?? $t("common.confirm") }}
        </button>
      </div>
    </div>
  </Dialog>
</template>

<script setup lang="ts">
import { Check, Pencil } from "lucide-vue-next";
import type { Component } from "vue";
import Dialog from "@/volt/Dialog.vue";
import InputText from "@/volt/InputText.vue";

const props = defineProps<{
  visible: boolean;
  title: string;
  message?: string;
  /** Initial value for the input field. */
  defaultValue?: string;
  placeholder?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  icon?: Component;
  /** When false the empty/whitespace input is rejected. Default true. */
  required?: boolean;
}>();

const emit = defineEmits<{
  "update:visible": [v: boolean];
  confirm: [value: string];
  cancel: [];
}>();

const text = ref<string>(props.defaultValue ?? "");
const inputRef = ref<any>(null);

watch(
  () => [props.visible, props.defaultValue] as const,
  ([v, d]) => {
    if (v) text.value = d ?? "";
  },
  { immediate: true },
);

const canConfirm = computed(() => {
  if (props.required === false) return true;
  return text.value.trim().length > 0;
});

function onShow() {
  // Auto-focus + select after the dialog has fully mounted
  nextTick(() => {
    const root = inputRef.value?.$el ?? inputRef.value;
    const el = (
      root instanceof HTMLInputElement
        ? root
        : (root as HTMLElement)?.querySelector?.("input")
    ) as HTMLInputElement | null;
    el?.focus();
    el?.select();
  });
}

function confirm() {
  if (!canConfirm.value) return;
  emit("confirm", text.value.trim());
  emit("update:visible", false);
}

function cancel() {
  emit("cancel");
  emit("update:visible", false);
}
</script>
