// The dependency contract (ADR 0015, point 1): which props each value of `useCircle()` may read. The same table is
// in docs/architecture.md, the last case keeps the two equal.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it, expect } from "vite-plus/test";
import { effectScope, shallowReactive } from "vue";
import { useCircle } from "@/components/Circle/useCircle";
import VueEllipseProgress from "@/components/VueEllipseProgress.vue";
import { propDefaults } from "../../helper";

// A plain name is a prop of the circle, `root.` a prop of the root, `index` and `previousCircles` are the other
// props of `CircleContainer`
const radius = [
  "size",
  "thickness",
  "emptyThickness",
  "dot",
  "lineMode",
  "gap",
  "root.data",
  "root.thickness",
  "root.dot",
  "root.gap",
  "index",
  "previousCircles",
];
const fillRadius = [...radius, "linePosition"];
const emptyFillRadius = [...radius, "emptyLinePosition"];
const circumference = [...radius, "half"];
const offset = [...circumference, "progress"];
const loader = ["loader", "line", "lineMode", "thickness", "size", "root.data"];
const loaderRadius = [...radius, "loader", "line"];
const loaderCircumference = [...loaderRadius, "half"];
const data = ["progress", "noData"];

// every prop, those without a default too
const propNames = Object.keys(VueEllipseProgress.props);
// the slot scope holds every prop of the circle and the values of all circles
const everyProp = [...propNames, "index", "previousCircles", "root.data", "root.thickness", "root.dot", "root.gap"];

const contract = {
  multiple: ["root.data"],
  previousCircles: ["index", "previousCircles"],
  globalThickness: ["root.thickness", "size"],
  globalGap: ["root.gap"],
  globalDot: ["root.dot", "size"],
  size: ["size"],
  line: ["line"],
  half: ["half"],
  loading: ["loading"],
  reverse: ["reverse"],
  thickness: ["thickness", "size"],
  emptyThickness: ["emptyThickness", "thickness", "size", "root.data", "root.thickness"],
  dot: ["dot", "size"],
  dash: ["dash"],
  lineMode: ["lineMode", "root.data"],
  linePosition: ["linePosition"],
  emptyLinePosition: ["emptyLinePosition"],
  animation: ["animation"],
  loader,
  progress: ["progress"],
  angle: ["angle"],
  radius,
  emptyRadius: radius,
  fillRadius,
  emptyFillRadius,
  position: ["size"],
  circumference,
  path: radius,
  fillPath: fillRadius,
  emptyPath: radius,
  emptyFillPath: emptyFillRadius,
  dataIsAvailable: data,
  isProgressShown: [...data, "loading"],
  isLoading: [...data, "loading", "determinate"],
  progressOffset: offset,
  customProperties: offset,
  animationDuration: ["animation"],
  emptyDasharray: [...radius, "dash"],
  isColorGradient: ["color"],
  isColorFillGradient: ["colorFill"],
  isEmptyColorGradient: ["emptyColor"],
  isEmptyColorFillGradient: ["emptyColorFill"],
  color: ["color"],
  emptyColor: ["emptyColor"],
  colorFill: ["colorFill"],
  emptyColorFill: ["emptyColorFill"],
  hasColorFill: ["colorFill"],
  hasEmptyColorFill: ["emptyColorFill"],
  dotContainerSize: radius,
  dotContainerFullRotationDeg: ["half"],
  dotStart: ["angle", "half"],
  dotEnd: ["angle", "half", "progress"],
  dotContainerAnimationStyle: ["animation", "angle", "half", "progress"],
  dotStyle: ["dot", "size", ...data, "loading", "animation"],
  loaderRadius,
  loaderPosition: loaderCircumference,
  loaderCircumference,
  loaderPath: loaderRadius,
  loaderColorOption: ["loader", "color"],
  isLoaderColorGradient: ["loader", "color"],
  loaderColor: ["loader", "color"],
  // `opacity` and `duration` are no props: keys of a `data` entry that v2 passes on to the loader
  loaderOpacity: ["loader", "opacity"],
  loaderDuration: ["loader", "duration"],
  loaderAnimationDuration: ["loader", "duration", "half"],
  slotOptions: everyProp,
};

// Together the scenarios take every branch in which a value reads a prop
const scenarios = [
  {},
  // several circles, without a usable `thickness` of the circle's own
  { rootProps: { data: [{}, {}] }, index: 1, previousCircles: [{ thickness: 10, dot: { size: 0 } }], thickness: "abc" },
  { half: true, animation: "loop" },
  { animation: "bounce", determinate: true },
  { loading: true },
  { noData: true, dash: "10 5" },
];

// one circle whose props note every read
const setup = ({ rootProps: ofRoot, index = 0, previousCircles = [], ...ofCircle }) => {
  const reads = new Set();
  const recorded = (target, prefix = "") =>
    new Proxy(target, {
      get(object, key) {
        if (typeof key === "string") reads.add(prefix + key);
        return Reflect.get(object, key);
      },
    });
  // as the props of the root: every prop is a key, also one without a value
  const unset = Object.fromEntries(propNames.map((name) => [name, undefined]));
  const base = { ...unset, ...propDefaults, progress: 50, dash: "strict 10 0.5", dot: 5 };
  const circleProps = shallowReactive({ ...base, ...ofCircle });
  const rootProps = shallowReactive({ ...base, ...ofRoot });
  const container = shallowReactive({ rootProps: recorded(rootProps, "root."), index, previousCircles });
  const recordedContainer = new Proxy(container, {
    get(object, key) {
      if (key === "index" || key === "previousCircles") reads.add(key);
      return Reflect.get(object, key);
    },
  });
  const scope = effectScope();
  const circle = scope.run(() => useCircle(recorded(circleProps), recordedContainer, 1));
  return { circle, circleProps, rootProps, container, reads, scope };
};

// values are lazy, reading one is what evaluates it
const read = (value) => value.value;

const changeAllBut = (allowed, { circleProps, rootProps, container }) => {
  for (const name of propNames) {
    if (!allowed.includes(name)) circleProps[name] = "changed";
    if (!allowed.includes(`root.${name}`)) rootProps[name] = "changed";
  }
  if (!allowed.includes("index")) container.index = 99;
  if (!allowed.includes("previousCircles")) container.previousCircles = [];
};

describe("dependency contract of useCircle", () => {
  it("lists every value", () => {
    const { circle, scope } = setup({});
    expect(Object.keys(contract).sort()).toEqual(Object.keys(circle).sort());
    scope.stop();
  });

  it.each(Object.entries(contract))("%s reads its props and no other", (name, allowed) => {
    const all = new Set();
    for (const scenario of scenarios) {
      const circleSetup = setup(scenario);
      const { circle, reads, scope } = circleSetup;
      read(circle[name]);
      expect([...reads].filter((prop) => !allowed.includes(prop))).toEqual([]);
      reads.forEach((prop) => all.add(prop));

      // a getter that runs again reads a prop, itself or through a value it uses
      reads.clear();
      changeAllBut(allowed, circleSetup);
      read(circle[name]);
      expect([...reads]).toEqual([]);
      scope.stop();
    }
    // and the list holds nothing that is never read
    expect([...all].sort()).toEqual([...allowed].sort());
  });

  it("notes the reads again when a listed prop changes", () => {
    const { circle, circleProps, reads, scope } = setup({});
    const before = read(circle.radius);
    reads.clear();
    circleProps.size = 300;
    expect(read(circle.radius)).not.toBe(before);
    expect(reads).toContain("size");
    scope.stop();
  });

  it("is the table in docs/architecture.md", () => {
    // one row per list, a list that contains everything `radius` reads names that instead of repeating it
    const rows = new Map();
    for (const [name, allowed] of Object.entries(contract)) {
      const key = [...allowed].sort().join();
      if (!rows.has(key)) rows.set(key, { names: [], allowed });
      rows.get(key).names.push(name);
    }
    const code = (names) => names.map((name) => `\`${name}\``).join(", ");
    const cell = (allowed) => {
      if (propNames.every((prop) => allowed.includes(prop))) {
        return `every prop, ${code(allowed.filter((prop) => !propNames.includes(prop)))}`;
      }
      const extra = allowed.filter((prop) => !radius.includes(prop));
      const hasRadius = radius.every((prop) => allowed.includes(prop));
      return hasRadius && extra.length ? `what \`radius\` reads, ${code(extra)}` : code(allowed);
    };
    const table = [
      "| Values | Read |",
      "| --- | --- |",
      ...[...rows.values()].map(({ names, allowed }) => `| ${code(names)} | ${cell(allowed)} |`),
    ].join("\n");
    // the formatter pads the columns
    const unpadded = (text) => text.replace(/ +/g, " ").replace(/-{3,}/g, "---");
    const doc = readFileSync(resolve(process.cwd(), "docs/architecture.md"), "utf8");
    expect(unpadded(doc)).toContain(table);
  });
});
