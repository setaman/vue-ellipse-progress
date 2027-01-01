<template>
  <component
    :is="gradientComponent"
    :id="`ep-${type}-gradient-${uid}`"
    x1="0%"
    y1="100%"
    x2="0%"
    y2="0%"
    area-hidden="true"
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

// `string` and not the two tag names: the template sets `area-hidden`, which is not an SVG attribute (a typo of
// `aria-hidden` that v2 renders as it is), and a union of tag names would check the attributes against SVG
const gradientComponent = computed((): string => (color.radial ? "radialGradient" : "linearGradient"));
</script>
