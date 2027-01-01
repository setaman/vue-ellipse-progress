<template>
  <g class="ep-half-circle--loader__container" :style="{ opacity: loaderOpacity }">
    <path
      :stroke-width="loader.thickness"
      class="ep-half-circle--loader animation__loading"
      :d="loaderPath"
      fill="transparent"
      :stroke="loaderColor"
      :stroke-dasharray="loaderCircumference"
      :stroke-linecap="loader.line ?? undefined"
      :style="{
        transitionTimingFunction: 'ease-in-out',
        transitionDuration: `${loaderDuration}ms`,
        transformOrigin: '50% 50%',
        animationDuration: loaderAnimationDuration,
        '--ep-loading-stroke-offset': loaderCircumference * 0.2,
        '--ep-circumference': loaderCircumference,
        '--ep-negative-circumference': loaderCircumference * -1,
      }"
    >
    </path>
  </g>
</template>
<script setup lang="ts">
import type { UseCircleReturn } from "./useCircle";

const { circle } = defineProps<{ circle: UseCircleReturn }>();
const { loader, loaderCircumference, loaderColor, loaderOpacity, loaderDuration, loaderAnimationDuration, loaderPath } =
  circle;
</script>

<style scoped lang="scss">
g.ep-half-circle {
  transform-origin: 50% 50%;
}
</style>
