import { computed, onMounted, onUnmounted, ref, watch } from "vue";
import type { VeProgressCounterTick } from "../types";
import { isString } from "../utils";
import type { ParsedAnimation } from "./internal";

/** The count of the legend: from the previous to the new `value`, one step per animation frame. */
export function useCounter(value: () => number | string, animation: () => ParsedAnimation, loading: () => boolean) {
  const start = ref(0);
  const startTime = ref(0);
  const elapsed = ref(0);
  const currentValue = ref(0);
  const previousCountStepValue = ref(0);
  let raf = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const end = computed(() => parseFloat(value().toString().replace(",", ".")));
  const difference = computed(() => Math.abs(end.value - start.value));
  const currentDifference = computed(() => Math.abs(end.value - currentValue.value));
  const duration = computed(() => animation().duration);
  const oneStepDifference = computed(() =>
    duration.value === 0 ? difference.value : difference.value / duration.value,
  );
  const delimiter = computed(() => (value().toString().includes(",") ? "," : "."));
  const decimalsCount = computed(() => {
    if (!isString(value()) && (value() as number) % 1 === 0) return 0;
    return (value().toString().replace(/\s/g, "").split(delimiter.value)[1] || "").length;
  });
  const formattedValue = computed(() => {
    if (isString(value()) && !(value() as string).includes("-")) {
      let [preFormat] = value().toString().replace(/\s/g, "").split(delimiter.value);
      preFormat = [...preFormat].fill("0").join("");
      const [pre, post] = currentValue.value
        .toFixed(decimalsCount.value)
        .replace(".", delimiter.value)
        .split(delimiter.value);
      return `${preFormat.slice(pre.length)}${pre}${post ? delimiter.value + post : ""}`;
    }
    return currentValue.value.toFixed(decimalsCount.value).replace(".", delimiter.value);
  });
  const countProgress = computed(
    () => (Math.abs(currentDifference.value - difference.value) * 100) / (difference.value || 1),
  );

  const requestFrame = () => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(count);
  };
  const reset = () => {
    startTime.value = 0;
    previousCountStepValue.value = 0;
    cancelAnimationFrame(raf);
  };
  const countDown = () => {
    const decreaseValue = Math.min(oneStepDifference.value * (elapsed.value || 1), difference.value);
    currentValue.value -= decreaseValue - previousCountStepValue.value;
    previousCountStepValue.value = decreaseValue;
  };
  const countUp = () => {
    const increaseValue = Math.min(oneStepDifference.value * (elapsed.value || 1), difference.value);
    currentValue.value += increaseValue - previousCountStepValue.value;
    previousCountStepValue.value = increaseValue;
  };
  const count = (timeStamp: number) => {
    if (!startTime.value) {
      startTime.value = timeStamp;
    }
    elapsed.value = timeStamp - startTime.value;
    if (end.value >= start.value) {
      countUp();
    } else {
      countDown();
    }
    if (elapsed.value < duration.value && difference.value > 0.1) {
      requestFrame();
    } else {
      // the count is over, or the difference is too small to animate
      currentValue.value = end.value;
      reset();
    }
  };

  watch(value, () => {
    // during the initial delay the count starts now, the delayed one would count on top of it
    clearTimeout(timer);
    start.value = currentValue.value;
    reset();
    requestFrame();
  });

  onMounted(() => {
    const { delay } = animation();
    // a counter that is loading at mount does not wait
    if (!loading() && duration.value) timer = setTimeout(requestFrame, delay);
    else requestFrame();
  });
  onUnmounted(() => {
    clearTimeout(timer);
    cancelAnimationFrame(raf);
  });

  const counterTick = computed((): VeProgressCounterTick => ({
    currentValue: parseFloat(formattedValue.value),
    countProgress: countProgress.value,
    currentFormattedValue: formattedValue.value,
    currentRawValue: currentValue.value,
    duration: duration.value,
    previousCountStepValue: previousCountStepValue.value,
    start: start.value,
    end: end.value,
    difference: difference.value,
    currentDifference: currentDifference.value,
    oneStepDifference: oneStepDifference.value,
    startTime: startTime.value,
    elapsed: elapsed.value,
  }));

  return { counterTick };
}
