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
<script lang="ts">
import { defineComponent } from "vue";
import type { PropType } from "vue";
import { isValidNumber } from "@/utils";
import type { VeProgressGradient } from "@/types";

export default defineComponent({
  name: "Gradient",
  props: {
    color: {
      type: Object as PropType<VeProgressGradient>,
      required: true,
    },
    type: {
      type: String,
      required: true,
    },
    uid: {
      type: Number,
      required: true,
    },
  },
  methods: {
    isValidNumber(value: unknown) {
      return isValidNumber(value);
    },
  },
  computed: {
    // `string` and not the two tag names: the template sets `area-hidden`, which is not an SVG attribute (a typo of
    // `aria-hidden` that v2 renders as it is), and a union of tag names would check the attributes against SVG
    gradientComponent(): string {
      return this.color.radial ? "radialGradient" : "linearGradient";
    },
  },
});
</script>
