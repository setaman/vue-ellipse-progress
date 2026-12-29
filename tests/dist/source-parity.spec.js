// The built file renders what the sources render. The unit tests compile the components for development, while
// the build compiles them for production (with `<script setup>`: inline templates, no instance proxy), so the
// unit tests alone say nothing about `dist/veprogress.js`. Run `pnpm build` first.
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from "vite-plus/test";
import { mount, flushPromises } from "@vue/test-utils";
import { h } from "vue";
import SourceRoot from "@/components/VueEllipseProgress.vue";

const distFile = resolve(process.cwd(), "dist/veprogress.js");

const gradient = {
  colors: [
    { color: "red", offset: 10, opacity: 0.8 },
    { color: "blue", offset: 100 },
  ],
};
const entries = [
  { progress: 10 },
  { progress: 20, thickness: 12, dot: "14 green", line: "butt" },
  { progress: 30, gap: 8, color: gradient, loading: true },
];
const slots = {
  default: ({ counterTick }) => h("b", `${counterTick.currentFormattedValue} of ${counterTick.end}`),
  legend: () => h("em", "legend"),
  "legend-caption": () => h("p", "caption"),
  "circle-progress": ({ attrs }) => [h("circle", { class: attrs.class, r: attrs.radius, style: attrs.styles })],
};

const cases = {
  defaults: {},
  "line mode, dot and fills": {
    props: {
      lineMode: "in 10",
      thickness: 8,
      emptyThickness: 12,
      dot: "10 red",
      colorFill: "#eee",
      emptyColorFill: "#ccc",
    },
  },
  gradients: { props: { color: gradient, emptyColor: gradient, colorFill: gradient, emptyColorFill: gradient } },
  "dash, angle, reverse": { props: { dash: "strict 60 0.4", angle: 45, reverse: true, line: "butt" } },
  "loading and determinate": { props: { loading: true, determinate: true, loader: { color: gradient, opacity: 0.4 } } },
  "no data": { props: { noData: true, dot: 8 } },
  half: { props: { half: true, dot: "10 red", color: gradient, determinate: true } },
  data: { props: { data: entries, gap: 5 } },
  "half, data": { props: { half: true, data: entries, gap: 5 } },
  legend: { props: { legend: "12,50", legendClass: "my-legend", fontSize: "2rem", fontColor: "red" } },
  "legend formatter": { props: { legendFormatter: ({ currentValue }) => `<b>${currentValue}</b> pct` } },
  "animation loop": { props: { animation: "loop 1000 400", dot: 8 } },
  slots: { props: { color: gradient }, slots },
  "slots, data": { props: { data: entries, gap: 5 }, slots },
};

// The scope ids differ between the two compilations, and each mounted instance has its own uid.
const normalise = (html) => {
  const uids = [];
  return html.replace(/\s?data-v-[a-z0-9]+(="")?/g, "").replace(/(-gradient-)(\d+)/g, (_, prefix, uid) => {
    if (!uids.includes(uid)) uids.push(uid);
    return `${prefix}{uid${uids.indexOf(uid)}}`;
  });
};

describe("built file against the sources", () => {
  let BuiltRoot;
  let wrappers = [];

  beforeAll(async () => {
    if (!existsSync(distFile)) throw new Error("dist/veprogress.js is missing, run `pnpm build` first");
    ({ VeProgress: BuiltRoot } = await import(/* @vite-ignore */ distFile));
  });
  beforeEach(() => {
    vi.useFakeTimers({
      now: 0,
      toFake: ["setTimeout", "clearTimeout", "requestAnimationFrame", "cancelAnimationFrame", "performance", "Date"],
    });
  });
  afterEach(() => {
    for (const wrapper of wrappers) wrapper.unmount();
    wrappers = [];
    vi.clearAllTimers();
    vi.useRealTimers();
  });

  const mountBoth = (testCase) => {
    wrappers = [SourceRoot, BuiltRoot].map((component) =>
      mount(component, {
        props: { progress: 40, ...testCase.props },
        slots: testCase.slots,
        attachTo: document.body,
        global: { stubs: { transition: false } },
      }),
    );
  };
  const expectSameHtml = () => {
    const [source, built] = wrappers.map((wrapper) => normalise(wrapper.html()));
    expect(source).toContain("ep-container");
    expect(built).toBe(source);
  };

  it("gives a template ref the props and no internals (ADR 0016, point 1)", () => {
    let component;
    const ref = (instance) => (component = instance ?? component);
    wrappers = [mount({ render: () => h(BuiltRoot, { progress: 40, ref }) })];

    expect(component.progress).toBe(40);
    expect(component.$el.classList).toContain("ep-container");
    for (const name of ["computedLegend", "legendHeight", "updateLegendHeight"]) {
      expect(component[name]).toBeUndefined();
    }
    expect(component.$refs.legend).toBeUndefined();
  });

  it.each(Object.entries(cases))("%s", async (_, testCase) => {
    mountBoth(testCase);
    await flushPromises();
    expectSameHtml();
    await vi.advanceTimersByTimeAsync(900);
    expectSameHtml();
    await vi.advanceTimersByTimeAsync(5000);
    expectSameHtml();

    const next = testCase.props?.data
      ? { data: testCase.props.data.map((entry, i) => (i === 0 ? { ...entry, progress: 70 } : entry)) }
      : { progress: 70 };
    await Promise.all(wrappers.map((wrapper) => wrapper.setProps(next)));
    await vi.advanceTimersByTimeAsync(500);
    expectSameHtml();
    await vi.advanceTimersByTimeAsync(5000);
    expectSameHtml();
    expect(vi.getTimerCount()).toBe(0);
  });
});
