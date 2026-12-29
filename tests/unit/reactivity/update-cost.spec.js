// What one change costs (ADR 0015 point 2): calls of the parsers and radius functions, renders (`updated` of
// components that were already mounted) and mounts, counted between two settled states.
//
// Module mocks do not see calls between functions of the same module: the `calcThickness` of `dotParser` and the
// two calls inside `loaderParser` are not counted, and the radius helpers are hidden in `radius`.
//
// All cases use `animation="default 0 0"`, so the legend counter reaches its value in one frame.
import { describe, it, expect, vi, beforeEach, afterEach } from "vite-plus/test";
import { mount } from "@vue/test-utils";
import { h, ref, reactive, nextTick, defineComponent } from "vue";
import VueEllipseProgress from "@/components/VueEllipseProgress.vue";
// Imported only so that this file fails to load when one of the mocked modules is moved: a mock of a path that
// nothing imports any more would count nothing, and "no call" is the result the redesign aims for.
import "@/components/optionsParser";
import "@/components/Circle/radiusCalculation";
import CircleSlotParent from "../../fixtures/CircleSlotParent.vue";
import DefaultSlotParent from "../../fixtures/DefaultSlotParent.vue";

// A change of the redesign shows as a diff of this table. The circle components still take the v2 options object
// from `CircleContainer`, so the container and they render, and they compute their radius, on any change of their
// circle. `Parent` and the `*SlotParent` fixtures are the components of the test that pass the change on, and
// `BaseTransition` is Vue's <transition> around the loader. `dom` says whether the change is visible in the DOM.
const expected = {
  mount: {
    calls: {
      radius: 1,
      emptyRadius: 1,
      animationParser: 2,
      dotParser: 2,
      calcThickness: 3,
      dashParser: 1,
      lineModeParser: 1,
      linePositionParser: 2,
      loaderParser: 1,
    },
    // after the first render: the circle for its initial state, the root for the measured legend height, and the
    // counter for the count
    renders: { CircleProgress: 1, Counter: 2, VueEllipseProgress: 1 },
    mounts: {
      CircleProgress: 1,
      CircleContainer: 1,
      Counter: 1,
      VueEllipseProgress: 1,
      FadeInTransition: 1,
      BaseTransition: 1,
    },
    dom: true,
  },
  "mount (half)": {
    calls: {
      radius: 1,
      emptyRadius: 1,
      animationParser: 2,
      dotParser: 2,
      calcThickness: 3,
      dashParser: 1,
      lineModeParser: 1,
      linePositionParser: 2,
      loaderParser: 1,
    },
    // after the first render: the circle for its initial state, the root for the measured legend height, and the
    // counter for the count
    renders: { HalfCircleProgress: 1, Counter: 2, VueEllipseProgress: 1 },
    mounts: {
      HalfCircleProgress: 1,
      CircleContainer: 1,
      Counter: 1,
      VueEllipseProgress: 1,
      FadeInTransition: 1,
      BaseTransition: 1,
    },
    dom: true,
  },
  "mount of three circles": {
    calls: {
      radius: 3,
      emptyRadius: 3,
      calcThickness: 12,
      dotParser: 9,
      dashParser: 3,
      lineModeParser: 3,
      linePositionParser: 6,
      animationParser: 3,
      loaderParser: 3,
    },
    renders: { CircleProgress: 3 },
    mounts: { CircleProgress: 3, CircleContainer: 3, VueEllipseProgress: 1, FadeInTransition: 3, BaseTransition: 3 },
    dom: true,
  },
  "mount of three circles (half)": {
    calls: {
      radius: 3,
      emptyRadius: 3,
      calcThickness: 12,
      dotParser: 9,
      dashParser: 3,
      lineModeParser: 3,
      linePositionParser: 6,
      animationParser: 3,
      loaderParser: 3,
    },
    renders: { HalfCircleProgress: 3 },
    mounts: {
      HalfCircleProgress: 3,
      CircleContainer: 3,
      VueEllipseProgress: 1,
      FadeInTransition: 3,
      BaseTransition: 3,
    },
    dom: true,
  },
  progress: {
    calls: { radius: 1, emptyRadius: 1 },
    renders: { CircleProgress: 1, CircleContainer: 1, Counter: 2, VueEllipseProgress: 1 },
    mounts: {},
    dom: true,
  },
  "progress (half)": {
    calls: { radius: 1, emptyRadius: 1 },
    renders: { HalfCircleProgress: 1, CircleContainer: 1, Counter: 2, VueEllipseProgress: 1 },
    mounts: {},
    dom: true,
  },
  "progress with dot, gradient, determinate and legend": {
    calls: { radius: 3, emptyRadius: 1 },
    renders: {
      CircleProgress: 1,
      CircleDot: 1,
      CircleContainer: 1,
      Counter: 1,
      VueEllipseProgress: 1,
      CircleLoader: 1,
      BaseTransition: 1,
    },
    mounts: {},
    dom: true,
  },
  "progress with dot, gradient, determinate and legend (half)": {
    calls: { radius: 3, emptyRadius: 1 },
    renders: {
      HalfCircleProgress: 1,
      CircleDot: 1,
      CircleContainer: 1,
      Counter: 1,
      VueEllipseProgress: 1,
      HalfCircleLoader: 1,
      BaseTransition: 1,
    },
    mounts: {},
    dom: true,
  },
  color: {
    calls: { radius: 1, emptyRadius: 1, loaderParser: 1 },
    renders: { CircleProgress: 1, CircleContainer: 1, Counter: 1, VueEllipseProgress: 1 },
    mounts: {},
    dom: true,
  },
  "color (half)": {
    calls: { radius: 1, emptyRadius: 1, loaderParser: 1 },
    renders: { HalfCircleProgress: 1, CircleContainer: 1, Counter: 1, VueEllipseProgress: 1 },
    mounts: {},
    dom: true,
  },
  size: {
    calls: { radius: 1, emptyRadius: 1, dotParser: 2, calcThickness: 3, loaderParser: 1 },
    renders: { CircleProgress: 1, CircleContainer: 1, Counter: 1, VueEllipseProgress: 1 },
    mounts: {},
    dom: true,
  },
  "size (half)": {
    calls: { radius: 1, emptyRadius: 1, dotParser: 2, calcThickness: 3, loaderParser: 1 },
    renders: { HalfCircleProgress: 1, CircleContainer: 1, Counter: 1, VueEllipseProgress: 1 },
    mounts: {},
    dom: true,
  },
  "loading switched on": {
    calls: { radius: 2, emptyRadius: 1 },
    renders: { CircleProgress: 1, CircleContainer: 1, Counter: 2, VueEllipseProgress: 1, BaseTransition: 1 },
    mounts: { CircleLoader: 1 },
    dom: true,
  },
  "loading switched on (half)": {
    calls: { radius: 2, emptyRadius: 1 },
    renders: { HalfCircleProgress: 1, CircleContainer: 1, Counter: 2, VueEllipseProgress: 1, BaseTransition: 1 },
    mounts: { HalfCircleLoader: 1 },
    dom: true,
  },
  "progress of one data entry, in place": {
    calls: { radius: 1, emptyRadius: 1 },
    renders: { CircleProgress: 1, CircleContainer: 1 },
    mounts: {},
    dom: true,
  },
  "progress of one data entry, in place (half)": {
    calls: { radius: 1, emptyRadius: 1 },
    renders: { HalfCircleProgress: 1, CircleContainer: 1 },
    mounts: {},
    dom: true,
  },
  "thickness of one data entry, in place": {
    calls: { radius: 2, emptyRadius: 2, calcThickness: 5, dotParser: 3, loaderParser: 1 },
    renders: { CircleProgress: 2, CircleContainer: 3, VueEllipseProgress: 1 },
    mounts: {},
    dom: true,
  },
  "thickness of one data entry, in place (half)": {
    calls: { radius: 2, emptyRadius: 2, calcThickness: 5, dotParser: 3, loaderParser: 1 },
    renders: { HalfCircleProgress: 2, CircleContainer: 3, VueEllipseProgress: 1 },
    mounts: {},
    dom: true,
  },
  "data replaced by an equal array": {
    calls: { radius: 3, emptyRadius: 3, calcThickness: 3, dotParser: 3 },
    renders: { CircleProgress: 3, CircleContainer: 3, VueEllipseProgress: 1 },
    mounts: {},
    dom: false,
  },
  "data replaced by an equal array (half)": {
    calls: { radius: 3, emptyRadius: 3, calcThickness: 3, dotParser: 3 },
    renders: { HalfCircleProgress: 3, CircleContainer: 3, VueEllipseProgress: 1 },
    mounts: {},
    dom: false,
  },
  "data replaced, one entry changed": {
    calls: { radius: 3, emptyRadius: 3, calcThickness: 3, dotParser: 3 },
    renders: { CircleProgress: 3, CircleContainer: 3, VueEllipseProgress: 1 },
    mounts: {},
    dom: true,
  },
  "data replaced, one entry changed (half)": {
    calls: { radius: 3, emptyRadius: 3, calcThickness: 3, dotParser: 3 },
    renders: { HalfCircleProgress: 3, CircleContainer: 3, VueEllipseProgress: 1 },
    mounts: {},
    dom: true,
  },
  "parent renders, same values": {
    calls: { radius: 1, emptyRadius: 1, loaderParser: 1 },
    renders: { Gradient: 2, CircleProgress: 1, CircleContainer: 1, Counter: 1, VueEllipseProgress: 1, Parent: 1 },
    mounts: {},
    dom: false,
  },
  "parent renders, same values (half)": {
    calls: { radius: 1, emptyRadius: 1, loaderParser: 1 },
    renders: { Gradient: 2, HalfCircleProgress: 1, CircleContainer: 1, Counter: 1, VueEllipseProgress: 1, Parent: 1 },
    mounts: {},
    dom: false,
  },
  "progress with a default slot": {
    calls: { radius: 1, emptyRadius: 1 },
    renders: { CircleProgress: 1, CircleContainer: 1, Counter: 2, VueEllipseProgress: 1, DefaultSlotParent: 1 },
    mounts: {},
    dom: true,
  },
  "progress with a default slot (half)": {
    calls: { radius: 1, emptyRadius: 1 },
    renders: { HalfCircleProgress: 1, CircleContainer: 1, Counter: 2, VueEllipseProgress: 1, DefaultSlotParent: 1 },
    mounts: {},
    dom: true,
  },
  "progress with a circle-progress slot": {
    calls: { radius: 1, emptyRadius: 1 },
    renders: { CircleProgress: 1, CircleContainer: 1, Counter: 2, VueEllipseProgress: 1, CircleSlotParent: 1 },
    mounts: {},
    dom: true,
  },
};

const calls = vi.hoisted(() => ({}));
const countCalls = vi.hoisted(() => async (importOriginal) => {
  const module = await importOriginal();
  return Object.fromEntries(
    Object.entries(module).map(([name, value]) => [
      name,
      typeof value !== "function"
        ? value
        : (...args) => {
            calls[name] = (calls[name] || 0) + 1;
            return value(...args);
          },
    ]),
  );
});
vi.mock("@/components/optionsParser", countCalls);
vi.mock("@/components/Circle/radiusCalculation", countCalls);

let renders = {};
let mounts = {};
const count = (target, instance) => {
  const name = instance.$.type.name || instance.$.type.__name;
  // the wrapper component of @vue/test-utils is part of the harness
  if (name !== "VTU_ROOT") target[name] = (target[name] || 0) + 1;
};
const global = {
  // the real <transition>, a stub would render on its own schedule
  stubs: { transition: false },
  mixins: [
    {
      mounted() {
        count(mounts, this);
      },
      updated() {
        count(renders, this);
      },
    },
  ],
};

let wrapper;
const mountCounted = (component, props) => {
  wrapper = mount(component, { props, attachTo: document.body, global });
  return wrapper;
};

beforeEach(() => {
  vi.useFakeTimers({
    toFake: ["setTimeout", "clearTimeout", "requestAnimationFrame", "cancelAnimationFrame", "performance", "Date"],
    now: 0,
  });
});

afterEach(() => {
  wrapper?.unmount();
  wrapper = undefined;
  vi.clearAllTimers();
  vi.useRealTimers();
});

// every frame and timer has run afterwards (including the one-off 3s timer of Vue's devtools hook)
const settle = async () => {
  await vi.advanceTimersByTimeAsync(5000);
  await nextTick();
  expect(vi.getTimerCount()).toBe(0);
};

const measure = async (change) => {
  await settle();
  const before = document.body.innerHTML;
  for (const name of Object.keys(calls)) delete calls[name];
  renders = {};
  mounts = {};
  await change();
  await settle();
  return { calls: { ...calls }, renders, mounts, dom: document.body.innerHTML !== before };
};

// from nothing to the settled first state
const measureMount = async (mountIt) => {
  for (const name of Object.keys(calls)) delete calls[name];
  renders = {};
  mounts = {};
  mountIt();
  await settle();
  return { calls: { ...calls }, renders, mounts, dom: document.body.innerHTML !== "" };
};

const animation = "default 0 0";
const gradient = () => ({
  colors: [
    { color: "red", offset: 10 },
    { color: "blue", offset: 100 },
  ],
});
const entries = () => [
  { progress: 10, thickness: 8 },
  { progress: 20, thickness: 8 },
  { progress: 30, thickness: 8 },
];

// mounts the root with `props`, changes `next` and measures
const propsChange = (props, next) => (half) => {
  mountCounted(VueEllipseProgress, { animation, half, ...props });
  return measure(() => wrapper.setProps(next));
};

const scenarios = {
  mount: (half) => measureMount(() => mountCounted(VueEllipseProgress, { animation, half, progress: 30 })),
  "mount of three circles": (half) =>
    measureMount(() => mountCounted(VueEllipseProgress, { animation, half, data: entries() })),
  progress: propsChange({ progress: 30 }, { progress: 60 }),
  "progress with dot, gradient, determinate and legend": (half) =>
    propsChange(
      { progress: 30, dot: "10 red", color: gradient(), determinate: true, legend: "50" },
      { progress: 60 },
    )(half),
  color: propsChange({ progress: 30, color: "red" }, { color: "blue" }),
  size: propsChange({ progress: 30 }, { size: 300 }),
  "loading switched on": propsChange({ progress: 30 }, { loading: true }),
  "progress of one data entry, in place": (half) => {
    const data = reactive(entries());
    mountCounted(VueEllipseProgress, { animation, half, data });
    return measure(() => {
      data[1].progress = 55;
    });
  },
  "thickness of one data entry, in place": (half) => {
    const data = reactive(entries());
    mountCounted(VueEllipseProgress, { animation, half, data });
    return measure(() => {
      data[1].thickness = 16;
    });
  },
  "data replaced by an equal array": (half) => propsChange({ data: entries() }, { data: entries() })(half),
  "data replaced, one entry changed": (half) => {
    const next = entries();
    next[1].progress = 55;
    return propsChange({ data: entries() }, { data: next })(half);
  },
  "parent renders, same values": (half) => {
    const tick = ref(0);
    const Parent = defineComponent({
      name: "Parent",
      setup: () => () => {
        // the only reason for the parent to render again
        void tick.value;
        return h(VueEllipseProgress, { progress: 30, animation, half, loader: { opacity: 0.4 }, color: gradient() });
      },
    });
    mountCounted(Parent);
    return measure(() => {
      tick.value++;
    });
  },
  "progress with a default slot": (half) => {
    mountCounted(DefaultSlotParent, { progress: 30, half });
    return measure(() => wrapper.setProps({ progress: 60 }));
  },
  "progress with a circle-progress slot": () => {
    mountCounted(CircleSlotParent, { progress: 30 });
    return measure(() => wrapper.setProps({ progress: 60 }));
  },
};

const cases = Object.keys(scenarios).flatMap((scenario) =>
  // the half circle has no `circle-progress` slot
  scenario === "progress with a circle-progress slot"
    ? [[scenario, scenario, false]]
    : [
        [scenario, scenario, false],
        [`${scenario} (half)`, scenario, true],
      ],
);

describe("update cost", () => {
  it.each(cases)("%s", async (name, scenario, half) => {
    const result = await scenarios[scenario](half);
    expect(result).toEqual(expected[name]);
    if (scenario.startsWith("mount")) {
      // Not from the table above, which is edited with the redesign: a mount has to parse and to compute radii,
      // so empty counts here mean that the mocks no longer see the code.
      expect(Object.keys(result.calls).some((name) => /pars/i.test(name))).toBe(true);
      expect(Object.keys(result.calls).some((name) => /radius/i.test(name))).toBe(true);
    }
  });
});
