<template>
  <div class="ep-circle--progress__dot-container" :class="dotContainerClasses" :style="dotContainerStyle">
    <div>
      <span class="ep-circle--progress__dot" :class="{ 'ep-hidden': isHidden }" :style="dotStyle"> </span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import type { UseCircleReturn } from "./useCircle";
import { useInitialAnimation } from "./useInitialAnimation";

const props = defineProps<{ circle: UseCircleReturn }>();
const {
  animation,
  animationDuration,
  dotContainerAnimationStyle,
  dotContainerFullRotationDeg,
  dotContainerSize,
  dotEnd,
  dotStart,
  dotStyle,
  half,
  isProgressShown,
} = props.circle;
const { isInitialized } = useInitialAnimation(props.circle);

const isHidden = computed(() => !isInitialized.value || !isProgressShown.value);
const dotContainerClasses = computed(() => [
  `animation__${isProgressShown.value && isInitialized.value ? animation.value.type : "none"}`,
  !half.value || "ep-half-circle-progress__dot",
]);
const dotContainerStyle = computed(() => ({
  width: `${dotContainerSize.value}px`,
  height: `${dotContainerSize.value}px`,
  transform: `rotate(${isHidden.value ? dotStart.value : dotEnd.value}deg)`,
  transitionDuration: isProgressShown.value ? animationDuration.value : "0s",
  transitionTimingFunction: "ease-in-out",
  "animation-duration": animationDuration.value,
  "--ep-dot-start": `${dotStart.value}deg`,
  "--ep-dot-end": `${dotEnd.value}deg`,
  "--ep-dot-360": `${dotStart.value + dotContainerFullRotationDeg.value}deg`,
  ...dotContainerAnimationStyle.value,
}));
</script>

<style scoped lang="scss">
.ep-circle--progress__dot-container {
  position: absolute;
  transform-origin: center center;
  &.hidden {
    transition-duration: 0s;
  }
  & > div {
    position: relative;
  }
}
.ep-circle--progress__dot {
  transition-duration: 0.2s;
  box-sizing: border-box;
  position: absolute;
  margin: auto;
  right: 0;
  left: 0;

  &.ep-hidden {
    transform: scale(0);
  }
}
</style>
