<template>
  <span class="mcs-num">{{ formatted }}</span>
</template>

<script setup lang="ts">
import { formatMoney } from "~/utils/money";

const props = defineProps<{
  /** Amount in cents */
  cents: number;
  /** Animation duration in ms */
  duration?: number;
  /** Show sign for positive numbers */
  signed?: boolean;
}>();

const displayCents = ref(props.cents);
let raf: number | null = null;

watch(
  () => props.cents,
  (target, prev) => {
    if (raf !== null) cancelAnimationFrame(raf);
    const start = performance.now();
    const from = prev ?? target;
    const dur = props.duration ?? 280;
    const diff = target - from;
    if (diff === 0) {
      displayCents.value = target;
      return;
    }
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / dur);
      // ease-out cubic
      const eased = 1 - Math.pow(1 - t, 3);
      displayCents.value = Math.round(from + diff * eased);
      if (t < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        displayCents.value = target;
        raf = null;
      }
    };
    raf = requestAnimationFrame(tick);
  },
);

onScopeDispose(() => {
  if (raf !== null) cancelAnimationFrame(raf);
});

const formatted = computed(() =>
  formatMoney(displayCents.value, { signed: props.signed }),
);
</script>
