<template>
  <div class="space-y-6">
    <!-- Help banner -->
    <div class="rounded-mcs bg-white/[.03] px-4 py-3 text-[12px] text-mcs-text-2">
      <Info :size="13" :stroke-width="1.75" class="mr-1.5 inline -mt-px text-mcs-text-3" />
      {{ $t("profile.info") }}
    </div>

    <!-- French status -->
    <div>
      <label class="mcs-label mb-2 block">{{ $t("profile.statusLabel") }}</label>
      <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <button
          v-for="opt in STATUS_OPTIONS"
          :key="opt.value"
          type="button"
          class="flex items-center gap-2.5 rounded-mcs border bg-white/[.03] px-3 py-2.5 text-left transition hover:bg-white/[.06]"
          :class="
            local.status === opt.value
              ? 'border-white/25 bg-white/[.07]'
              : 'border-mcs-stroke'
          "
          @click="set('status', local.status === opt.value ? undefined : opt.value)"
        >
          <component
            :is="opt.icon"
            :size="14"
            :stroke-width="1.75"
            class="shrink-0 text-mcs-text-2"
          />
          <span class="text-[12.5px] font-medium">{{ opt.label }}</span>
        </button>
      </div>
    </div>

    <!-- Auto-entrepreneur sub-category (conditional) -->
    <div v-if="local.status === 'AUTO_ENTREPRENEUR'">
      <label class="mcs-label mb-2 block">{{ $t("profile.aeCategory") }}</label>
      <Select
        :model-value="local.autoEntrepreneurCategory"
        :options="AE_CATEGORIES"
        option-label="label"
        option-value="value"
        fluid
        class="w-full"
        :placeholder="$t('profile.aeCategoryPlaceholder')"
        @update:model-value="set('autoEntrepreneurCategory', $event)"
      />
    </div>

    <!-- Birth year -->
    <div>
      <label class="mcs-label mb-2 block">{{ $t("profile.birthYear") }}</label>
      <InputNumber
        :model-value="local.birthYear"
        :min="1900"
        :max="2030"
        :use-grouping="false"
        :placeholder="$t('profile.birthYearPlaceholder')"
        fluid
        class="w-40"
        @update:model-value="(v: number | undefined) => set('birthYear', v)"
      />
    </div>

    <!-- Marital -->
    <div>
      <label class="mcs-label mb-2 block">{{ $t("profile.marital") }}</label>
      <Select
        :model-value="local.marital"
        :options="MARITAL_OPTIONS"
        option-label="label"
        option-value="value"
        fluid
        class="w-full"
        :placeholder="$t('profile.maritalPlaceholder')"
        @update:model-value="set('marital', $event)"
      />
    </div>

    <!-- Children -->
    <div>
      <label class="mcs-label mb-2 block">{{ $t("profile.children") }}</label>
      <InputNumber
        :model-value="local.childrenCount"
        :min="0"
        :max="20"
        placeholder="0"
        fluid
        class="w-32"
        @update:model-value="(v: number | undefined) => set('childrenCount', v)"
      />
    </div>

    <!-- Free note -->
    <div>
      <label class="mcs-label mb-2 block">{{ $t("profile.freeNote") }}</label>
      <Textarea
        :model-value="local.freeNote"
        rows="4"
        fluid
        class="w-full"
        :placeholder="$t('profile.freeNotePlaceholder')"
        @update:model-value="(v: string | undefined) => set('freeNote', v)"
      />
    </div>

    <!-- Status footer -->
    <div class="flex items-center gap-3 rounded-mcs bg-white/[.03] px-4 py-3 text-[12px]">
      <CheckCircle2
        v-if="hasAnyField"
        :size="14"
        :stroke-width="1.75"
        class="text-mcs-positive"
      />
      <CircleDashed
        v-else
        :size="14"
        :stroke-width="1.75"
        class="text-mcs-text-3"
      />
      <span class="text-mcs-text-2">
        {{
          hasAnyField
            ? $t("profile.statusFilled")
            : $t("profile.statusEmpty")
        }}
      </span>
    </div>
  </div>
</template>

<script setup lang="ts">
import {
  Briefcase,
  Building2,
  CheckCircle2,
  CircleDashed,
  GraduationCap,
  Info,
  Sparkle,
  User,
  UserCog,
  UserRoundCheck,
  Users,
} from "lucide-vue-next";
import InputNumber from "@/volt/InputNumber.vue";
import Select from "@/volt/Select.vue";
import Textarea from "@/volt/Textarea.vue";
import type {
  AutoEntrepreneurCategory,
  FrenchStatus,
  MaritalStatus,
  UserProfile,
} from "~/types/types";

const { t } = useI18n();

const STATUS_OPTIONS = computed<{
  value: FrenchStatus;
  label: string;
  icon: any;
}[]>(() => [
  { value: "PARTICULIER", label: t("profile.status.particulier"), icon: User },
  { value: "SALARIE", label: t("profile.status.salarie"), icon: UserRoundCheck },
  { value: "AUTO_ENTREPRENEUR", label: t("profile.status.autoEntrepreneur"), icon: Sparkle },
  { value: "FREELANCE_BNC", label: t("profile.status.freelanceBnc"), icon: Briefcase },
  { value: "GERANT_SARL", label: t("profile.status.gerantSarl"), icon: Building2 },
  { value: "TNS", label: t("profile.status.tns"), icon: UserCog },
  { value: "ETUDIANT", label: t("profile.status.etudiant"), icon: GraduationCap },
  { value: "RETRAITE", label: t("profile.status.retraite"), icon: Users },
  { value: "OTHER", label: t("profile.status.other"), icon: User },
]);

const AE_CATEGORIES = computed<{ value: AutoEntrepreneurCategory; label: string }[]>(() => [
  { value: "BIC_VENTE", label: t("profile.aeCat.bicVente") },
  { value: "BIC_SERVICES", label: t("profile.aeCat.bicServices") },
  { value: "BNC", label: t("profile.aeCat.bnc") },
]);

const MARITAL_OPTIONS = computed<{ value: MaritalStatus; label: string }[]>(() => [
  { value: "CELIBATAIRE", label: t("profile.maritalOpt.celibataire") },
  { value: "PACSE", label: t("profile.maritalOpt.pacse") },
  { value: "MARIE", label: t("profile.maritalOpt.marie") },
  { value: "DIVORCE", label: t("profile.maritalOpt.divorce") },
  { value: "VEUF", label: t("profile.maritalOpt.veuf") },
]);

const profileStore = useProfile();

interface LocalProfile extends Partial<Omit<UserProfile, "id" | "updatedAt">> {}

const local = ref<LocalProfile>({});

onMounted(async () => {
  await profileStore.refresh();
  if (profileStore.profile.value) {
    const { id, updatedAt, ...rest } = profileStore.profile.value;
    local.value = { ...rest };
  }
});

watch(
  () => profileStore.profile.value,
  (p) => {
    if (!p) return;
    const { id, updatedAt, ...rest } = p;
    local.value = { ...rest };
  },
);

const hasAnyField = computed(() => {
  return Boolean(
    local.value.status ||
      local.value.birthYear ||
      local.value.marital ||
      local.value.childrenCount ||
      local.value.autoEntrepreneurCategory ||
      local.value.freeNote?.trim(),
  );
});

let saveTimer: ReturnType<typeof setTimeout> | null = null;

async function set<K extends keyof LocalProfile>(
  key: K,
  value: LocalProfile[K],
) {
  local.value = { ...local.value, [key]: value };
  if (key === "status" && value !== "AUTO_ENTREPRENEUR") {
    local.value.autoEntrepreneurCategory = undefined;
  }
  if (saveTimer !== null) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    profileStore.update({ ...local.value });
  }, 280);
}

onScopeDispose(() => {
  if (saveTimer !== null) clearTimeout(saveTimer);
});
</script>
