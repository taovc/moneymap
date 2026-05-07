<template>
  <DatePicker
    :model-value="dateValue"
    date-format="yy-mm-dd"
    :show-icon="true"
    icon-display="input"
    :show-button-bar="true"
    today-button-class-name=""
    fluid
    class="w-full"
    :placeholder="placeholder ?? 'YYYY-MM-DD'"
    @update:model-value="onChange"
  />
</template>

<script setup lang="ts">
import { format, parseISO, isValid } from "date-fns";
import DatePicker from "@/volt/DatePicker.vue";

const props = defineProps<{
  /** ISO date string YYYY-MM-DD or empty. */
  modelValue: string | null | undefined;
  placeholder?: string;
}>();

const emit = defineEmits<{
  "update:modelValue": [v: string];
}>();

/** Parse the prop into a Date for the picker. Empty string → null. */
const dateValue = computed<Date | null>(() => {
  const v = props.modelValue;
  if (!v) return null;
  try {
    const d = parseISO(v);
    return isValid(d) ? d : null;
  } catch {
    return null;
  }
});

function onChange(next: Date | null | undefined | string) {
  if (next instanceof Date && isValid(next)) {
    emit("update:modelValue", format(next, "yyyy-MM-dd"));
    return;
  }
  if (typeof next === "string" && next) {
    // PrimeVue may emit a string when user types
    try {
      const d = parseISO(next);
      if (isValid(d)) {
        emit("update:modelValue", format(d, "yyyy-MM-dd"));
        return;
      }
    } catch {
      // ignore
    }
  }
  emit("update:modelValue", "");
}
</script>
