// Golden master of the rendered DOM (ADR 0015 point 3). Each case is recorded at the first paint after mount,
// when the initial animation has ended and when a change (of `progress`, unless the case names another) has
// settled, with the legend text in the middle of both counts. The redesign of the internals has to reproduce
// these snapshots.
// Cases named `fault-*` pin v2 faults that ADR 0016 point 3 fixes: the fix changes their snapshots on purpose.
import { describe, it, expect, vi, beforeEach, afterEach } from "vite-plus/test";
import { mount, flushPromises } from "@vue/test-utils";
import { h, nextTick } from "vue";
import VueEllipseProgress from "@/components/VueEllipseProgress.vue";
import { createUidNormaliser, serializeDom, serializeScope } from "./serialize";

const linear = {
  colors: [
    { color: "red", offset: 10, opacity: 0.8 },
    { color: "blue", offset: 100 },
  ],
};
const radial = { radial: true, ...linear };

const allColors = (color) => ({ color, emptyColor: color, colorFill: color, emptyColorFill: color });
const fills = { colorFill: "#eee", emptyColorFill: "#ccc", thickness: 8, emptyThickness: 12 };
const lineModeProps = (lineMode, extra) => ({ lineMode, thickness: 8, emptyThickness: 12, ...extra });
const entries = () => [
  { progress: 10 },
  { progress: 20, thickness: 12, dot: "14 green" },
  { progress: 30, gap: 8, color: "red", emptyThickness: 2 },
];

const tickText = ({ counterTick }) =>
  h(
    "b",
    { class: "custom-tick" },
    // every key of the scope, it is public (`VeProgressCounterTick`)
    Object.keys(counterTick)
      .sort()
      .map((key) => `${key}=${counterTick[key]}`)
      .join(" "),
  );
const customCircle = ({ attrs }) => [
  h("circle", {
    class: [attrs.class, "custom", attrs.animationClass],
    r: attrs.radius,
    cx: attrs.position,
    cy: attrs.position,
    stroke: attrs.emptyColor,
    "stroke-dasharray": attrs.circumference,
    style: attrs.styles,
  }),
];
const legendSlot = () => h("em", "legend slot");
const captionSlot = () => h("p", "caption slot");
const slots = { default: tickText, legend: legendSlot, "legend-caption": captionSlot, "circle-progress": customCircle };

// `props` are merged over `{ progress: 40 }`. `update` replaces the default change `{ progress: 70 }`.
const cases = {
  defaults: {},

  "line-mode-center": { props: lineModeProps("center") },
  "line-mode-in": { props: lineModeProps("in") },
  "line-mode-in-offset": { props: lineModeProps("in 10") },
  "line-mode-out": { props: lineModeProps("out") },
  "line-mode-out-offset": { props: lineModeProps("out 10") },
  "line-mode-out-over": { props: lineModeProps("out-over") },
  "line-mode-out-over-thick-progress": { props: lineModeProps("out-over", { thickness: 14, emptyThickness: 6 }) },
  "line-mode-in-big-dot": { props: lineModeProps("in", { dot: 40 }) },
  "line-mode-in-over": { props: lineModeProps("in-over") },
  "line-mode-in-over-dot": { props: lineModeProps("in-over", { dot: 16 }) },
  "line-mode-top": { props: lineModeProps("top") },
  "line-mode-top-offset-ignored": { props: lineModeProps("top 10") },
  "line-mode-bottom": { props: lineModeProps("bottom") },
  "line-mode-bottom-thin-empty": { props: lineModeProps("bottom", { thickness: 16, emptyThickness: 4 }) },

  "line-position-center": { props: { ...fills, linePosition: "center", emptyLinePosition: "center" } },
  "line-position-in-offset": { props: { ...fills, linePosition: "in 4", emptyLinePosition: "in" } },
  "line-position-out-offset": { props: { ...fills, linePosition: "out", emptyLinePosition: "out 6" } },

  "thickness-px-thick-progress": { props: { thickness: 16, emptyThickness: 4 } },
  "thickness-px-thick-empty": { props: { thickness: 4, emptyThickness: 20 } },
  "thickness-percent-thick-progress": { props: { thickness: "10%", emptyThickness: "2%" } },
  "thickness-percent-thick-empty": { props: { thickness: "2%", emptyThickness: "10%" } },

  "dot-number": { props: { dot: 14 } },
  "dot-string": { props: { dot: "10 red" } },
  "dot-percent": { props: { dot: "8% green" } },
  "dot-object": { props: { dot: { size: "8%", border: "1px solid red", color: "lime" } } },

  "gradient-linear-all": { props: allColors(linear) },
  "gradient-radial-all": { props: allColors(radial) },
  "gradient-color-only-determinate": { props: { color: linear, determinate: true } },
  "gradient-data-two-circles": {
    props: {
      data: [
        { progress: 10, color: linear },
        { progress: 20, color: radial },
      ],
    },
  },

  "dash-plain": { props: { dash: "10 5" } },
  "dash-strict": { props: { dash: "strict 60 0.4" } },

  "half-defaults": { props: { half: true } },
  "half-dot": { props: { half: true, dot: "10 red" } },
  "half-gradient-all": { props: { half: true, ...allColors(linear) } },
  "half-line-mode-in-offset": { props: { half: true, ...lineModeProps("in 10") } },
  "half-line-position": { props: { half: true, ...fills, linePosition: "out 3", emptyLinePosition: "in" } },
  "half-loading": { props: { half: true, loading: true, dot: 8 } },
  "half-determinate": { props: { half: true, determinate: true, loader: { color: "green", thickness: 4 } } },
  "half-loader-duration": { props: { half: true, determinate: true, loader: { duration: 500 } } },
  "half-data-gap": { props: { half: true, data: entries(), gap: 5 } },
  "half-negative-dash-reverse": { props: { half: true, progress: -40, dash: "strict 30 0.2", reverse: true, dot: 8 } },

  "data-gap": { props: { data: entries(), gap: 5 } },
  "data-percent-thickness": {
    props: {
      size: 300,
      thickness: "5%",
      data: [{ progress: 80, thickness: "8%", dot: "6%" }, { progress: 55 }, { progress: 25, size: 240 }],
    },
  },
  "data-loading-nodata-determinate": {
    props: {
      data: [
        { progress: 10, loading: true },
        { progress: 5, noData: true },
        { progress: 60, determinate: true },
      ],
    },
  },
  // an entry overrides the root for every prop it has, also with `undefined`
  "data-entry-overrides": {
    props: {
      size: 300,
      data: [
        { progress: 10 },
        {
          progress: 20,
          animation: "rs 700 200",
          line: "butt",
          angle: 20,
          reverse: true,
          dash: "strict 30 0.5",
          determinate: true,
          loader: { opacity: 0.2 },
          size: 240,
        },
        { progress: 30, half: true },
      ],
    },
  },
  "data-entry-undefined": { props: { line: "butt", data: [{ progress: 10, line: undefined }, { progress: 20 }] } },
  // a single entry is ignored, the root's `progress` is drawn
  "data-single-entry": { props: { data: [{ progress: 90 }] } },

  loading: { props: { loading: true, dot: 8 } },
  determinate: { props: { determinate: true } },
  "determinate-loader-options": {
    props: {
      determinate: true,
      loader: { color: linear, thickness: 4, lineMode: "in 2", opacity: 0.4, duration: 500, line: "butt" },
    },
  },
  "loading-no-data": { props: { loading: true, noData: true, determinate: true } },
  "no-data": { props: { noData: true, dot: 8 } },
  reverse: { props: { reverse: true, dot: 8 } },
  "angle-number": { props: { angle: 45, dot: 8 } },
  "line-butt": { props: { line: "butt" } },
  "line-square": { props: { line: "square" } },
  "size-large": { props: { size: 320, dot: "5%" } },
  "font-size-and-color": { props: { fontSize: "2rem", fontColor: "rebeccapurple" } },
  "progress-zero": { props: { progress: 0, dot: 8 } },
  "progress-negative": { props: { progress: -40, dot: 8 }, update: { progress: -70 } },
  "progress-missing": { props: { progress: undefined } },
  "progress-missing-determinate": { props: { progress: undefined, determinate: true } },
  // `null` where v2 renders with it (ADR 0010 lists the props that throw)
  "null-progress": { props: { progress: null, dot: 8 } },
  "null-size": { props: { size: null } },
  "null-others": {
    props: {
      legend: null,
      line: null,
      fontSize: null,
      fontColor: null,
      hideLegend: null,
      legendClass: null,
      angle: null,
      noData: null,
      half: null,
      gap: null,
      determinate: null,
      reverse: null,
      legendFormatter: null,
      dot: 8,
    },
  },

  "animation-rs": { props: { animation: "rs 700 200", dot: 8 } },
  "animation-loop": { props: { animation: "loop 1000 400", dot: 8 } },
  "animation-bounce": { props: { animation: "bounce 1000 400", dot: 8 } },
  "animation-reverse": { props: { animation: "reverse 1000 400", dot: 8 } },
  "animation-bounce-negative": {
    props: { animation: "bounce 1000 400", progress: -70, dot: 10 },
    update: { progress: -30 },
  },
  "animation-none": { props: { animation: "default 0 0" } },

  "legend-string": { props: { legend: "12,50" }, update: { progress: 70, legend: "80,25" } },
  "legend-number": { props: { legend: 80 } },
  "legend-decimals": { props: { legend: 12.345 }, update: { legend: 80.5 } },
  "legend-hidden": { props: { hideLegend: true } },
  "legend-class": { props: { legendClass: "my-legend" } },
  "legend-formatter-text": { props: { legendFormatter: ({ currentValue }) => `${currentValue} pct` } },
  "legend-formatter-html": { props: { legendFormatter: ({ currentValue }) => `<b>${currentValue}</b> pct` } },
  // happy-dom has no layout, so the measured legend height is stubbed
  "legend-height": { clientHeight: 30 },

  "slot-default": { slots: { default: tickText } },
  "slot-legend-and-caption": { slots: { legend: legendSlot, "legend-caption": captionSlot } },
  "slot-circle-progress": { props: { color: linear }, slots: { "circle-progress": customCircle } },
  "slot-circle-progress-data": { props: { data: entries(), gap: 5 }, slots: { "circle-progress": customCircle } },
  "slot-all": { slots },
  "slot-all-data": { props: { data: entries(), gap: 5 }, slots },
  "slot-default-behind-formatter": { props: { legendFormatter: () => "formatter wins" }, slots },

  // Changes other than `progress`: the third moment shows what a change of structure leaves in the DOM
  "update-progress-to-null": { props: { dot: 8 }, update: { progress: null } },
  "update-hide-legend-on": { clientHeight: 30, update: { hideLegend: true } },
  "update-hide-legend-off": { props: { hideLegend: true }, clientHeight: 30, update: { hideLegend: false } },
  "update-size": { props: { dot: 10, colorFill: "red" }, update: { size: 320 } },
  "update-thickness-and-line-mode": { props: { dot: 10 }, update: { thickness: 16, lineMode: "out 5" } },
  "update-color-to-gradient": { props: { color: "red" }, update: { color: linear } },
  "update-gradient-to-color": { props: { color: linear }, update: { color: "red" } },
  "update-dot-on": { update: { dot: "10 red" } },
  "update-loading-on": { update: { loading: true } },
  "update-loading-off": { props: { loading: true }, update: { loading: false } },
  "update-determinate-on": { update: { determinate: true } },
  "update-no-data-on": { props: { dot: 8 }, update: { noData: true } },
  "update-half-on": { props: { dot: 8 }, update: { half: true } },
  "update-half-off": { props: { half: true, dot: 8 }, update: { half: false } },
  "update-single-to-data": { update: { data: entries(), gap: 5 } },
  "update-data-to-single": { props: { data: entries(), gap: 5 }, update: { data: [] } },
  "update-data-fewer": { props: { data: entries(), gap: 5 }, update: { data: entries().slice(0, 2) } },
  "update-data-more": { props: { data: entries().slice(0, 2), gap: 5 }, update: { data: entries() } },
  "update-data-entry-geometry": {
    props: { data: entries(), gap: 5 },
    update: { data: entries().map((entry, i) => (i === 0 ? { ...entry, thickness: 20, dot: 12 } : entry)) },
  },

  // v2 uses a string angle as text: the dot lands at a meaningless rotation
  "fault-angle-string": { props: { angle: "45", dot: 8 } },
  // and with a unit the transform is invalid
  "fault-angle-unit": { props: { angle: "45deg", dot: 8 } },
  // `0` is treated as "no legend", the progress is shown
  "fault-legend-zero": { props: { legend: 0 } },
  // `0` becomes 0.55
  "fault-loader-opacity-zero": { props: { determinate: true, loader: { opacity: 0 } } },
  // renders `stroke-dasharray="[object Object]"`
  "fault-dash-strict-zero": { props: { dash: "strict 0 0.4" } },
  "fault-dash-strict-spacing-zero": { props: { dash: "strict 10 0" } },
  // the colour validator rejects `offset: 0` (the `area-hidden` fault shows in every gradient case)
  "fault-gradient-offset-zero": {
    props: {
      color: {
        colors: [
          { color: "red", offset: 0 },
          { color: "blue", offset: 100 },
        ],
      },
    },
    warnings: ['Invalid prop: custom validator check failed for prop "color"'],
  },
};

// Cases that also record the scope of the `circle-progress` slot
const scopeProps = {
  dot: "10 red",
  dash: "strict 60 0.4",
  color: linear,
  emptyColor: radial,
  determinate: true,
  loader: { opacity: 0.4 },
};
const scopeCases = {
  "scope-full-circle": scopeProps,
  "scope-data": { ...scopeProps, data: entries(), gap: 5 },
  // the half circle has no `circle-progress` slot, so there is no scope to record
  "scope-half-circle": { ...scopeProps, half: true },
};

const changed = (props, update) => {
  if (update) return update;
  if (!props.data) return { progress: 70 };
  // progress of the first entry only, the root's `progress` is not used with several entries
  return { progress: 70, data: props.data.map((entry, i) => (i === 0 ? { ...entry, progress: 70 } : entry)) };
};

let wrapper;
let warnings;

beforeEach(() => {
  vi.useFakeTimers({
    now: 0,
    toFake: ["setTimeout", "clearTimeout", "requestAnimationFrame", "cancelAnimationFrame", "performance", "Date"],
  });
  warnings = [];
  vi.spyOn(console, "warn").mockImplementation((message) => warnings.push(String(message)));
});

afterEach(() => {
  wrapper?.unmount();
  wrapper = undefined;
  vi.clearAllTimers();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const mountRoot = (props, givenSlots) =>
  mount(VueEllipseProgress, {
    props,
    slots: givenSlots,
    attachTo: document.body,
    // the real <transition>, so the snapshots show what a user's DOM holds
    global: { stubs: { transition: false } },
  });

// longer than any delay plus duration of the cases (and than the one-off 3s timer of Vue's devtools hook)
const settle = async () => {
  await vi.advanceTimersByTimeAsync(5000);
  await nextTick();
};

// the count itself: only its text is recorded while it runs
const legendText = () => document.querySelector(".ep-legend--value__counter")?.textContent ?? null;

/** Runs the three moments and hands each to `snapshot`. */
const record = async (props, givenSlots, update, snapshot) => {
  wrapper = mountRoot(props, givenSlots);
  // every microtask has run and no timer: what the first paint shows. How many ticks the code takes to get
  // there is not recorded.
  await flushPromises();
  snapshot("1 mounted");
  await vi.advanceTimersByTimeAsync(900);
  expect(legendText()).toMatchSnapshot("1 legend at 900 ms");
  await settle();
  snapshot("2 settled");
  await wrapper.setProps(changed(props, update));
  await vi.advanceTimersByTimeAsync(500);
  expect(legendText()).toMatchSnapshot("2 legend 500 ms after the change");
  await settle();
  snapshot("3 updated");
  // nothing is left to run: what was recorded is final
  expect(vi.getTimerCount()).toBe(0);
};

describe("DOM parity", () => {
  for (const [name, testCase] of Object.entries(cases)) {
    it(name, async () => {
      if (testCase.clientHeight) {
        vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(testCase.clientHeight);
      }
      const uids = createUidNormaliser();
      await record({ progress: 40, ...testCase.props }, testCase.slots, testCase.update, (moment) =>
        expect(serializeDom(wrapper.element.parentElement, uids)).toMatchSnapshot(moment),
      );
      const messages = [...new Set(warnings.map((warning) => warning.replace(/^\[Vue warn\]: |\.\s*$/g, "")))];
      expect(messages).toEqual(testCase.warnings ?? []);
    });
  }

  // The uid placeholders hide what the uid is, so this pins what it is for: ids that are unique on the page
  it("two components on one page", async () => {
    const uids = createUidNormaliser();
    const props = { progress: 40, ...allColors(linear), determinate: true, loader: { color: radial } };
    const Page = { render: () => h("div", [h(VueEllipseProgress, props), h(VueEllipseProgress, props)]) };
    wrapper = mount(Page, { attachTo: document.body, global: { stubs: { transition: false } } });
    await settle();
    const ids = [...document.querySelectorAll("[id]")].map((element) => element.id);
    expect(ids).toHaveLength(10);
    expect(new Set(ids).size).toBe(ids.length);
    expect(serializeDom(wrapper.element.parentElement, uids)).toMatchSnapshot("settled");
    expect(warnings).toEqual([]);
  });

  for (const [name, props] of Object.entries(scopeCases)) {
    it(name, async () => {
      const uids = createUidNormaliser();
      // one entry per circle, the last render wins
      const scopes = new Map();
      const slot = ({ attrs }) => {
        scopes.set(attrs.index ?? 0, attrs);
        return [];
      };
      await record({ progress: 40, ...props }, { "circle-progress": slot }, undefined, (moment) => {
        expect(serializeDom(wrapper.element.parentElement, uids)).toMatchSnapshot(`${moment} dom`);
        expect([...scopes.values()].map((attrs) => serializeScope(attrs, uids)).join("\n")).toMatchSnapshot(
          `${moment} scope`,
        );
      });
      expect(scopes.size).toBe(props.half ? 0 : (props.data?.length ?? 1));
      expect(warnings).toEqual([]);
    });
  }
});
