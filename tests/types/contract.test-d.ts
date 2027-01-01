// Accepted and rejected values of the public types (ADR 0010). Every `@ts-expect-error` is a rejection that has
// to stay one.
import { expectTypeOf } from "vite-plus/test";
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
} from "@/types";

declare const plainString: string;
declare const duration: number;
declare const delay: number;

// animation
const animationOk: VeProgressAnimation[] = ["rs", "rs 700 300", "rs 700ms", "default", `bounce ${duration} ${delay}`];
// @ts-expect-error unknown keyword
const animationTypo: VeProgressAnimation = "rss 700";
// @ts-expect-error leading space
const animationSpace: VeProgressAnimation = " rs";
// @ts-expect-error no space after the keyword
const animationGlued: VeProgressAnimation = "rs700";
// @ts-expect-error a plain string is not checked
const animationString: VeProgressAnimation = plainString;

// lineMode
const lineModeOk: VeProgressLineMode[] = ["center", "in 10", "out-over", "top", "bottom", "in-over 5px"];
// @ts-expect-error unknown keyword
const lineModeTypo: VeProgressLineMode = "inside 10";
// @ts-expect-error a plain string is not checked
const lineModeString: VeProgressLineMode = plainString;

// linePosition
const linePositionOk: VeProgressLinePosition[] = ["center", "out 5", "in"];
// @ts-expect-error `top` is a line mode, not a position
const linePositionTypo: VeProgressLinePosition = "top";

// line
const lineOk: VeProgressProps["line"][] = ["round", "butt", "square", null, undefined];
// @ts-expect-error not a stroke-linecap
const lineTypo: VeProgressProps["line"] = "rounded";

// thickness
const thicknessOk: VeProgressProps["thickness"][] = [10, "5%", "10px", undefined];
// @ts-expect-error not a number or a string
const thicknessNull: VeProgressProps["thickness"] = null;

// dot
const dotOk: VeProgressDot[] = [10, "5% red", { size: 10, backgroundColor: "red" }, { size: "5%" }];
// @ts-expect-error an object needs a size
const dotNoSize: VeProgressDot = { backgroundColor: "red" };

// gradient
const gradientOk: VeProgressGradient[] = [
  {
    colors: [
      { color: "red", offset: 0 },
      { color: "blue", offset: "100", opacity: 0.5 },
    ],
    radial: true,
  },
];
// @ts-expect-error a stop needs a colour
const gradientNoColor: VeProgressGradient = { colors: [{ offset: 0 }] };

// progress
const progressNull: VeProgressProps = { progress: null };
// @ts-expect-error a string is accepted by v2 only with a warning
const progressString: VeProgressProps = { progress: "50" };
// @ts-expect-error `loading` does not handle `null` in v2
const loadingNull: VeProgressProps = { loading: null };

// data
const dataOk: VeProgressProps = { data: [{ progress: 10, color: "red" }, { progress: null }] };
// @ts-expect-error entries are typed like the root props
const dataString: VeProgressProps = { data: [{ progress: "50" }] };
// @ts-expect-error an entry has no `data`
const dataNested: VeProgressProps = { data: [{ data: [] }] };
const entry: VeProgressData = { size: 100 };

// legendFormatter
const formatterNumber: VeProgressProps = { legendFormatter: (tick: VeProgressCounterTick) => tick.currentValue };
const formatterBoolean: VeProgressProps = { legendFormatter: () => true };
const formatterUndefined: VeProgressProps = { legendFormatter: () => undefined };
const formatterNull: VeProgressProps = { legendFormatter: null };

// loader
const loaderOk: VeProgressLoader = {
  thickness: "5%",
  color: "red",
  lineMode: "in 5",
  line: "butt",
  opacity: 0.5,
  duration: "1000",
};
// @ts-expect-error not a loader key
const loaderUnknownKey: VeProgressLoader = { size: 10 };
// @ts-expect-error not a keyword of `line`
const loaderLine: VeProgressLoader = { line: "rounded" };

export type {
  animationOk,
  animationTypo,
  animationSpace,
  animationGlued,
  animationString,
  lineModeOk,
  lineModeTypo,
  lineModeString,
  linePositionOk,
  linePositionTypo,
  lineOk,
  lineTypo,
  thicknessOk,
  thicknessNull,
  dotOk,
  dotNoSize,
  gradientOk,
  gradientNoColor,
  progressNull,
  progressString,
  loadingNull,
  dataOk,
  dataString,
  dataNested,
  entry,
  formatterNumber,
  formatterBoolean,
  formatterUndefined,
  formatterNull,
  loaderOk,
  loaderUnknownKey,
  loaderLine,
};

// read-only arrays, as `as const` data and frozen stores produce them
const frozenGradient = { colors: [{ color: "red", offset: 0 }], radial: true } as const;
declare const frozenData: readonly VeProgressData[];
const readonlyOk: VeProgressProps = { color: frozenGradient, data: frozenData };
void readonlyOk;

// Every prop is optional (`progress` is optional in v2)
type OptionalKeys<T> = { [K in keyof T]-?: object extends Pick<T, K> ? K : never }[keyof T];
expectTypeOf<OptionalKeys<VeProgressProps>>().toEqualTypeOf<keyof VeProgressProps>();

// `null` is accepted for exactly the props that v2 handles without a warning or an error (ADR 0010)
type NullableKeys = {
  [K in keyof VeProgressProps]-?: null extends VeProgressProps[K] ? K : never;
}[keyof VeProgressProps];
expectTypeOf<NullableKeys>().toEqualTypeOf<
  | "progress"
  | "legend"
  | "angle"
  | "fontSize"
  | "fontColor"
  | "legendClass"
  | "legendFormatter"
  | "size"
  | "gap"
  | "line"
  | "hideLegend"
  | "noData"
  | "half"
  | "determinate"
  | "reverse"
>();

// The scope of the `circle-progress` slot: the typed keys have their types, every other key stays readable
declare const attrs: VeProgressCircleAttrs;
expectTypeOf(attrs.radius).toBeNumber();
expectTypeOf(attrs.color).toEqualTypeOf<string | VeProgressGradient>();
expectTypeOf(attrs.animation).toBeAny();
// @ts-expect-error `color` can be a gradient
void attrs.color.toUpperCase();
// as passed, also `undefined` from an entry of `data`
expectTypeOf<VeProgressCircleAttrs["size"]>().toEqualTypeOf<number | null | undefined>();
expectTypeOf<VeProgressCircleAttrs["line"]>().toEqualTypeOf<VeProgressProps["line"]>();
