<template>
  <div
    class="mcs-canvas relative flex min-h-screen w-full overflow-x-hidden pl-0 pt-[env(safe-area-inset-top)] md:pl-[72px]"
  >
    <ClientOnly>
      <SideNav />
      <MobileBottomNav />
    </ClientOnly>

    <div class="relative flex min-h-screen min-w-0 flex-1 flex-col">
      <ClientOnly>
        <TopBar />
      </ClientOnly>

      <main
        class="min-w-0 flex-1 overflow-x-hidden px-3 pb-[calc(88px+env(safe-area-inset-bottom))] sm:px-5 md:px-8 md:pb-6"
      >
        <slot />
      </main>

      <ClientOnly>
        <StatusBar />
      </ClientOnly>
    </div>

    <Toast :life="2400" position="bottom-right" />

    <ClientOnly>
      <InstallBanner />
    </ClientOnly>
  </div>
</template>

<script setup lang="ts">
import Toast from "@/volt/Toast.vue";
import SideNav from "~/modules/site/components/SideNav.vue";
import MobileBottomNav from "~/modules/site/components/MobileBottomNav.vue";
import TopBar from "~/modules/site/components/TopBar.vue";
import StatusBar from "~/modules/site/components/StatusBar.vue";
import InstallBanner from "~/modules/site/components/InstallBanner.vue";

const scenario = useScenario();
const wealth = useWealthMode();

onMounted(async () => {
  await scenario.boot();
  await wealth.ensureLoaded();
});
</script>
