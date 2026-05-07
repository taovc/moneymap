<template>
  <div class="space-y-3">
    <div class="rounded-mcs bg-white/[.03] px-4 py-3 text-[12px] text-mcs-text-2">
      <Info :size="13" :stroke-width="1.75" class="mr-1.5 inline -mt-px text-mcs-text-3" />
      {{ $t("dataManagement.info") }}
    </div>

    <div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
      <button
        type="button"
        class="flex flex-col items-start gap-2 rounded-mcs border border-mcs-stroke bg-white/[.02] p-4 text-left transition hover:border-white/15 hover:bg-white/[.05]"
        @click="onExport"
      >
        <div class="flex h-9 w-9 items-center justify-center rounded-full bg-white/[.06]">
          <Download :size="14" :stroke-width="1.75" class="text-mcs-text" />
        </div>
        <div>
          <div class="text-[13px] font-medium text-mcs-text">
            {{ $t("dataManagement.exportTitle") }}
          </div>
          <div class="text-[11px] text-mcs-text-3">
            {{ $t("dataManagement.exportSub") }}
          </div>
        </div>
      </button>

      <button
        type="button"
        class="flex flex-col items-start gap-2 rounded-mcs border border-mcs-stroke bg-white/[.02] p-4 text-left transition hover:border-white/15 hover:bg-white/[.05]"
        @click="fileInput?.click()"
      >
        <div class="flex h-9 w-9 items-center justify-center rounded-full bg-white/[.06]">
          <Upload :size="14" :stroke-width="1.75" class="text-mcs-text" />
        </div>
        <div>
          <div class="text-[13px] font-medium text-mcs-text">
            {{ $t("dataManagement.importTitle") }}
          </div>
          <div class="text-[11px] text-mcs-text-3">
            {{ $t("dataManagement.importSub") }}
          </div>
        </div>
      </button>

      <button
        type="button"
        class="flex flex-col items-start gap-2 rounded-mcs border border-mcs-danger/25 bg-mcs-danger-soft p-4 text-left transition hover:border-mcs-danger/40 hover:bg-mcs-danger/15"
        @click="confirmWipe = true"
      >
        <div class="flex h-9 w-9 items-center justify-center rounded-full bg-mcs-danger/20">
          <Trash2 :size="14" :stroke-width="1.75" class="text-mcs-danger" />
        </div>
        <div>
          <div class="text-[13px] font-medium text-mcs-danger">
            {{ $t("dataManagement.wipeTitle") }}
          </div>
          <div class="text-[11px] text-mcs-danger/70">
            {{ $t("dataManagement.wipeSub") }}
          </div>
        </div>
      </button>
    </div>

    <input
      ref="fileInput"
      type="file"
      accept=".json,application/json"
      class="hidden"
      @change="onFileChosen"
    />

    <ConfirmDialog
      v-model:visible="confirmImport"
      :title="$t('dataManagement.importConfirmTitle')"
      :message="
        $t('dataManagement.importConfirmMsg', { filename: pendingFileName })
      "
      :confirm-label="$t('dataManagement.importConfirm')"
      :cancel-label="$t('common.cancel')"
      variant="danger"
      @confirm="doImport"
      @cancel="cancelImport"
    />

    <!-- Demo data row, shown only when demo records are detected -->
    <div
      v-if="demoPresent"
      class="flex flex-wrap items-center gap-3 rounded-mcs border border-mcs-stroke bg-white/[.02] px-4 py-3"
    >
      <Sparkles :size="13" :stroke-width="1.75" class="text-mcs-text-3" />
      <div class="min-w-0 flex-1 text-[12px] text-mcs-text-2">
        {{ $t("dataManagement.demoLabel") }}
      </div>
      <button
        type="button"
        class="rounded-mcs-pill bg-white/[.05] px-3 py-1.5 text-[11.5px] text-mcs-text-2 transition hover:bg-white/[.10] hover:text-mcs-text"
        :disabled="clearingDemo"
        @click="onClearDemo"
      >
        <Loader2 v-if="clearingDemo" :size="11" class="-mt-px mr-1 inline animate-spin" />
        {{
          clearingDemo
            ? $t("dataManagement.demoClearing")
            : $t("dataManagement.demoClear")
        }}
      </button>
    </div>

    <ConfirmDialog
      v-model:visible="confirmWipe"
      :title="$t('dataManagement.wipeConfirmTitle')"
      :message="$t('dataManagement.wipeConfirmMsg')"
      :confirm-label="$t('dataManagement.wipeConfirm')"
      :cancel-label="$t('common.cancel')"
      variant="danger"
      @confirm="doWipe"
    />
  </div>
</template>

<script setup lang="ts">
import { Download, Info, Loader2, Sparkles, Trash2, Upload } from "lucide-vue-next";
import ConfirmDialog from "~/modules/ui/components/ConfirmDialog.vue";
import {
  exportSnapshot,
  importSnapshot,
  wipeDatabase,
  type DatabaseSnapshot,
} from "~/utils/db";
import { clearDemoData, hasDemoData } from "~/utils/demo-data";

const emit = defineEmits<{ changed: [] }>();
const { t } = useI18n();

const demoPresent = ref(false);
const clearingDemo = ref(false);

onMounted(async () => {
  try {
    demoPresent.value = await hasDemoData();
  } catch {
    demoPresent.value = false;
  }
});

async function onClearDemo() {
  if (clearingDemo.value) return;
  clearingDemo.value = true;
  try {
    await clearDemoData();
    demoPresent.value = false;
    emit("changed");
    location.reload();
  } finally {
    clearingDemo.value = false;
  }
}

const fileInput = ref<HTMLInputElement | null>(null);
const confirmImport = ref(false);
const confirmWipe = ref(false);
const pendingSnapshot = ref<DatabaseSnapshot | null>(null);
const pendingFileName = ref<string>("");

async function onExport() {
  const snap = await exportSnapshot();
  const json = JSON.stringify(snap, null, 2);
  const blob = new Blob([json], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
  link.href = url;
  link.download = `moneymap-${stamp}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

async function onFileChosen(ev: Event) {
  const input = ev.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  try {
    const text = await file.text();
    const snap = JSON.parse(text) as DatabaseSnapshot;
    if (!snap.schemaVersion || !Array.isArray(snap.cards)) {
      throw new Error("Invalid snapshot");
    }
    pendingSnapshot.value = snap;
    pendingFileName.value = file.name;
    confirmImport.value = true;
  } catch (e) {
    alert(t("dataManagement.parseError", { msg: (e as Error).message }));
  } finally {
    input.value = "";
  }
}

async function doImport() {
  if (!pendingSnapshot.value) return;
  try {
    await importSnapshot(pendingSnapshot.value);
    pendingSnapshot.value = null;
    pendingFileName.value = "";
    emit("changed");
    location.reload();
  } catch (e) {
    alert(t("dataManagement.importError", { msg: (e as Error).message }));
  }
}

function cancelImport() {
  pendingSnapshot.value = null;
  pendingFileName.value = "";
}

async function doWipe() {
  await wipeDatabase();
  location.reload();
}
</script>
