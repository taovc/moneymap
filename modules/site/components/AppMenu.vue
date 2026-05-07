<template>
  <button
    type="button"
    class="mcs-pill !px-2"
    :title="$t('nav.more')"
    @click="onTrigger"
  >
    <MoreHorizontal :size="14" :stroke-width="2" />
  </button>

  <Popover ref="popoverRef" class="!bg-mcs-card-2 !text-mcs-text">
    <div class="w-[220px] p-1">
      <NuxtLink
        v-for="item in items"
        :key="item.to"
        :to="item.to"
        class="flex items-center gap-3 rounded-mcs px-3 py-2.5 transition hover:bg-white/[.05]"
        @click="onItemClick"
      >
        <component
          :is="item.icon"
          :size="15"
          :stroke-width="1.75"
          class="text-mcs-text-2"
        />
        <span class="text-[13px] font-medium text-mcs-text">
          {{ item.label }}
        </span>
      </NuxtLink>
    </div>
  </Popover>
</template>

<script setup lang="ts">
import {
  MoreHorizontal,
  PieChart,
  SlidersHorizontal,
  Sparkles,
} from "lucide-vue-next";
import Popover from "@/volt/Popover.vue";

const { t } = useI18n();
const popoverRef = ref<InstanceType<typeof Popover> | null>(null);

const items = computed(() => [
  { to: "/simulator", label: t("nav.simulator"), icon: SlidersHorizontal },
  { to: "/insights", label: t("nav.insights"), icon: PieChart },
  { to: "/export", label: t("nav.export"), icon: Sparkles },
]);

function onTrigger(ev: Event) {
  popoverRef.value?.toggle(ev);
}

function onItemClick() {
  popoverRef.value?.hide();
}
</script>
