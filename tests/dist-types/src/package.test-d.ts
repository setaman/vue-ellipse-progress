// The built declaration as a user sees it: imported by the package name, so the `types` condition of the
// `exports` map is what gets tested.
import { createApp, h } from "vue";
import { expectTypeOf } from "vite-plus/test";
import plugin, { VeProgress, install } from "vue-ellipse-progress";
import type {
  VeProgressAnimation,
  VeProgressCircleAttrs,
  VeProgressCounterTick,
  VeProgressData,
  VeProgressDot,
  VeProgressGradient,
  VeProgressLineMode,
  VeProgressLinePosition,
  VeProgressLoader,
  VeProgressProps,
  VeProgressSlots,
} from "vue-ellipse-progress";
import * as pkg from "vue-ellipse-progress";

// exports: the value exports are exactly these three
expectTypeOf<keyof typeof pkg>().toEqualTypeOf<"VeProgress" | "install" | "default">();
// Nothing else is exported as a type: the internal names and the keyword lists stay private.
// @ts-expect-error not exported
export type NotExported1 = pkg.VeProgressComponent;
// @ts-expect-error not exported
export type NotExported2 = pkg.AnimationType;
// @ts-expect-error not exported
export type NotExported3 = pkg.LineCap;
// @ts-expect-error not exported, neither as a value nor as a type
export type NotExported4 = pkg.animationTypes;
// @ts-expect-error not exported as a value
void pkg.animationTypes;
expectTypeOf(plugin).toEqualTypeOf(install);
expectTypeOf(install).toEqualTypeOf<(app: import("vue").App, name?: string) => import("vue").App>();
expectTypeOf(VeProgress).toBeConstructibleWith();
expectTypeOf<InstanceType<typeof VeProgress>["$props"]>().toExtend<VeProgressProps>();
expectTypeOf<InstanceType<typeof VeProgress>["$slots"]>().toEqualTypeOf<VeProgressSlots>();
// `class`, `style` and `key` belong to the props type of the component itself, not only to what `h()` adds
const fallthrough: InstanceType<typeof VeProgress>["$props"] = { class: "a", style: { color: "red" }, key: 1 };
void fallthrough;

// A project that emits declarations can write out what it derives from the component. With an unexported
// interface as the type of `VeProgress` these lines fail with TS4023 ("cannot be named").
export const alias = VeProgress;
export const registry = { VeProgress };
export function pick() {
  return VeProgress;
}

// the eleven type names exist and are usable
const animation: VeProgressAnimation = "rs 700 300";
const lineMode: VeProgressLineMode = "in 10";
const linePosition: VeProgressLinePosition = "out 5";
const gradient: VeProgressGradient = { colors: [{ color: "red", offset: 0 }] };
const dot: VeProgressDot = { size: 10, backgroundColor: "red" };
const loader: VeProgressLoader = { duration: 500, color: gradient };
const data: VeProgressData = { progress: 10, animation };
const props: VeProgressProps = { data: [data], lineMode, linePosition, dot, loader };
const tick = null as unknown as VeProgressCounterTick;
expectTypeOf(tick.currentValue).toBeNumber();
expectTypeOf(tick.currentFormattedValue).toBeString();
void props;

// the scope of the `circle-progress` slot: a typed key has its type, an untyped key stays readable
const attrs = null as unknown as VeProgressCircleAttrs;
expectTypeOf(attrs.radius).toBeNumber();
expectTypeOf(attrs.color).toEqualTypeOf<string | VeProgressGradient>();
expectTypeOf(attrs.animation.type).toBeAny();
// @ts-expect-error `color` can be a gradient
void attrs.color.toUpperCase();

// rejected values of the types
// @ts-expect-error unknown keyword
const badAnimation: VeProgressAnimation = "foo 100";
// @ts-expect-error not a line cap
const badProps: VeProgressProps = { line: "rounded" };
void badAnimation;
void badProps;

// props through h()
h(VeProgress, { progress: 50, animation: "rs 700 300", thickness: "5%", color: gradient });
h(VeProgress, { progress: null, size: null, dot: "10 red", data: [{ progress: 1 }, { progress: 2 }] });
h(VeProgress, { progress: 50, class: "a", style: { color: "red" }, key: 1, ref: "r" });
h(VeProgress, { legendFormatter: (t) => t.currentValue });
// @ts-expect-error unknown animation keyword
h(VeProgress, { animation: "foo 100" });
// @ts-expect-error progress is a number
h(VeProgress, { progress: "50" });
// @ts-expect-error line is one of the caps
h(VeProgress, { line: "rounded" });
// @ts-expect-error size is a number
h(VeProgress, { size: "200" });
// @ts-expect-error the entries of `data` are typed like the props
h(VeProgress, { data: [{ progress: "50" }] });

// slots through h()
// The slot parameters are annotated: `h()` does not infer slot scopes from the component type. So these calls only
// show the usage; the slot names and scopes of the declaration are pinned below and in `Local.vue`.
h(
  VeProgress,
  { progress: 50 },
  { default: ({ counterTick }: { counterTick: VeProgressCounterTick }) => counterTick.currentValue },
);
h(
  VeProgress,
  { progress: 50 },
  {
    default: ({ counterTick }: { counterTick: VeProgressCounterTick }) => {
      expectTypeOf(counterTick.currentValue).toBeNumber();
      return counterTick.currentFormattedValue;
    },
    legend: () => "legend",
    "legend-caption": () => "caption",
    "circle-progress": ({ attrs }: { attrs: VeProgressCircleAttrs }) => String(attrs.size),
  },
);
// @ts-expect-error unknown counterTick field
h(VeProgress, {}, { default: ({ counterTick }: { counterTick: VeProgressCounterTick }) => counterTick.nope });
// the slots as the declaration states them: the four names, their scopes and the fields of `counterTick`
expectTypeOf<keyof VeProgressSlots>().toEqualTypeOf<"default" | "legend" | "legend-caption" | "circle-progress">();
expectTypeOf<NonNullable<VeProgressSlots["default"]>>()
  .parameter(0)
  .toEqualTypeOf<{ counterTick: VeProgressCounterTick }>();
expectTypeOf<NonNullable<VeProgressSlots["circle-progress"]>>()
  .parameter(0)
  .toEqualTypeOf<{ attrs: VeProgressCircleAttrs }>();
expectTypeOf<Parameters<NonNullable<VeProgressSlots["legend"]>>>().toEqualTypeOf<[]>();
expectTypeOf<Parameters<NonNullable<VeProgressSlots["legend-caption"]>>>().toEqualTypeOf<[]>();
expectTypeOf<keyof VeProgressCounterTick>().toEqualTypeOf<
  | "currentValue"
  | "currentFormattedValue"
  | "currentRawValue"
  | "countProgress"
  | "duration"
  | "previousCountStepValue"
  | "start"
  | "end"
  | "difference"
  | "currentDifference"
  | "oneStepDifference"
  | "startTime"
  | "elapsed"
>();

// app.use and app.component
const app = createApp({});
app.use(plugin);
app.use(plugin, "my-progress");
app.use(install);
app.component("x-progress", VeProgress);
expectTypeOf(app.use(plugin)).toEqualTypeOf(app);
// @ts-expect-error the name is a string
app.use(plugin, 1);

// a user's own `GlobalComponents` line for a custom name
declare module "vue" {
  interface GlobalComponents {
    MyProgress: typeof VeProgress;
  }
}
expectTypeOf<import("vue").GlobalComponents["MyProgress"]>().toEqualTypeOf<typeof VeProgress>();
// the shipped declaration registers the default name
expectTypeOf<import("vue").GlobalComponents["VeProgress"]>().toEqualTypeOf<typeof VeProgress>();
