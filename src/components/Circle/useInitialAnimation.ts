import { onMounted, onUnmounted, ref } from "vue";
import type { UseCircleReturn } from "./useCircle";

/** The initial delay of a circle component: `isInitialized` turns true after the delay of the `animation` prop. */
export function useInitialAnimation(circle: UseCircleReturn) {
  const isInitialized = ref(false);
  let timer: ReturnType<typeof setTimeout> | undefined;

  onMounted(() => {
    const { delay } = circle.animation.value;
    // a circle that is loading at mount does not wait
    if (delay && !circle.loading.value) timer = setTimeout(() => (isInitialized.value = true), delay);
    else isInitialized.value = true;
  });
  onUnmounted(() => clearTimeout(timer));

  return { isInitialized };
}
