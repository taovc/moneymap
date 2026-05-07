<template>
  <svg
    viewBox="0 0 64 64"
    xmlns="http://www.w3.org/2000/svg"
    :class="animated ? 'logo-anim' : ''"
  >
    <rect width="64" height="64" rx="14" fill="#0a0e16" />
    <!-- Soft grid hairlines (premium chart vibe) -->
    <g stroke="rgba(255,255,255,0.04)" stroke-width="1">
      <line x1="12" y1="52" x2="56" y2="52" />
      <line x1="12" y1="52" x2="12" y2="14" />
    </g>
    <!-- Trajectory curve: gentle hockey-stick / compound-interest shape.
         Flat across first ~half, then accelerates upward. -->
    <path
      class="trace"
      d="M 12 50 C 18 47, 22 45, 26 43 C 30 40, 32 41, 36 37 C 42 31, 48 28, 54 24"
      stroke="white"
      stroke-width="2.4"
      fill="none"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
    <!-- Endpoint dot -->
    <circle class="endpoint" cx="54" cy="24" r="3" fill="white" />
    <circle class="endpoint-halo" cx="54" cy="24" r="3" fill="white" />
  </svg>
</template>

<script setup lang="ts">
defineProps<{ animated?: boolean }>();
</script>

<style scoped>
.logo-anim .trace {
  stroke-dasharray: 70;
  stroke-dashoffset: 70;
  animation: trace-draw 2.4s ease-in-out infinite;
}
.logo-anim .endpoint {
  opacity: 0;
  animation: endpoint-show 2.4s ease-in-out infinite;
}
.logo-anim .endpoint-halo {
  opacity: 0;
  transform-origin: 54px 24px;
  animation: endpoint-halo 2.4s ease-out infinite;
}
@keyframes trace-draw {
  0% { stroke-dashoffset: 70; }
  45% { stroke-dashoffset: 0; }
  100% { stroke-dashoffset: 0; }
}
@keyframes endpoint-show {
  0%, 40% { opacity: 0; transform: scale(0.6); transform-box: fill-box; transform-origin: center; }
  50% { opacity: 1; transform: scale(1); }
  100% { opacity: 1; transform: scale(1); }
}
@keyframes endpoint-halo {
  0%, 50% { opacity: 0; transform: scale(1); }
  60% { opacity: 0.4; }
  100% { opacity: 0; transform: scale(3); }
}
</style>
