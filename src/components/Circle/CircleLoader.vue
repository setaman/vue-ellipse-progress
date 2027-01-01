<template>
  <g class="ep-circle--loader__container" :style="{ opacity: loaderOpacity }">
    <circle
      class="ep-circle--loader animation__loading"
      :r="loaderRadius"
      :cx="loaderPosition"
      :cy="loaderPosition"
      fill="transparent"
      :stroke="loaderColor"
      :stroke-width="loader.thickness"
      :stroke-linecap="loader.line ?? undefined"
      :stroke-dasharray="loaderCircumference"
      :style="{
        transition: 'all',
        transitionTimingFunction: 'ease-in-out',
        transitionDuration: `${loaderDuration}ms`,
        transformOrigin: '50% 50%',
        animationDuration: loaderAnimationDuration,
        '--ep-loading-stroke-offset': loaderCircumference * 0.2,
        '--ep-circumference': loaderCircumference,
      }"
    >
    </circle>
  </g>
</template>

<script setup lang="ts">
import type { UseCircleReturn } from "./useCircle";

const { circle } = defineProps<{ circle: UseCircleReturn }>();
const {
  loader,
  loaderCircumference,
  loaderColor,
  loaderOpacity,
  loaderDuration,
  loaderAnimationDuration,
  loaderRadius,
  loaderPosition,
} = circle;
</script>

<style scoped lang="scss"></style>
