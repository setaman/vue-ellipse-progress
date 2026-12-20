<template>
  <g class="ep-circle--loader__container" :style="{ opacity: opacity }">
    <circle
      class="ep-circle--loader animation__loading"
      :r="radius"
      :cx="position"
      :cy="position"
      fill="transparent"
      :stroke="loaderColor"
      :stroke-width="options.thickness"
      :stroke-linecap="options.line"
      :stroke-dasharray="circumference"
      :style="{
        transition: 'all',
        transitionTimingFunction: styles.transitionTimingFunction,
        transitionDuration: `${styles['animation-duration']}ms`,
        transformOrigin: styles.transformOrigin,
        animationDuration: animationDurationStyle,
        '--ep-loading-stroke-offset': styles['--ep-loading-stroke-offset'],
        '--ep-circumference': styles['--ep-circumference'],
      }"
    >
    </circle>
  </g>
</template>

<script lang="ts">
import { defineComponent } from "vue";
import CircleMixin from "./circleMixin";
import type { VeProgressGradient } from "@/types";
import type { ParsedLoaderOptions } from "../internal";

export default defineComponent({
  name: "CircleLoader",
  mixins: [CircleMixin],
  computed: {
    position() {
      return this.options.size / 2;
    },
    circumference() {
      return this.radius * 2 * Math.PI;
    },
    opacity(this: { options: ParsedLoaderOptions }): number {
      return this.options.opacity && this.options.opacity >= 0 ? this.options.opacity : 0.55;
    },
    animationDuration(this: { options: ParsedLoaderOptions }): number {
      return this.options.duration && this.options.duration >= 0 ? this.options.duration : 1000;
    },
    animationDurationStyle() {
      return `${this.animationDuration * 2}ms, ${this.animationDuration}ms`;
    },
    loaderColor(): string {
      return Array.isArray((this.options.loader.color as VeProgressGradient).colors)
        ? `url(#ep-loader-gradient-${this.options.uid})`
        : (this.options.color as string);
    },
  },
});
</script>

<style scoped lang="scss"></style>
