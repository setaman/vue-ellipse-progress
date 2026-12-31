// @ts-check
// Type-checked by `pnpm typecheck`. The unit tests that use it are JavaScript, so the types here stay loose (ADR 0012).
import { mount } from "@vue/test-utils";
import VueEllipseProgress from "@/components/VueEllipseProgress.vue";
import CircleContainer from "@/components/Circle/CircleContainer.vue";

// the defaults of the props, as the component declares them
/** @type {Record<string, any>} */
const declaredProps = VueEllipseProgress.props;
export const propDefaults = Object.fromEntries(
  Object.entries(declaredProps)
    .filter(([, prop]) => "default" in prop)
    .map(([name, prop]) => [name, typeof prop.default === "function" ? prop.default() : prop.default]),
);

export const defaultCounterTick = {
  currentValue: 0,
  countProgress: 0,
  currentFormattedValue: "0",
  currentRawValue: 0,
  duration: 0,
  previousCountStepValue: 0,
  start: 0,
  end: 0,
  difference: 0,
  currentDifference: 0,
  oneStepDifference: 0,
  startTime: 0,
  elapsed: 0,
};

/** @param {number} [ms] */
export const wait = (ms = 400) => new Promise((resolve) => setTimeout(() => resolve(undefined), ms));

/**
 * Mounts one circle: `CircleContainer` with the given props of the component on top of their defaults. A circle
 * component in it is reached with `findComponent`.
 *
 * @param {Record<string, any>} [props]
 */
export const mountCircle = (props) => {
  /** @type {any} */
  const rootProps = { ...propDefaults, progress: 50, ...props };
  return mount(CircleContainer, { props: { rootProps, index: 0, previousCircles: [] } });
};

/**
 * Changes props of a circle that `mountCircle` mounted.
 *
 * @param {import("@vue/test-utils").VueWrapper<any>} wrapper
 * @param {Record<string, any>} [props]
 */
export const setCircleProps = async (wrapper, props = {}) => {
  return wrapper.setProps({ rootProps: { ...wrapper.props("rootProps"), ...props } });
};
