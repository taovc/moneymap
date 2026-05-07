<template>
  <Transition name="fade">
    <div
      v-if="visible"
      class="pointer-events-auto fixed bottom-[80px] left-3 right-3 z-50 mx-auto max-w-md md:bottom-4 md:left-1/2 md:right-auto md:-translate-x-1/2"
    >
      <div
        class="flex items-center gap-3 rounded-mcs-lg border border-mcs-stroke-2 bg-mcs-card-2/95 p-3 shadow-[var(--shadow-mcs-card-strong)] backdrop-blur-xl"
      >
        <div
          class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/[.06]"
        >
          <Download :size="14" :stroke-width="1.75" class="text-mcs-text" />
        </div>
        <div class="min-w-0 flex-1">
          <div class="text-[12.5px] font-medium text-mcs-text">
            {{ $t("installBanner.title") }}
          </div>
          <div class="text-[10.5px] text-mcs-text-3">
            {{ $t("installBanner.subtitle") }}
          </div>
        </div>
        <button
          type="button"
          class="flex h-7 w-7 items-center justify-center rounded-full text-mcs-text-3 hover:bg-white/[.08] hover:text-mcs-text"
          :title="$t('installBanner.dismissTooltip')"
          @click="dismiss"
        >
          <X :size="13" :stroke-width="2" />
        </button>
        <button
          type="button"
          class="mcs-pill mcs-pill-primary !py-1.5"
          @click="install"
        >
          {{ $t("installBanner.install") }}
        </button>
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { Download, X } from "lucide-vue-next";

const DISMISS_KEY = "mcs:install-dismissed";
const visible = ref(false);
let deferredPrompt: Event | null = null;

onMounted(() => {
  if (typeof window === "undefined") return;
  // Don't re-pester if user already dismissed in last 14 days
  const dismissed = localStorage.getItem(DISMISS_KEY);
  if (dismissed) {
    const stamp = Number(dismissed);
    if (Date.now() - stamp < 14 * 86_400_000) return;
  }
  // Already installed?
  if (
    window.matchMedia &&
    window.matchMedia("(display-mode: standalone)").matches
  ) {
    return;
  }

  window.addEventListener("beforeinstallprompt", (e: Event) => {
    e.preventDefault();
    deferredPrompt = e;
    visible.value = true;
  });
});

async function install() {
  if (!deferredPrompt) {
    visible.value = false;
    return;
  }
  // @ts-expect-error — beforeinstallprompt is non-standard
  deferredPrompt.prompt();
  // @ts-expect-error
  const choice = await deferredPrompt.userChoice;
  if (choice.outcome === "accepted") {
    visible.value = false;
  }
  deferredPrompt = null;
}

function dismiss() {
  visible.value = false;
  localStorage.setItem(DISMISS_KEY, String(Date.now()));
}
</script>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
  transform: translateY(8px);
}
</style>
