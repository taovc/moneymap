<template>
  <nav
    v-if="totals.cardCount.value > 0"
    class="fixed bottom-0 left-0 right-0 z-40 flex min-h-[64px] items-center justify-around border-t border-mcs-stroke/60 bg-mcs-bg/90 px-1 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden"
  >
    <NuxtLink
      v-for="item in items"
      :key="item.to"
      :to="item.to"
      class="group relative flex flex-1 flex-col items-center justify-center gap-0.5 px-1 py-1.5"
    >
      <span
        v-if="isActive(item.to)"
        class="absolute inset-x-3 top-0 h-0.5 rounded-full bg-white"
      />
      <component
        :is="item.icon"
        :size="19"
        :stroke-width="1.75"
        :class="
          isActive(item.to)
            ? 'text-mcs-text'
            : 'text-mcs-text-3 group-hover:text-mcs-text-2'
        "
      />
      <span
        class="text-[9.5px] font-medium leading-none"
        :class="
          isActive(item.to) ? 'text-mcs-text' : 'text-mcs-text-3'
        "
      >
        {{ item.label }}
      </span>
    </NuxtLink>
  </nav>
</template>

<script setup lang="ts">
import {
  Repeat2,
  Settings,
  TrendingUp,
  Wallet,
} from "lucide-vue-next";

const { t } = useI18n();
const route = useRoute();
const totals = useTotals();

// Four primary tabs only. Insights / Export / Simulator live in the TopBar
// AppMenu — they're low-frequency. Settings stays in the bottom bar because
// it's a one-tap-distance ergonomic that users expect.
// During onboarding (cardCount === 0) the bar hides entirely so the user
// stays focused on the template picker.
const items = computed(() => [
  { to: "/cards", label: t("nav.cards"), icon: Wallet },
  { to: "/flows", label: t("nav.flows"), icon: Repeat2 },
  { to: "/projection", label: t("nav.projection"), icon: TrendingUp },
  { to: "/settings", label: t("nav.settings"), icon: Settings },
]);

function isActive(path: string): boolean {
  return route.path.startsWith(path);
}
</script>
