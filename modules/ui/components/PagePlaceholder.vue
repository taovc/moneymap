<template>
  <div class="mcs-card mx-auto w-full max-w-6xl p-12">
    <div class="flex flex-col items-start gap-3">
      <div
        class="flex h-12 w-12 items-center justify-center rounded-mcs-lg bg-mcs-pill"
      >
        <component
          v-if="icon"
          :is="icon"
          :size="22"
          :stroke-width="1.75"
          class="text-mcs-text"
        />
      </div>
      <h2 class="text-xl font-semibold tracking-tight text-mcs-text">
        {{ title }}
      </h2>
      <p class="max-w-xl text-[14px] leading-relaxed text-mcs-text-2">
        {{ subtitle }}
      </p>
      <slot />
    </div>
  </div>
</template>

<script setup lang="ts">
import type { Component } from "vue";

defineProps<{
  title: string;
  subtitle: string;
  icon?: Component;
}>();
</script>
