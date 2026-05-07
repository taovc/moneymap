<template>
  <Popover ref="popoverRef" class="!bg-mcs-card-2 !text-mcs-text">
    <div class="w-[320px] p-1">
      <div class="px-3 pb-2 pt-1">
        <div class="mcs-label">{{ $t("scenario.menu.title") }}</div>
        <div class="mt-0.5 text-[11px] text-mcs-text-3">
          {{ $t("scenario.menu.subtitle") }}
        </div>
      </div>

      <div class="mcs-divider my-1" />

      <!-- Scenario list -->
      <div class="max-h-72 overflow-y-auto px-1">
        <div
          v-for="sc in scenarioStore.scenarios.value"
          :key="sc.id"
          class="group flex items-center gap-2 rounded-mcs px-2.5 py-2 transition hover:bg-white/[.05]"
        >
          <button
            type="button"
            class="flex flex-1 items-center gap-2 text-left"
            @click="onSelect(sc.id)"
          >
            <div
              class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full"
              :style="iconStyle(sc.id, sc.isReal)"
            >
              <component
                :is="sc.isReal ? Wallet : FlaskConical"
                :size="13"
                :stroke-width="1.75"
              />
            </div>
            <div class="min-w-0 flex-1">
              <div class="flex items-center gap-1.5">
                <span class="truncate text-[13px] font-medium text-mcs-text">
                  {{ sc.name }}
                </span>
                <span
                  v-if="sc.isReal"
                  class="rounded-full bg-mcs-positive/15 px-1.5 py-0.5 text-[9px] font-semibold tracking-wider text-mcs-positive"
                >
                  {{ $t("scenario.menu.realBadge") }}
                </span>
                <Check
                  v-if="sc.id === scenarioStore.activeScenarioId.value"
                  :size="13"
                  :stroke-width="2.5"
                  class="text-mcs-text"
                />
              </div>
              <div class="truncate text-[10.5px] text-mcs-text-3">
                {{ sc.isReal ? $t("scenario.realDesc") : $t("scenario.simDesc") }}
              </div>
            </div>
          </button>

          <!-- Inline actions: always visible on touch devices, hover-reveal on
               pointer devices so the desktop list stays clean. -->
          <div
            class="flex items-center transition [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100"
          >
            <button
              type="button"
              class="flex h-7 w-7 items-center justify-center rounded-full text-mcs-text-3 hover:bg-white/[.10] hover:text-mcs-text"
              :title="$t('scenario.menu.renameTooltip')"
              @click="askRename(sc)"
            >
              <Pencil :size="11" :stroke-width="1.75" />
            </button>
            <button
              v-if="!sc.isReal"
              type="button"
              class="flex h-7 w-7 items-center justify-center rounded-full text-mcs-text-3 hover:bg-mcs-danger/15 hover:text-mcs-danger"
              :title="$t('scenario.menu.deleteTooltip')"
              @click="askRemove(sc)"
            >
              <Trash2 :size="11" :stroke-width="1.75" />
            </button>
          </div>
        </div>
      </div>

      <div class="mcs-divider my-1" />

      <!-- Actions -->
      <div class="flex items-center gap-1 px-1 py-1">
        <button
          type="button"
          class="flex flex-1 items-center justify-center gap-1.5 rounded-mcs px-3 py-2 text-[12px] font-medium text-mcs-text transition hover:bg-white/[.05]"
          :title="$t('scenario.menu.newSandboxTooltip')"
          @click="askNew"
        >
          <Plus :size="12" :stroke-width="2" />
          {{ $t("scenario.menu.newSandbox") }}
        </button>
        <button
          type="button"
          class="flex flex-1 items-center justify-center gap-1.5 rounded-mcs px-3 py-2 text-[12px] font-medium text-mcs-text transition hover:bg-white/[.05]"
          :disabled="!scenarioStore.activeScenarioId.value"
          @click="askClone"
        >
          <Copy :size="12" :stroke-width="2" />
          {{ $t("scenario.menu.cloneCurrent") }}
        </button>
      </div>
    </div>
  </Popover>

  <!-- Rename / new / clone share one PromptDialog -->
  <PromptDialog
    v-model:visible="promptVisible"
    :title="promptTitle"
    :message="promptMessage"
    :default-value="promptDefault"
    :placeholder="promptPlaceholder"
    :icon="promptIcon"
    :confirm-label="promptConfirmLabel"
    @confirm="onPromptConfirm"
  />

  <ConfirmDialog
    v-model:visible="confirmRemoveVisible"
    :title="$t('scenario.remove.title')"
    :message="$t('scenario.remove.message', { name: pendingRemoveName })"
    :confirm-label="$t('scenario.remove.confirm')"
    :cancel-label="$t('scenario.remove.cancel')"
    variant="danger"
    @confirm="doRemove"
  />
</template>

<script setup lang="ts">
import {
  Check,
  Copy,
  FlaskConical,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  Wallet,
} from "lucide-vue-next";
import type { Component } from "vue";
import Popover from "@/volt/Popover.vue";
import ConfirmDialog from "~/modules/ui/components/ConfirmDialog.vue";
import PromptDialog from "~/modules/ui/components/PromptDialog.vue";
import type { Scenario } from "~/types/types";

const popoverRef = ref<InstanceType<typeof Popover> | null>(null);
const { t } = useI18n();
const scenarioStore = useScenario();
const workflows = useWorkflows();
const transactions = useTransactions();
const cards = useCards();
const accounts = useAccounts();

defineExpose({
  toggle(ev: Event) {
    popoverRef.value?.toggle(ev);
  },
  show(ev: Event) {
    popoverRef.value?.show(ev);
  },
  hide() {
    popoverRef.value?.hide();
  },
});

function iconStyle(id: string, isReal: boolean) {
  if (isReal) {
    return {
      background: "rgba(0, 214, 143, 0.14)",
      color: "var(--color-mcs-positive)",
    };
  }
  return {
    background: "rgba(155, 180, 206, 0.14)",
    color: "var(--color-mcs-tone-sky)",
  };
}

async function onSelect(id: string) {
  if (id === scenarioStore.activeScenarioId.value) {
    popoverRef.value?.hide();
    return;
  }
  await scenarioStore.setActive(id);
  // Cards and accounts now filter by scenario isolation, so they need a
  // refresh whenever the active scenario flips.
  await Promise.all([
    cards.refresh(),
    accounts.refresh(),
    workflows.refresh(),
    transactions.refresh(),
  ]);
  popoverRef.value?.hide();
}

// ─────────────────────────────────────────────────────────
//   Prompt dialog (shared by rename / new / clone)
// ─────────────────────────────────────────────────────────

type PromptMode = "rename" | "new" | "clone";

const promptVisible = ref(false);
const promptMode = ref<PromptMode>("new");
const promptTitle = ref("");
const promptMessage = ref<string | undefined>(undefined);
const promptDefault = ref("");
const promptPlaceholder = ref<string | undefined>(undefined);
const promptConfirmLabel = ref<string | undefined>(undefined);
const promptIcon = ref<Component | undefined>(undefined);
const renameTargetId = ref<string | null>(null);

function askRename(sc: Scenario) {
  promptMode.value = "rename";
  promptTitle.value = t("scenario.rename.title");
  promptMessage.value = t("scenario.rename.message", { name: sc.name });
  promptDefault.value = sc.name;
  promptPlaceholder.value = t("scenario.rename.placeholder");
  promptConfirmLabel.value = t("scenario.rename.confirm");
  promptIcon.value = Pencil;
  renameTargetId.value = sc.id;
  promptVisible.value = true;
}

function askNew() {
  promptMode.value = "new";
  promptTitle.value = t("scenario.create.title");
  promptMessage.value = t("scenario.create.message");
  promptDefault.value = t("scenario.create.default");
  promptPlaceholder.value = t("scenario.create.placeholder");
  promptConfirmLabel.value = t("scenario.create.confirm");
  promptIcon.value = Sparkles;
  promptVisible.value = true;
}

function askClone() {
  const active = scenarioStore.activeScenario.value;
  if (!active) return;
  promptMode.value = "clone";
  promptTitle.value = t("scenario.clone.title");
  promptMessage.value = t("scenario.clone.message", { name: active.name });
  promptDefault.value = `${active.name} · ${t("scenario.clone.defaultSuffix")}`;
  promptPlaceholder.value = t("scenario.clone.placeholder");
  promptConfirmLabel.value = t("scenario.clone.confirm");
  promptIcon.value = Copy;
  promptVisible.value = true;
}

async function onPromptConfirm(value: string) {
  if (promptMode.value === "rename") {
    if (renameTargetId.value) {
      await scenarioStore.rename(renameTargetId.value, value);
    }
    renameTargetId.value = null;
  } else if (promptMode.value === "new") {
    const sc = await scenarioStore.create(value);
    await scenarioStore.setActive(sc.id);
    await Promise.all([
      cards.refresh(),
      accounts.refresh(),
      workflows.refresh(),
      transactions.refresh(),
    ]);
    popoverRef.value?.hide();
  } else if (promptMode.value === "clone") {
    const active = scenarioStore.activeScenario.value;
    if (active) {
      const sc = await scenarioStore.clone(active.id, value);
      await scenarioStore.setActive(sc.id);
      await Promise.all([
        cards.refresh(),
        accounts.refresh(),
        workflows.refresh(),
        transactions.refresh(),
      ]);
      popoverRef.value?.hide();
    }
  }
}

// ─────────────────────────────────────────────────────────
//   Remove confirm
// ─────────────────────────────────────────────────────────

const confirmRemoveVisible = ref(false);
const pendingRemoveId = ref<string | null>(null);
const pendingRemoveName = ref("");

function askRemove(sc: Scenario) {
  pendingRemoveId.value = sc.id;
  pendingRemoveName.value = sc.name;
  confirmRemoveVisible.value = true;
}

async function doRemove() {
  if (!pendingRemoveId.value) return;
  const id = pendingRemoveId.value;
  pendingRemoveId.value = null;
  pendingRemoveName.value = "";
  await scenarioStore.remove(id);
  await Promise.all([workflows.refresh(), transactions.refresh()]);
}
</script>
