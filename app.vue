<template>
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
  <ClientOnly>
    <SplashOverlay />
  </ClientOnly>
</template>

<script setup lang="ts">
import SplashOverlay from "~/modules/site/components/SplashOverlay.vue";

useHead({
  title: "moneymap",
});
</script>
