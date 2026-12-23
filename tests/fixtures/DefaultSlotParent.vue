<!-- A compiled template that passes a default slot, so Vue sees the slot as stable -->
<script setup>
import VueEllipseProgress from "@/components/VueEllipseProgress.vue";

defineProps({
  progress: { type: Number, required: true },
  half: { type: Boolean, default: false },
});
</script>

<template>
  <VueEllipseProgress :progress="progress" :half="half" animation="default 0 0">
    <template #default="{ counterTick }">
      <b>{{ counterTick.currentFormattedValue }}</b>
    </template>
  </VueEllipseProgress>
</template>
