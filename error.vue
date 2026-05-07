<template>
  <div
    class="min-h-screen flex flex-col items-center justify-center bg-[var(--mcs-bg-base)] text-[var(--mcs-text)] gap-4"
  >
    <div class="text-6xl font-semibold tracking-tight">
      {{ error?.statusCode || "Oops" }}
    </div>
    <div class="text-[var(--mcs-text-2)]">
      {{ error?.message || "出错了" }}
    </div>
    <button
      class="mt-4 px-4 py-2 rounded-full bg-white/[.08] hover:bg-white/[.12] transition"
      @click="handleError"
    >
      回到首页
    </button>
  </div>
</template>

<script setup lang="ts">
const props = defineProps<{ error: { statusCode?: number; message?: string } }>();
const handleError = () => clearError({ redirect: "/" });
</script>
