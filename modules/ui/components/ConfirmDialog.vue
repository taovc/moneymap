<template>
  <Dialog
    :visible="visible"
    :modal="true"
    :dismissable-mask="true"
    :close-on-escape="true"
    :draggable="false"
    :show-header="false"
    class="!w-[460px] !bg-mcs-card-2 !text-mcs-text"
    @update:visible="emit('update:visible', $event)"
  >
    <div class="flex flex-col gap-6 px-3 pb-4 pt-5">
      <div class="flex items-start gap-4">
        <div
          class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
          :style="{
            background:
              variant === 'danger'
                ? 'rgba(255,91,91,.14)'
                : 'rgba(255,255,255,.06)',
          }"
        >
          <component
            :is="variant === 'danger' ? AlertTriangle : Info"
            :size="20"
            :stroke-width="1.75"
            :class="
              variant === 'danger' ? 'text-mcs-danger' : 'text-mcs-text-2'
            "
          />
        </div>
        <div class="flex-1 pt-0.5">
          <h3 class="text-[17px] font-semibold tracking-tight text-mcs-text">
            {{ title }}
          </h3>
          <p class="mt-1.5 text-[13.5px] leading-relaxed text-mcs-text-2">
            {{ message }}
          </p>
        </div>
      </div>

      <div class="flex items-center justify-end gap-2 pt-1">
        <button
          type="button"
          class="mcs-pill"
          @click="cancel"
        >
          {{ cancelLabel ?? $t("common.cancel") }}
        </button>
        <button
          type="button"
          class="rounded-mcs-pill px-4 py-2 text-[13px] font-medium transition"
          :class="
            variant === 'danger'
              ? 'bg-mcs-danger text-white hover:bg-mcs-danger/90'
              : 'bg-white text-mcs-bg hover:bg-white/90'
          "
          @click="confirm"
        >
          {{ confirmLabel ?? $t("common.confirm") }}
        </button>
      </div>
    </div>
  </Dialog>
</template>

<script setup lang="ts">
import { AlertTriangle, Info } from "lucide-vue-next";
import Dialog from "@/volt/Dialog.vue";

defineProps<{
  visible: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "danger" | "default";
}>();

const emit = defineEmits<{
  "update:visible": [v: boolean];
  confirm: [];
  cancel: [];
}>();

function confirm() {
  emit("confirm");
  emit("update:visible", false);
}
function cancel() {
  emit("cancel");
  emit("update:visible", false);
}
</script>
