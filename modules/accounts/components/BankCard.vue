<template>
  <div
    class="group relative flex aspect-[16/10] w-full cursor-pointer flex-col justify-between overflow-hidden rounded-mcs-xl p-5 transition-all duration-300 hover:-translate-y-[2px]"
    :style="cardStyle"
    :class="active ? 'ring-1 ring-white/30' : 'ring-0'"
    @click="emit('click')"
  >
    <!-- Subtle horizontal lines texture -->
    <div
      class="pointer-events-none absolute inset-0 opacity-[0.06]"
      :style="{
        backgroundImage:
          'repeating-linear-gradient(0deg, currentColor 0 1px, transparent 1px 6px)',
        color: textColor,
      }"
    />
    <!-- Highlight overlay (very subtle) -->
    <div
      class="pointer-events-none absolute inset-0"
      :style="{
        backgroundImage:
          'radial-gradient(ellipse 70% 50% at 0% 0%, rgba(255,255,255,.10), transparent 60%)',
      }"
    />

    <!-- Top row -->
    <div class="relative flex items-start justify-between">
      <!-- Chip (pure SVG, no emoji) -->
      <div
        class="flex h-7 w-9 items-center justify-center rounded-[5px] border"
        :style="chipStyle"
      >
        <div
          class="grid h-3 w-5 grid-cols-3 gap-px"
          :style="{ color: textColor, opacity: 0.7 }"
        >
          <span class="bg-current" />
          <span class="bg-current" />
          <span class="bg-current" />
          <span class="bg-current" />
          <span class="bg-current" />
          <span class="bg-current" />
        </div>
      </div>
      <div
        class="text-right font-mono text-[10px] font-semibold tracking-[0.2em]"
        :style="{ color: textColor, opacity: 0.55 }"
      >
        {{ monogram }}
      </div>
    </div>

    <!-- Middle: bank brand line -->
    <div class="relative">
      <div
        class="text-[11px] font-medium tracking-[0.18em] uppercase"
        :style="{ color: textColor, opacity: 0.55 }"
      >
        {{ card.bank ?? card.name }}
      </div>
    </div>

    <!-- Bottom row: card name + total + count -->
    <div class="relative flex items-end justify-between">
      <div>
        <div
          class="text-[12px] font-medium tracking-tight"
          :style="{ color: textColor, opacity: 0.7 }"
        >
          {{ card.name }}
        </div>
        <div
          class="mt-1 mcs-num text-[22px] font-semibold leading-none tracking-tight"
          :style="{ color: textColor }"
        >
          {{ totalLabel }}
        </div>
      </div>
      <div
        class="text-right text-[11px] tracking-tight"
        :style="{ color: textColor, opacity: 0.55 }"
      >
        {{ accountCount }} {{ accountCount === 1 ? "compte" : "comptes" }}
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { Card } from "~/types/types";
import { autoMonogram, isLightTone } from "~/utils/account-templates";
import { formatMoney } from "~/utils/money";

const props = defineProps<{
  card: Card;
  totalCents: number;
  accountCount: number;
  active?: boolean;
}>();
const emit = defineEmits<{ click: [] }>();

const monogram = computed(
  () => props.card.monogram ?? autoMonogram(props.card.name),
);

const useDarkText = computed(() => isLightTone(props.card.accentColor));
const textColor = computed(() =>
  useDarkText.value ? "rgba(20,22,28,0.95)" : "rgba(255,255,255,0.95)",
);

const cardStyle = computed(() => {
  const base = `var(${props.card.accentColor})`;
  // Single tone with a slight inner shading at the bottom — keeps it solid
  // while avoiding the flat-decal look. No rainbow gradients.
  return {
    background: `linear-gradient(165deg, ${base} 0%, color-mix(in srgb, ${base}, #000 18%) 100%)`,
    boxShadow:
      "0 1px 0 rgba(255,255,255,0.06) inset, 0 14px 36px rgba(0,0,0,0.34)",
  };
});

const chipStyle = computed(() => ({
  background: useDarkText.value
    ? "rgba(0,0,0,0.06)"
    : "rgba(255,255,255,0.10)",
  borderColor: useDarkText.value
    ? "rgba(0,0,0,0.18)"
    : "rgba(255,255,255,0.22)",
}));

const totalLabel = computed(() => formatMoney(props.totalCents));
</script>
