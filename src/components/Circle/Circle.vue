<template>
  <g
    class="ep-circle"
    :style="{
      transitionTimingFunction: styles.transitionTimingFunction,
      transform: `rotate(${angle}deg)`,
    }"
  >
    <circle
      v-if="hasEmptyColorFill"
      class="ep-circle--empty__fill"
      :r="emptyFillRadius"
      :cx="position"
      :cy="position"
      :fill="emptyColorFill"
      :class="{ 'ep-circle--nodata': !dataIsAvailable }"
      :style="{
        transitionDuration: animationDuration,
        transitionTimingFunction: styles.transitionTimingFunction,
      }"
    >
    </circle>
    <circle
      class="ep-circle--empty"
      :r="emptyRadius"
      :cx="position"
      :cy="position"
      :stroke="emptyColor"
      :stroke-dasharray="emptyDasharray"
      fill="transparent"
      :class="{ 'ep-circle--nodata': !dataIsAvailable }"
      :style="{
        transitionDuration: animationDuration,
        transitionTimingFunction: styles.transitionTimingFunction,
      }"
      :stroke-width="emptyThickness"
    >
    </circle>
    <circle
      v-if="hasColorFill"
      class="ep-circle--progress__fill"
      :r="fillRadius"
      :cx="position"
      :cy="position"
      :fill="colorFill"
      :class="{ 'ep-circle--nodata': !dataIsAvailable }"
      :style="{ transition: styles.transition }"
    >
    </circle>
    <fade-in-transition>
      <g v-if="isLoading">
        <circle-loader :circle="circle" />
      </g>
    </fade-in-transition>
    <slot name="circle-progress" :attrs="$slots['circle-progress'] && slotAttrs">
      <circle
        @animationstart="toggleIsAnimationPlaying"
        @animationend="toggleIsAnimationPlaying"
        class="ep-circle--progress"
        :class="animationClass"
        :r="radius"
        :cx="position"
        :cy="position"
        fill="transparent"
        :stroke="color"
        :stroke-width="thickness"
        :stroke-linecap="line"
        :stroke-dasharray="circumference"
        :style="styles"
      >
      </circle>
    </slot>
  </g>
</template>

<script setup lang="ts">
import { computed } from "vue";
import type { VeProgressCircleAttrs } from "../../types";
import { calculateProgressOffset } from "./useCircle";
import type { UseCircleReturn } from "./useCircle";
import { useProgressLine } from "./useProgressLine";
import FadeInTransition from "../FadeInTransition.vue";
import CircleLoader from "./CircleLoader.vue";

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
  emptyFillRadius,
  emptyRadius,
  emptyThickness,
  fillRadius,
  hasColorFill,
  hasEmptyColorFill,
  isLoading,
  line,
  position,
  progress,
  radius,
  slotOptions,
  thickness,
} = circle;
const { isInitialized, animationClass, strokeDashOffset, styles, toggleIsAnimationPlaying } = useProgressLine(circle);

// The scope of the `circle-progress` slot (ADR 0016, point 2). It reads every prop of the circle, so the template
// reads it only when the application passed the slot: without need, any prop change would render this component.
const slotAttrs = computed((): VeProgressCircleAttrs => ({
  ...slotOptions.value,
  // progress circle
  position: position.value,
  radius: radius.value,
  circumference: circumference.value,
  strokeDashOffset: strokeDashOffset.value,
  class: "ep-circle--progress",
  animationClass: animationClass.value,
  // empty circle
  emptyDasharray: emptyDasharray.value,
  emptyColor: emptyColor.value,
  emptyRadius: emptyRadius.value,
  calculateProgressOffset: (pathLength: number) => calculateProgressOffset(progress.value, pathLength),
  // all circle styles
  styles: styles.value,
  // base styles applicable to all paths
  baseStyles: {
    transition: styles.value.transition,
    transitionTimingFunction: styles.value.transitionTimingFunction,
    opacity: styles.value.opacity,
    // always `undefined`, the key is part of the scope
    "animation-duration": undefined,
    transformOrigin: styles.value.transformOrigin,
  },
}));
</script>

<style scoped lang="scss">
.ep-circle {
  transform-origin: 50% 50%;
}
</style>
