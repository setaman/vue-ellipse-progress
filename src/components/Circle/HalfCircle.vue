<template>
  <g
    class="ep-half-circle"
    :style="{
      transitionTimingFunction: styles.transitionTimingFunction,
      transform: `rotate(${angle}deg)`,
    }"
  >
    <path
      v-if="hasEmptyColorFill"
      :fill="emptyColorFill"
      class="ep-half-circle--empty__fill"
      :d="emptyFillPath"
      :style="{
        transition: styles.transition,
      }"
      :class="{ 'ep-circle--nodata': !dataIsAvailable }"
    >
    </path>
    <path
      :stroke-width="emptyThickness"
      fill="transparent"
      :stroke="emptyColor"
      class="ep-half-circle--empty"
      :d="emptyPath"
      :stroke-linecap="line"
      :stroke-dasharray="emptyDasharray"
      :style="{
        transitionDuration: animationDuration,
        transitionTimingFunction: styles.transitionTimingFunction,
      }"
      :class="{ 'ep-circle--nodata': !dataIsAvailable }"
    >
    </path>
    <path
      v-if="hasColorFill"
      class="ep-half-circle--progress__fill"
      :d="fillPath"
      :fill="colorFill"
      :style="{ transition: styles.transition }"
    >
    </path>
    <fade-in-transition>
      <g v-if="isLoading">
        <half-circle-loader :circle="circle" />
      </g>
    </fade-in-transition>
    <path
      @animationstart="toggleIsAnimationPlaying"
      @animationend="toggleIsAnimationPlaying"
      :stroke-width="thickness"
      class="ep-half-circle--progress ep-circle--progress"
      :class="animationClass"
      :d="path"
      fill="transparent"
      :stroke="color"
      :stroke-dasharray="circumference"
      :stroke-linecap="line"
      :style="styles"
    >
    </path>
  </g>
</template>
<script setup lang="ts">
import type { UseCircleReturn } from "./useCircle";
import { useProgressLine } from "./useProgressLine";
import FadeInTransition from "../FadeInTransition.vue";
import HalfCircleLoader from "./HalfCircleLoader.vue";

const { circle } = defineProps<{ circle: UseCircleReturn }>();
const {
  angle,
  animationDuration,
  circumference,
  color,
  colorFill,
  dataIsAvailable,
  emptyColor,
  emptyColorFill,
  emptyDasharray,
  emptyFillPath,
  emptyPath,
  emptyThickness,
  fillPath,
  hasColorFill,
  hasEmptyColorFill,
  isLoading,
  line,
  path,
  thickness,
} = circle;
const { isInitialized, animationClass, strokeDashOffset, styles, toggleIsAnimationPlaying } = useProgressLine(circle);
</script>

<style scoped lang="scss">
g.ep-half-circle {
  transform-origin: 50% 50%;
}
</style>
