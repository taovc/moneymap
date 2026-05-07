<template>
  <div
    v-if="!dismissed"
    class="mcs-card relative flex items-center gap-3.5 px-4 py-3.5 pr-9 md:gap-4 md:px-5 md:py-4"
  >
    <div
      class="flex h-10 w-10 shrink-0 items-center justify-center rounded-mcs bg-white/[.05] ring-1 ring-inset ring-white/[.06]"
    >
      <component
        :is="icon"
        :size="17"
        :stroke-width="1.6"
        class="text-mcs-text"
      />
    </div>
    <div class="min-w-0 flex-1">
      <div class="text-[13.5px] leading-snug text-mcs-text-2 md:text-[14px]">
        <span class="font-semibold tracking-tight text-mcs-text">{{
          title
        }}</span>
        <span class="text-mcs-text-3"> · </span>
        <span>{{ body }}</span>
      </div>
    </div>
    <button
      type="button"
      :aria-label="$t('pageGuideBanner.closeAria')"
      class="absolute right-2 top-2 rounded-full p-1 text-mcs-text-3 transition hover:bg-white/[.05] hover:text-mcs-text-2"
      @click="onDismiss"
    >
      <X :size="13" :stroke-width="1.75" />
    </button>
  </div>
</template>

<script setup lang="ts">
import { X } from "lucide-vue-next";
import type { Component } from "vue";

const props = defineProps<{
  /** 唯一标识，存 localStorage 用。约定 mcs:guide:<page> */
  pageKey: string;
  /** lucide-vue-next icon component */
  icon: Component;
  /** 一句话页面定位 */
  title: string;
  /** 简短解释 / 例子（< 60 字） */
  body: string;
}>();

const STORAGE_KEY = computed(() => `mcs:guide:${props.pageKey}`);

const dismissed = ref(true);

onMounted(() => {
  try {
    dismissed.value = localStorage.getItem(STORAGE_KEY.value) === "1";
  } catch {
    dismissed.value = false;
  }
});

function onDismiss() {
  dismissed.value = true;
  try {
    localStorage.setItem(STORAGE_KEY.value, "1");
  } catch {
    // Ignore storage errors (private mode, etc.)
  }
}
</script>
