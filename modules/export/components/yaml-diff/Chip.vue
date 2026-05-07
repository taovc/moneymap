<template>
  <span
    class="inline-flex items-center gap-1.5 rounded-mcs-pill px-2.5 py-1 text-[11px] font-medium"
    :style="style"
  >
    {{ label }}
    <span class="mcs-num text-[12px] font-bold">{{ count }}</span>
  </span>
</template>

<script setup lang="ts">
type Tone = "positive" | "warning" | "danger" | "muted";

const props = defineProps<{
  label: string;
  count: number;
  tone: Tone;
}>();

const TONE_VAR: Record<Tone, string> = {
  positive: "--color-mcs-positive",
  warning: "--color-mcs-warning",
  danger: "--color-mcs-danger",
  muted: "--color-mcs-text-3",
};

const style = computed(() => {
  const v = TONE_VAR[props.tone];
  return {
    background: `color-mix(in srgb, var(${v}), transparent 85%)`,
    color: `var(${v})`,
  };
});
</script>
