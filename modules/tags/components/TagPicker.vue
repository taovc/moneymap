<template>
  <div
    class="flex flex-wrap items-center gap-1.5 rounded-mcs border border-mcs-stroke-2 bg-white/[.03] px-2.5 py-2 transition focus-within:border-white/30"
  >
    <!-- Selected tag chips -->
    <span
      v-for="tag in selectedTags"
      :key="tag.id"
      class="inline-flex items-center gap-1 rounded-mcs-pill bg-white/[.07] py-0.5 pl-2 pr-1 text-[12px] text-mcs-text"
    >
      <Tag :size="11" :stroke-width="1.75" class="text-mcs-text-3" />
      {{ tag.label }}
      <button
        type="button"
        class="ml-0.5 rounded-full p-0.5 text-mcs-text-3 hover:bg-white/10 hover:text-mcs-text"
        @click="remove(tag.id)"
      >
        <X :size="11" :stroke-width="2" />
      </button>
    </span>

    <!-- Free-text input -->
    <div class="relative flex flex-1 items-center min-w-[120px]">
      <input
        ref="inputRef"
        v-model="query"
        type="text"
        :placeholder="modelValue.length ? '' : $t('tagPicker.inputPlaceholder')"
        class="w-full bg-transparent text-[13px] text-mcs-text placeholder-mcs-text-3 outline-none"
        @keydown.enter.prevent="onCommit"
        @keydown.backspace="onBackspace"
        @focus="open = true"
        @blur="onBlur"
      />

      <!-- Suggestion popover -->
      <div
        v-if="open && filtered.length > 0"
        class="absolute left-0 top-full z-10 mt-2 w-full max-h-56 overflow-y-auto rounded-mcs border border-mcs-stroke-2 bg-mcs-bg-2 shadow-[var(--shadow-mcs-card-strong)]"
      >
        <button
          v-for="t in filtered"
          :key="t.id"
          type="button"
          class="flex w-full items-center gap-2 px-3 py-2 text-left text-[13px] text-mcs-text hover:bg-white/[.06]"
          @mousedown.prevent="select(t.id)"
        >
          <Tag :size="11" :stroke-width="1.75" class="text-mcs-text-3" />
          {{ t.label }}
        </button>
        <div
          v-if="canCreate"
          class="flex w-full items-center gap-2 border-t border-mcs-stroke px-3 py-2 text-[12px] text-mcs-text-2"
        >
          <Plus :size="11" :stroke-width="2" />
          {{ $t("tagPicker.createTag", { name: query.trim() }) }}
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Plus, Tag, X } from "lucide-vue-next";
import type { Tag as TagModel } from "~/types/types";

const props = defineProps<{
  modelValue: string[];
}>();
const emit = defineEmits<{ "update:modelValue": [v: string[]] }>();

const tags = useTags();
const query = ref("");
const open = ref(false);
const inputRef = ref<HTMLInputElement | null>(null);

onMounted(async () => {
  await tags.refresh();
});

const selectedTags = computed<TagModel[]>(() => {
  return props.modelValue
    .map((id) => tags.tags.value.find((t) => t.id === id))
    .filter((t): t is TagModel => !!t);
});

const filtered = computed(() => {
  const q = query.value.trim().toLowerCase();
  return tags.tags.value
    .filter((t) => !props.modelValue.includes(t.id))
    .filter((t) => (q ? t.label.toLowerCase().includes(q) : true))
    .slice(0, 10);
});

const canCreate = computed(() => {
  const q = query.value.trim();
  if (!q) return false;
  return !tags.tags.value.some(
    (t) => t.label.toLowerCase() === q.toLowerCase(),
  );
});

async function onCommit() {
  const q = query.value.trim();
  if (!q) return;
  const tag = await tags.ensure(q);
  if (!props.modelValue.includes(tag.id)) {
    emit("update:modelValue", [...props.modelValue, tag.id]);
  }
  query.value = "";
}

function select(id: string) {
  if (props.modelValue.includes(id)) return;
  emit("update:modelValue", [...props.modelValue, id]);
  query.value = "";
  inputRef.value?.focus();
}

function remove(id: string) {
  emit(
    "update:modelValue",
    props.modelValue.filter((t) => t !== id),
  );
}

function onBackspace() {
  if (query.value.length === 0 && props.modelValue.length > 0) {
    emit("update:modelValue", props.modelValue.slice(0, -1));
  }
}

function onBlur() {
  // Defer so suggestion clicks register first.
  setTimeout(() => {
    open.value = false;
  }, 120);
}
</script>
