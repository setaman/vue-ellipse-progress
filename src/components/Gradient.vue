<template>
  <component
    :is="gradientComponent"
    :id="`ep-${type}-gradient-${uid}`"
    x1="0%"
    y1="100%"
    x2="0%"
    y2="0%"
    aria-hidden="true"
  >
    <stop
      v-for="(col, i) in color.colors"
      :key="i"
      :offset="`${col.offset}%`"
      :stop-color="`${col.color}`"
      :stop-opacity="`${isValidNumber(col.opacity) ? col.opacity : 1}`"
    />
  </component>
</template>
<script setup lang="ts">
import { computed } from "vue";
import { isValidNumber } from "@/utils";
import type { VeProgressGradient } from "../types";

const { color } = defineProps<{
  color: VeProgressGradient;
  // which colour of the circle the gradient belongs to, part of the element id
  type: "progress" | "progress-fill" | "empty" | "empty-fill" | "loader";
  uid: number;
}>();

const gradientComponent = computed(() => (color.radial ? "radialGradient" : "linearGradient"));
</script>
