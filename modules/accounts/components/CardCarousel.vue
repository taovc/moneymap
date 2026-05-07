<template>
  <div class="relative w-full min-w-0 overflow-hidden">
    <!-- Inner scroll track. Width is bounded by the outer overflow-hidden,
         so horizontal overflow scrolls internally instead of pushing the
         page wide. -->
    <div
      class="mcs-card-scroll -mx-1 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth px-1 pb-4"
    >
      <div
        v-for="card in cards"
        :key="card.id"
        class="snap-start shrink-0 basis-[320px]"
      >
        <BankCard
          :card="card"
          :total-cents="totalsByCard[card.id] ?? 0"
          :account-count="countsByCard[card.id] ?? 0"
          :active="card.id === activeCardId"
          @click="emit('select', card.id)"
        />
      </div>

      <!-- Add card slot -->
      <div class="snap-start shrink-0 basis-[320px]">
        <button
          type="button"
          class="flex aspect-[16/10] w-full flex-col items-center justify-center gap-3 rounded-mcs-xl border border-dashed border-mcs-stroke-2 bg-mcs-card text-mcs-text-2 transition hover:border-white/30 hover:bg-mcs-card-2 hover:text-mcs-text"
          @click="emit('add')"
        >
          <Plus :size="22" :stroke-width="1.75" />
          <span class="text-[13px] font-medium">{{ $t("cards.list.addCard") }}</span>
        </button>
      </div>
    </div>

  </div>
</template>

<style scoped>
/* Slim, theme-matched horizontal scrollbar (only this carousel) */
.mcs-card-scroll::-webkit-scrollbar {
  height: 6px;
}
.mcs-card-scroll::-webkit-scrollbar-track {
  background: transparent;
}
.mcs-card-scroll::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.08);
  border-radius: 999px;
}
.mcs-card-scroll::-webkit-scrollbar-thumb:hover {
  background: rgba(255, 255, 255, 0.18);
}
.mcs-card-scroll {
  scrollbar-width: thin;
  scrollbar-color: rgba(255, 255, 255, 0.12) transparent;
}
</style>

<script setup lang="ts">
import { Plus } from "lucide-vue-next";
import type { Card } from "~/types/types";
import BankCard from "./BankCard.vue";

defineProps<{
  cards: Card[];
  totalsByCard: Record<string, number>;
  countsByCard: Record<string, number>;
  activeCardId: string | null;
}>();
const emit = defineEmits<{ select: [id: string]; add: [] }>();
</script>
