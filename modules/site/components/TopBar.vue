<template>
  <header
    class="flex h-14 items-center justify-between gap-2 px-3 pt-3 pb-2 sm:px-5 md:h-16 md:gap-4 md:px-8 md:pt-6"
  >
    <h1
      class="truncate text-[18px] font-semibold tracking-tight text-mcs-text sm:text-[20px] md:text-2xl"
    >
      <slot name="title">{{ pageTitle }}</slot>
    </h1>

    <div class="flex items-center gap-1.5 md:gap-2">
      <!-- Scenario pill: always visible when there's an active scenario,
           so new users can discover sandbox/clone from the menu (the pill
           used to require length > 1 which hid the entry point). -->
      <button
        v-if="scenario.activeScenario.value"
        type="button"
        class="mcs-pill !px-2 sm:!px-3"
        @click="onScenarioClick"
      >
        <component
          :is="scenario.activeScenario.value.isReal ? Wallet : FlaskConical"
          :size="13"
          :stroke-width="2"
        />
        <span class="hidden max-w-[120px] truncate sm:inline">
          {{ scenario.activeScenario.value.name }}
        </span>
        <ChevronDown
          :size="14"
          :stroke-width="2"
          class="hidden text-mcs-text-3 sm:inline"
        />
      </button>
      <ScenarioMenu ref="scenarioMenuRef" />

      <slot name="actions" />

      <!-- Locale switcher (hidden on smallest screens to save space) -->
      <button
        type="button"
        class="mcs-pill !px-2 sm:!px-3"
        :title="$t('common.edit')"
        @click="cycleLocale"
      >
        <Languages :size="14" :stroke-width="2" />
        <span class="hidden uppercase sm:inline">{{ locale }}</span>
      </button>

      <!-- Secondary entries: insights / export / settings live here -->
      <AppMenu />
    </div>
  </header>
</template>

<script setup lang="ts">
import {
  ChevronDown,
  FlaskConical,
  Languages,
  Wallet,
} from "lucide-vue-next";
import AppMenu from "~/modules/site/components/AppMenu.vue";
import ScenarioMenu from "~/modules/scenarios/components/ScenarioMenu.vue";

const route = useRoute();
const { t, locale, locales, setLocale } = useI18n();
const scenario = useScenario();
const scenarioMenuRef = ref<InstanceType<typeof ScenarioMenu> | null>(null);

function onScenarioClick(ev: Event) {
  scenarioMenuRef.value?.toggle(ev);
}

const pageTitle = computed(() => {
  const map: Record<string, string> = {
    "/": t("nav.home"),
    "/cards": t("nav.cards"),
    "/flows": t("nav.flows"),
    "/projection": t("nav.projection"),
    "/simulator": t("nav.simulator"),
    "/insights": t("nav.insights"),
    "/export": t("nav.export"),
    "/settings": t("nav.settings"),
    "/profile": t("nav.settings"),
  };
  for (const key of Object.keys(map).sort((a, b) => b.length - a.length)) {
    if (key === "/") {
      if (route.path === "/") return map[key];
    } else if (route.path.startsWith(key)) {
      return map[key];
    }
  }
  return t("app.name");
});

async function cycleLocale() {
  const codes = (locales.value as { code: string }[]).map((l) => l.code);
  const idx = codes.indexOf(locale.value);
  const next = codes[(idx + 1) % codes.length];
  await setLocale(next as "zh" | "en" | "fr");
}
</script>
