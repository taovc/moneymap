<template>
  <Transition name="splash-fade">
    <div
      v-if="visible"
      class="pointer-events-none fixed inset-0 z-[300] flex items-center justify-center bg-mcs-bg"
    >
      <div class="flex flex-col items-center gap-4">
        <div class="h-20 w-20 sm:h-24 sm:w-24">
          <LogoTrajectory animated class="h-full w-full" />
        </div>
        <div
          class="text-[11px] font-medium uppercase tracking-[0.18em] text-mcs-text-3"
        >
          moneymap
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import LogoTrajectory from "~/modules/site/components/logos/LogoTrajectory.vue";

const visible = ref(true);

onMounted(() => {
  // Let the trace animation play one full cycle (~2.4s) before fading out.
  // The actual app is fully interactive underneath; splash is just visual.
  setTimeout(() => {
    visible.value = false;
  }, 1100);
});
</script>

<style scoped>
.splash-fade-leave-active {
  transition: opacity 0.45s ease;
}
.splash-fade-leave-to {
  opacity: 0;
}
</style>
