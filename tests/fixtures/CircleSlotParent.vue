<!-- A compiled template that passes a `circle-progress` slot, so Vue sees the slot as stable -->
<script setup>
import VueEllipseProgress from "@/components/VueEllipseProgress.vue";

defineProps({ progress: { type: Number, required: true } });
</script>

<template>
  <VueEllipseProgress :progress="progress" animation="default 0 0">
    <template #circle-progress="{ attrs }">
      <circle class="custom" :r="attrs.radius" :style="attrs.styles" />
    </template>
  </VueEllipseProgress>
</template>
