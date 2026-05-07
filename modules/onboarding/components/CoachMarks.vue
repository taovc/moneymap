<template>
  <Teleport to="body">
    <Transition name="coach-fade">
      <div
        v-if="visible"
        class="pointer-events-none fixed inset-0 z-[200] flex items-end justify-center px-4 pb-6 sm:items-center sm:justify-end sm:pr-6 sm:pb-6"
      >
        <div
          class="pointer-events-auto w-full max-w-[360px] rounded-mcs border border-mcs-stroke-2 bg-mcs-bg-2/98 p-4 shadow-[var(--shadow-mcs-card-strong)] backdrop-blur-xl"
        >
          <div class="flex items-center justify-between gap-2 text-[10.5px]">
            <span class="text-mcs-text-3">
              {{
                $t("coachMarks.counter", {
                  current: index + 1,
                  total: STEPS.length,
                })
              }}
            </span>
            <button
              type="button"
              class="text-mcs-text-3 hover:text-mcs-text-2"
              @click="onSkip"
            >
              {{ $t("coachMarks.skipAll") }}
            </button>
          </div>

          <Transition name="coach-step" mode="out-in">
            <div :key="index" class="mt-2.5">
              <div class="flex items-center gap-2.5">
                <div
                  class="flex h-8 w-8 items-center justify-center rounded-mcs bg-white/[.05] ring-1 ring-inset ring-white/[.06]"
                >
                  <component
                    :is="STEPS[index].icon"
                    :size="14"
                    :stroke-width="1.6"
                    class="text-mcs-text"
                  />
                </div>
                <h3 class="text-[14px] font-semibold tracking-tight text-mcs-text">
                  {{ STEPS[index].title }}
                </h3>
              </div>
              <p class="mt-2 text-[12.5px] leading-relaxed text-mcs-text-2">
                {{ STEPS[index].body }}
              </p>
            </div>
          </Transition>

          <div class="mt-4 flex items-center justify-between gap-2">
            <button
              v-if="index > 0"
              type="button"
              class="rounded-mcs-pill bg-white/[.05] px-3 py-1.5 text-[11px] text-mcs-text-2 transition hover:bg-white/[.10] hover:text-mcs-text"
              @click="index--"
            >
              <ChevronLeft :size="11" :stroke-width="2" class="-mt-px mr-1 inline" />
              {{ $t("coachMarks.prev") }}
            </button>
            <span v-else />

            <button
              type="button"
              class="rounded-mcs-pill bg-white px-4 py-1.5 text-[11.5px] font-semibold text-mcs-bg transition hover:bg-white/90"
              @click="onNext"
            >
              {{
                index < STEPS.length - 1
                  ? $t("coachMarks.next")
                  : $t("coachMarks.gotIt")
              }}
              <ChevronRight
                v-if="index < STEPS.length - 1"
                :size="11"
                :stroke-width="2.5"
                class="-mt-px ml-1 inline"
              />
            </button>
          </div>

          <!-- Progress dots -->
          <div class="mt-3 flex items-center justify-center gap-1">
            <span
              v-for="i in STEPS.length"
              :key="i"
              class="h-1 rounded-full transition-all"
              :class="
                i - 1 === index
                  ? 'w-6 bg-white'
                  : 'w-1.5 bg-white/20'
              "
            />
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import {
  ChevronLeft,
  ChevronRight,
  GitCompareArrows,
  Pencil,
  TrendingUp,
} from "lucide-vue-next";
import type { Component } from "vue";

const STORAGE_KEY = "mcs:coach:projection-v1";
const { t } = useI18n();

interface CoachStep {
  icon: Component;
  title: string;
  body: string;
}

const STEPS = computed<CoachStep[]>(() => [
  {
    icon: TrendingUp,
    title: t("coachMarks.step1Title"),
    body: t("coachMarks.step1Body"),
  },
  {
    icon: GitCompareArrows,
    title: t("coachMarks.step2Title"),
    body: t("coachMarks.step2Body"),
  },
  {
    icon: Pencil,
    title: t("coachMarks.step3Title"),
    body: t("coachMarks.step3Body"),
  },
]);

const visible = ref(false);
const index = ref(0);

function shouldShow(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return localStorage.getItem(STORAGE_KEY) !== "1";
  } catch {
    return false;
  }
}

function markSeen() {
  try {
    localStorage.setItem(STORAGE_KEY, "1");
  } catch {
    // ignore
  }
}

onMounted(() => {
  if (shouldShow()) {
    setTimeout(() => {
      visible.value = true;
    }, 600);
  }
});

function onNext() {
  if (index.value < STEPS.value.length - 1) {
    index.value++;
  } else {
    visible.value = false;
    markSeen();
  }
}

function onSkip() {
  visible.value = false;
  markSeen();
}
</script>

<style scoped>
.coach-fade-enter-active,
.coach-fade-leave-active {
  transition: opacity 0.25s ease;
}
.coach-fade-enter-from,
.coach-fade-leave-to {
  opacity: 0;
}

.coach-step-enter-active,
.coach-step-leave-active {
  transition: opacity 0.18s ease, transform 0.18s ease;
}
.coach-step-enter-from {
  opacity: 0;
  transform: translateX(8px);
}
.coach-step-leave-to {
  opacity: 0;
  transform: translateX(-8px);
}
</style>
