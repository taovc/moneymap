<template>
  <ClientOnly>
    <div class="space-y-5 pt-2">
      <PageGuideBanner
        page-key="settings"
        :icon="SlidersHorizontal"
        :title="$t('settings.banner.title')"
        :body="$t('settings.banner.body')"
      />

      <!-- Profile -->
      <section class="mcs-card p-4 md:p-6">
        <div class="mb-5 flex items-center gap-3">
          <div
            class="flex h-9 w-9 items-center justify-center rounded-full bg-white/5"
          >
            <UserCircle :size="16" :stroke-width="1.75" class="text-mcs-text" />
          </div>
          <div>
            <div class="text-[15px] font-semibold tracking-tight text-mcs-text">
              {{ $t("settings.profile.title") }}
            </div>
            <div class="text-[12px] text-mcs-text-3">
              {{ $t("settings.profile.subtitle") }}
            </div>
          </div>
        </div>
        <ProfileForm />
      </section>

      <!-- Display settings -->
      <section class="mcs-card p-4 md:p-6">
        <div class="mb-5 flex items-center gap-3">
          <div
            class="flex h-9 w-9 items-center justify-center rounded-full bg-white/5"
          >
            <Settings :size="16" :stroke-width="1.75" class="text-mcs-text" />
          </div>
          <div>
            <div class="text-[15px] font-semibold tracking-tight text-mcs-text">
              {{ $t("settings.display.title") }}
            </div>
            <div class="text-[12px] text-mcs-text-3">
              {{ $t("settings.display.subtitle") }}
            </div>
          </div>
        </div>
        <DisplaySettings />
      </section>

      <!-- CSV import + reconcile -->
      <section class="mcs-card p-4 md:p-6">
        <div class="mb-5 flex items-center gap-3">
          <div
            class="flex h-9 w-9 items-center justify-center rounded-full bg-white/5"
          >
            <FileSpreadsheet
              :size="16"
              :stroke-width="1.75"
              class="text-mcs-text"
            />
          </div>
          <div>
            <div class="text-[15px] font-semibold tracking-tight text-mcs-text">
              {{ $t("settings.csv.title") }}
            </div>
            <div class="text-[12px] text-mcs-text-3">
              {{ $t("settings.csv.subtitle") }}
            </div>
          </div>
        </div>
        <CsvImport />
      </section>

      <!-- Data management -->
      <section class="mcs-card p-4 md:p-6">
        <div class="mb-5 flex items-center gap-3">
          <div
            class="flex h-9 w-9 items-center justify-center rounded-full bg-white/5"
          >
            <Database :size="16" :stroke-width="1.75" class="text-mcs-text" />
          </div>
          <div>
            <div class="text-[15px] font-semibold tracking-tight text-mcs-text">
              {{ $t("settings.data.title") }}
            </div>
            <div class="text-[12px] text-mcs-text-3">
              {{ $t("settings.data.subtitle") }}
            </div>
          </div>
        </div>
        <DataManagement />
      </section>

      <!-- Build info -->
      <section class="mcs-card p-4 md:p-6">
        <div class="grid grid-cols-3 gap-4 text-[12px]">
          <div>
            <div class="mcs-label">{{ $t("settings.build.version") }}</div>
            <div class="mt-1 text-mcs-text">{{ $t("app.version") }}</div>
          </div>
          <div>
            <div class="mcs-label">{{ $t("settings.build.storage") }}</div>
            <div class="mt-1 text-mcs-text">
              {{ $t("settings.build.storageValue") }}
            </div>
          </div>
          <div>
            <div class="mcs-label">{{ $t("settings.build.network") }}</div>
            <div class="mt-1 text-mcs-text">
              {{ $t("settings.build.networkValue") }}
            </div>
          </div>
        </div>
      </section>
    </div>
  </ClientOnly>
</template>

<script setup lang="ts">
import {
  Database,
  FileSpreadsheet,
  Settings,
  SlidersHorizontal,
  UserCircle,
} from "lucide-vue-next";
import ProfileForm from "~/modules/profile/components/ProfileForm.vue";
import PageGuideBanner from "~/modules/ui/components/PageGuideBanner.vue";
import DataManagement from "~/modules/settings/components/DataManagement.vue";
import DisplaySettings from "~/modules/settings/components/DisplaySettings.vue";
import CsvImport from "~/modules/settings/components/CsvImport.vue";

const { t } = useI18n();
useHead({
  title: t("settings.head.title"),
  meta: [{ name: "description", content: t("settings.head.description") }],
});
</script>
