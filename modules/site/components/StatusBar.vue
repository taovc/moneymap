<template>
  <footer
    class="sticky bottom-0 z-30 mt-auto hidden h-10 items-center gap-6 border-t border-mcs-stroke/60 bg-mcs-bg/80 px-8 backdrop-blur-xl md:flex"
  >
    <div class="flex items-center gap-2 text-[12px]">
      <span class="mcs-label">{{ $t("stats.totalWealth") }}</span>
      <span class="mcs-num text-mcs-text">{{ totals.totalLabel.value }}</span>
    </div>
    <div class="h-4 w-px bg-mcs-stroke" />
    <div class="flex items-center gap-2 text-[12px]">
      <span class="mcs-label">{{ $t("stats.monthlyNet") }}</span>
      <span class="mcs-num" :class="netColor">
        {{ totals.monthlyNetLabel.value }}
      </span>
    </div>
    <div class="h-4 w-px bg-mcs-stroke" />
    <div class="flex items-center gap-2 text-[12px]">
      <span class="mcs-label">{{ $t("stats.projection12m") }}</span>
      <span class="mcs-num text-mcs-text">{{
        totals.projection12mLabel.value
      }}</span>
    </div>
  </footer>
</template>

<script setup lang="ts">
const totals = useTotals();

onMounted(async () => {
  await totals.refresh();
});

const netColor = computed(() =>
  totals.monthlyNetCents.value > 0
    ? "text-mcs-positive"
    : totals.monthlyNetCents.value < 0
      ? "text-mcs-negative"
      : "text-mcs-text",
);
</script>
