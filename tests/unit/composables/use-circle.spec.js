// The expected numbers are those of v2: radius maths, offsets and attributes of the components of the v2 structure.
import { describe, it, expect, afterEach } from "vite-plus/test";
import { effectScope, ref, shallowReactive } from "vue";
import props from "@/components/interface";
import { useCircle } from "@/components/Circle/useCircle";
import { useCircleProps } from "@/components/Circle/useCircleProps";
import { stableComputed } from "@/components/Circle/stableComputed";

const defaults = Object.fromEntries(
  Object.entries(props).map(([name, prop]) => [
    name,
    ["data", "loader"].includes(name) ? prop.default() : prop.default,
  ]),
);

const scopes = [];
afterEach(() => scopes.splice(0).forEach((scope) => scope.stop()));

// every circle of the root props, each one knows the circles before it
const setupCircles = (rootProps) => {
  const scope = effectScope();
  scopes.push(scope);
  return scope.run(() => {
    const previousCircles = [];
    return Array.from({ length: Math.max(rootProps.data.length, 1) }, (_, index) => {
      const container = { rootProps, index, previousCircles };
      const circleProps = useCircleProps(container);
      const circle = useCircle(circleProps, container, 7);
      previousCircles.push({ gap: circleProps.gap, thickness: circle.thickness.value, dot: circle.dot.value });
      return circle;
    });
  });
};
const root = (overrides) => shallowReactive({ ...defaults, progress: 50, ...overrides });
const setup = (overrides) => setupCircles(root(overrides))[0];
const values = (circle, names) => Object.fromEntries(names.map((name) => [name, circle[name].value]));

const gradient = {
  colors: [
    { color: "red", offset: "0" },
    { color: "blue", offset: "100" },
  ],
};

describe("useCircle", () => {
  it("parses percent thicknesses against the size", () => {
    const circle = setup({ size: 300, thickness: "7%", emptyThickness: "13%" });
    expect(values(circle, ["thickness", "emptyThickness", "position"])).toEqual({
      thickness: 21,
      emptyThickness: 39,
      position: 150,
    });
  });

  // size 200, thickness 8, emptyThickness 20
  it.each([
    ["center", 90, 90],
    ["out", 96, 82],
    ["out 7", 96, 75],
    ["out-over", 84, 90],
    ["in", 76, 90],
    ["in 7", 69, 90],
    ["in-over", 96, 90],
    ["top", 96, 86],
    ["bottom", 80, 90],
    ["unknown", 96, 90],
  ])("places the circles with line mode %s", (lineMode, radius, emptyRadius) => {
    const circle = setup({ lineMode, thickness: 8, emptyThickness: 20 });
    expect([circle.radius.value, circle.emptyRadius.value]).toEqual([radius, emptyRadius]);
  });

  it("places several circles inside each other by thickness, dot and gap of the circles before", () => {
    const circles = setupCircles(root({ gap: 3, data: [{ thickness: 14 }, { dot: 30, gap: 7 }, {}] }));
    expect(circles.map((circle) => circle.radius.value)).toEqual([93, 64, 41]);
  });

  it("uses the line mode multiple and the thickness of the progress line with several circles", () => {
    const circles = setupCircles(
      root({
        lineMode: "in 10",
        thickness: 11,
        data: [{ thickness: "20%", size: 150, emptyThickness: 40 }, { thickness: "abc" }],
      }),
    );
    expect(circles[0].lineMode.value).toEqual({ mode: "multiple", offset: 10 });
    expect(circles.map((circle) => circle.emptyThickness.value)).toEqual([30, 11]);
  });

  it("builds the paths of a half circle", () => {
    const circle = setup({ half: true, linePosition: "in", emptyLinePosition: "out 2" });
    expect(values(circle, ["circumference", "path", "fillPath", "emptyFillPath"])).toEqual({
      circumference: (95 * 2 * Math.PI) / 2,
      path: " M 5, 100 a 95,95 0 1,1 190,0",
      fillPath: " M 0, 100 a 100,100 0 1,1 200,0",
      emptyFillPath: " M 12, 100 a 88,88 0 1,1 176,0",
    });
  });

  it("calculates the stroke offsets, also for a negative progress", () => {
    const circle = setup({ progress: -35 });
    const circumference = 95 * 2 * Math.PI;
    const offset = circumference - (-35 / 100) * circumference;
    expect(circle.progressOffset.value).toBe(offset);
    expect(circle.customProperties.value).toEqual({
      "--ep-circumference": circumference,
      "--ep-negative-circumference": circumference * -1,
      "--ep-double-circumference": circumference * 2,
      "--ep-stroke-offset": offset,
      "--ep-loop-stroke-offset": circumference * -1 - (circumference - offset),
      "--ep-bounce-out-stroke-offset": offset - 100,
      "--ep-bounce-in-stroke-offset": offset,
      "--ep-reverse-stroke-offset": circumference * 2 + offset,
      "--ep-loading-stroke-offset": circumference * 0.2,
    });
    expect(setup({ progress: 0 }).progressOffset.value).toBe(circumference - 0.5);
  });

  it("splits the empty line into dashes", () => {
    const length = 2 * Math.PI * 95;
    expect(setup({ dash: "strict 7 0.33" }).emptyDasharray.value).toBe(
      `${length * ((1 - 0.33) / 7)},\n              ${length * (0.33 / 7)}`,
    );
    expect(setup({ dash: "10 5" }).emptyDasharray.value).toBe("10 5");
    // the v2 fault of ADR 0016, point 3
    expect(setup({ dash: "strict 0 0.5" }).emptyDasharray.value).toEqual({ count: 0, spacing: 0.5 });
  });

  it("refers to its gradients by url", () => {
    const circle = setup({ color: gradient, emptyColor: gradient, colorFill: gradient, emptyColorFill: gradient });
    expect(values(circle, ["color", "emptyColor", "colorFill", "emptyColorFill", "loaderColor"])).toEqual({
      color: "url(#ep-progress-gradient-7)",
      emptyColor: "url(#ep-empty-gradient-7)",
      colorFill: "url(#ep-progress-fill-gradient-7)",
      emptyColorFill: "url(#ep-empty-fill-gradient-7)",
      loaderColor: "url(#ep-loader-gradient-7)",
    });
  });

  it("places the dot, and keeps the v2 result for a string angle", () => {
    expect(values(setup({ dot: "10 red" }), ["dotContainerSize", "dotStart", "dotEnd"])).toEqual({
      dotContainerSize: 200,
      dotStart: 0,
      dotEnd: 180,
    });
    expect(values(setup({ half: true, progress: -40 }), ["dotStart", "dotEnd"])).toEqual({
      dotStart: -180,
      dotEnd: -432,
    });
    expect(setup({ angle: "45" }).dotEnd.value).toBe("4590180");
  });

  it("gives the loader the values of the circle where it has none", () => {
    const loaderValues = (circle) => ({
      thickness: circle.loader.value.thickness,
      line: circle.loader.value.line,
      ...values(circle, [
        "loaderColor",
        "loaderRadius",
        "loaderPosition",
        "loaderOpacity",
        "loaderDuration",
        "loaderAnimationDuration",
      ]),
    });
    expect(loaderValues(setup())).toEqual({
      thickness: 10,
      line: "round",
      loaderColor: "#3f79ff",
      loaderRadius: 95,
      loaderPosition: 100,
      loaderOpacity: 0.55,
      loaderDuration: 1000,
      loaderAnimationDuration: "2000ms, 1000ms",
    });
    const loader = { thickness: "3%", lineMode: "in 4", line: "butt", color: "green", opacity: 0.3, duration: 500 };
    const half = setup({ loader, half: true });
    expect(loaderValues(half)).toEqual({
      thickness: 6,
      line: "butt",
      loaderColor: "green",
      loaderRadius: 83,
      loaderPosition: 17,
      loaderOpacity: 0.3,
      loaderDuration: 500,
      loaderAnimationDuration: "500ms",
    });
    expect(half.loaderPath.value).toBe(" M 17, 100 a 83,83 0 1,1 166,0");
    // `0` counts as not set, for `opacity` this is the v2 fault of ADR 0016, point 3
    const zero = setup({ loader: { opacity: 0, duration: 0, thickness: 0 } });
    expect(values(zero, ["loaderOpacity", "loaderDuration"])).toEqual({ loaderOpacity: 0.55, loaderDuration: 1000 });
    expect(zero.loader.value.thickness).toBe(10);
  });

  it("passes the opacity and duration of a data entry on to the loader, as v2 does", () => {
    const circles = setupCircles(
      root({
        data: [
          { opacity: 0.2, duration: 250 },
          { opacity: 0.2, duration: 250, loader: { opacity: 0.7, duration: undefined } },
        ],
      }),
    );
    expect(circles.map((circle) => values(circle, ["loaderOpacity", "loaderDuration"]))).toEqual([
      { loaderOpacity: 0.2, loaderDuration: 250 },
      { loaderOpacity: 0.7, loaderDuration: 1000 },
    ]);
  });
});

describe("stableComputed", () => {
  it("returns the previous object while the content is the same", () => {
    const source = ref({ a: 1 });
    const value = stableComputed(() => ({ ...source.value }));
    const first = value.value;
    source.value = { a: 1 };
    expect(value.value).toBe(first);
    source.value = { a: 1, b: undefined };
    expect(value.value).not.toBe(first);
  });

  it("keeps parsed objects of a circle", () => {
    const rootProps = root({ lineMode: "in", loader: { color: "red" } });
    const [circle] = setupCircles(rootProps);
    const { lineMode, loader } = values(circle, ["lineMode", "loader"]);
    rootProps.lineMode = "in 0";
    rootProps.loader = { color: "red" };
    expect(circle.lineMode.value).toBe(lineMode);
    expect(circle.loader.value).toBe(loader);
    rootProps.lineMode = "in 5";
    expect(circle.loader.value).not.toBe(loader);
  });
});
