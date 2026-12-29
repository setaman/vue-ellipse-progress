// @ts-check
// Type-checked by `pnpm typecheck`. The unit tests that use it are JavaScript, so the types here stay loose (ADR 0012).
import { mount } from "@vue/test-utils";
import interfaceProps from "@/components/interface";
import { parseOptions } from "@/components/optionsParser";

/** @type {Record<string, any>} */
const defaultProps = {
  progress: 50,
  index: 0,
  id: 0,
};
for (const prop in interfaceProps) {
  defaultProps[prop] = /** @type {Record<string, any>} */ (interfaceProps)[prop].default;
}
defaultProps.progress = 50;
defaultProps.index = 0;
defaultProps.id = 0;
defaultProps.globalThickness = defaultProps.thickness;
defaultProps.globalDot = defaultProps.dot;
defaultProps.globalGap = defaultProps.gap;
defaultProps.loader = {};
defaultProps.data = [];

const mockProps = {
  id: 0,
  index: 0,
  multiple: false,
  data: [],
  progress: 50,
  legend: null,
  size: 200,
  thickness: 10,
  globalThickness: 10,
  emptyThickness: 10,
  line: "round",
  lineMode: {
    mode: "normal",
    offset: 0,
  },
  linePosition: {
    position: "center",
    offset: 0,
  },
  emptyLinePosition: {
    position: "center",
    offset: 0,
  },
  color: "#3f79ff",
  emptyColor: "#e6e9f0",
  colorFill: "transparent",
  emptyColorFill: "transparent",
  fontSize: null,
  fontColor: null,
  animation: {
    type: "default",
    duration: 1000,
    delay: 400,
  },
  hideLegend: true,
  legendClass: "",
  angle: -90,
  loading: false,
  noData: false,
  dash: "",
  half: false,
  gap: 0,
  globalGap: 0,
  determinate: false,
  dot: {
    size: 0,
    color: "white",
  },
  globalDot: {
    size: 0,
    color: "white",
  },
  reverse: false,
  legendFormatter: null,
  loader: {
    color: "#3f79ff",
    line: "round",
    lineMode: {
      mode: "center",
      offset: 0,
    },
    thickness: 10,
  },
  previousCircles: [],
};
mockProps.loader = mockProps;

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

export { mockProps };

/** @param {number} [ms] */
export const wait = (ms = 400) => new Promise((resolve) => setTimeout(() => resolve(undefined), ms));

/**
 * @param {import("@vue/test-utils").VueWrapper<any>} wrapper
 * @param {Record<string, any>} [props]
 */
export const setCircleProps = async (wrapper, props = {}) => {
  return wrapper.setProps({ options: { ...wrapper.props("options"), ...props } });
};

/** @param {Record<string, any>} [props] */
export const parseRawOptions = (props) => {
  return parseOptions(/** @type {import("@/components/internal").RawCircleOptions} */ ({ ...defaultProps, ...props }));
};

/**
 * The props of `CircleContainer` for one circle: the defaults of the component with `props` on top. Pass them to
 * `factory` with `isCircleFactory: false`.
 *
 * @param {Record<string, any>} [props]
 */
export const containerProps = (props) => {
  const rootProps = Object.fromEntries(
    Object.entries(/** @type {Record<string, any>} */ (interfaceProps)).map(([name, prop]) => [
      name,
      name === "data" || name === "loader" ? prop.default() : prop.default,
    ]),
  );
  return { rootProps: { ...rootProps, progress: 50, ...props }, index: 0, previousCircles: [] };
};

/**
 * @param {{ container: import("vue").Component, props?: Record<string, any>, isCircleFactory?: boolean }} options
 */
export const factory = ({ container, props = {}, isCircleFactory = true }) => {
  const propsData = isCircleFactory ? { options: { ...mockProps, ...props } } : props;
  return mount(container, {
    props: propsData,
  });
};
