<template>
  <aside
    class="fixed top-0 left-0 z-40 hidden h-screen w-[72px] flex-col items-center gap-1 border-r border-mcs-stroke/60 bg-mcs-bg/80 py-4 backdrop-blur-xl md:flex"
  >
    <NuxtLink
      to="/"
      class="mb-4 block h-10 w-10 overflow-hidden rounded-mcs"
      aria-label="moneymap"
    >
      <LogoTrajectory animated class="h-full w-full" />
    </NuxtLink>

    <nav class="flex flex-col items-center gap-1">
      <NuxtLink
        v-for="item in items"
        :key="item.to"
        :to="item.to"
        class="group relative flex flex-col items-center justify-center gap-1 rounded-mcs px-2 py-2 transition w-14 hover:bg-mcs-pill"
        :class="{ 'bg-mcs-pill-hover': isActive(item.to) }"
      >
        <span
          v-if="isActive(item.to)"
          class="absolute -left-4 top-1/2 h-6 w-[3px] -translate-y-1/2 rounded-full bg-white"
        />
        <component
          :is="item.icon"
          :size="20"
          :stroke-width="1.75"
          :class="
            isActive(item.to)
              ? 'text-mcs-text'
              : 'text-mcs-text-2 group-hover:text-mcs-text'
          "
        />
        <span
          class="text-[10px] font-medium leading-none tracking-wide"
          :class="
            isActive(item.to)
              ? 'text-mcs-text'
              : 'text-mcs-text-3 group-hover:text-mcs-text-2'
          "
        >
          {{ item.label }}
        </span>
      </NuxtLink>
    </nav>

    <div class="mt-auto flex flex-col items-center gap-1">
      <NuxtLink
        to="/settings"
        class="group flex h-10 w-10 items-center justify-center rounded-mcs hover:bg-mcs-pill"
      >
        <Settings
          :size="20"
          :stroke-width="1.75"
          class="text-mcs-text-2 group-hover:text-mcs-text"
        />
      </NuxtLink>
    </div>
  </aside>
</template>

<script setup lang="ts">
import {
  Home,
  Wallet,
  Repeat2,
  TrendingUp,
  SlidersHorizontal,
  PieChart,
  Sparkles,
  Settings,
} from "lucide-vue-next";
import LogoTrajectory from "~/modules/site/components/logos/LogoTrajectory.vue";

const { t } = useI18n();
const route = useRoute();
const totals = useTotals();

// `/` is a redirect to `/projection` once cards exist — drop it from the
// rail to avoid two icons that do the exact same thing. The brand `€`
// logo above already targets `/` for users who really want it.
const items = computed(() => {
  const all = [
    { to: "/", label: t("nav.home"), icon: Home },
    { to: "/cards", label: t("nav.cards"), icon: Wallet },
    { to: "/flows", label: t("nav.flows"), icon: Repeat2 },
    { to: "/projection", label: t("nav.projection"), icon: TrendingUp },
    { to: "/simulator", label: t("nav.simulator"), icon: SlidersHorizontal },
    { to: "/insights", label: t("nav.insights"), icon: PieChart },
    { to: "/export", label: t("nav.export"), icon: Sparkles },
  ];
  return totals.cardCount.value > 0
    ? all.filter((i) => i.to !== "/")
    : all;
});

function isActive(path: string): boolean {
  if (path === "/") return route.path === "/";
  return route.path.startsWith(path);
}
</script>
