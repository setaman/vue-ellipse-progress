import { computed, nextTick, ref } from "vue";
import type { UseCircleReturn } from "./useCircle";
import { useInitialAnimation } from "./useInitialAnimation";

/** The state, classes and styles of the progress line of a full or half circle. */
export function useProgressLine(circle: UseCircleReturn) {
  const { isInitialized } = useInitialAnimation(circle);

  // Older Apple systems and Safari start the transition right after the initial animation, which draws the line
  // twice. So the transition is switched off while the animation runs.
  const isAnimationPlaying = ref(false);
  const toggleIsAnimationPlaying = (): void => {
    void nextTick(() => (isAnimationPlaying.value = !isAnimationPlaying.value));
  };
  let progressElement: Element | null = null;
  // the function ref of the progress element, Vue calls it again on every render
  const setProgressElement = (element: unknown): void => {
    if (element === progressElement) return;
    progressElement?.removeEventListener("animationstart", toggleIsAnimationPlaying);
    progressElement?.removeEventListener("animationend", toggleIsAnimationPlaying);
    progressElement = element as Element | null;
    progressElement?.addEventListener("animationstart", toggleIsAnimationPlaying);
    progressElement?.addEventListener("animationend", toggleIsAnimationPlaying);
  };

  const isDrawn = computed(() => circle.isProgressShown.value && isInitialized.value);
  const animationClass = computed(() => [
    isAnimationPlaying.value && "ep-animation-playing",
    `animation__${isDrawn.value ? circle.animation.value.type : "none"}`,
  ]);
  const strokeDashOffset = computed(() => (isDrawn.value ? circle.progressOffset.value : circle.circumference.value));
  const styles = computed(() => ({
    transition: `${circle.animationDuration.value}, opacity 0.3s`,
    strokeDashoffset: strokeDashOffset.value,
    transitionTimingFunction: "ease-in-out",
    transformOrigin: "50% 50%",
    opacity: circle.isProgressShown.value ? 1 : 0,
    ...circle.customProperties.value,
    "animation-duration": circle.animationDuration.value,
  }));

  return { isInitialized, isAnimationPlaying, animationClass, strokeDashOffset, styles, setProgressElement };
}
