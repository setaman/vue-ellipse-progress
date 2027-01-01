// The public types of the library (docs/adr/0010-public-type-contract.md). This file is the contract: the
// root component declares its props with `VeProgressProps`. A change here is a change of the public API.
import type { CSSProperties } from "vue";
import type { animationTypes, lineCaps, lineModes, linePositions } from "./keywords";

export type AnimationType = (typeof animationTypes)[number];
export type LineCap = (typeof lineCaps)[number];
export type LineModeType = (typeof lineModes)[number];
export type LinePositionType = (typeof linePositions)[number];

/**
 * Animation of the progress line as `"<type>"`, `"<type> <duration>"` or `"<type> <duration> <delay>"`.
 * Duration and delay are milliseconds and default to 1000 and 400. Example: `"rs 700 300"`.
 */
export type VeProgressAnimation = AnimationType | `${AnimationType} ${string}`;

/**
 * Position of the progress line relative to the empty line as `"<mode>"` or `"<mode> <offset>"`. The offset is
 * in pixels and used by the modes `in` and `out`. Example: `"in 10"`.
 */
export type VeProgressLineMode = LineModeType | `${LineModeType} ${string}`;

/**
 * Position of a line relative to its fill circle as `"<position>"` or `"<position> <offset>"`. The offset is in
 * pixels and used by the position `out`. Example: `"out 5"`.
 */
export type VeProgressLinePosition = LinePositionType | `${LinePositionType} ${string}`;

/** A gradient, used instead of a plain colour. */
export interface VeProgressGradient {
  /** The colour stops, from the start of the gradient to its end. */
  colors: readonly {
    /** Any CSS colour. */
    color: string;
    /** Position of the stop in percent, without the `%` sign: `0` to `100`. */
    offset: number | string;
    /** Opacity of the stop from `0` to `1`. @default 1 */
    opacity?: number | string;
  }[];
  /** Radial instead of linear gradient. @default false */
  radial?: boolean;
}

/**
 * The dot at the end of the progress line: its size as a number of pixels, a string `"<size>"` or
 * `"<size> <color>"` (size in pixels or percent of the circle size, for example `"5% red"`), or an object with
 * `size` and any CSS properties for the dot element.
 */
export type VeProgressDot = number | string | (CSSProperties & { size: number | string });

/** Options of the loading indicator. Missing values are taken from the circle. */
export interface VeProgressLoader {
  /** Line thickness in pixels or percent of the circle size. */
  thickness?: number | string;
  /** Colour of the loader line: any CSS colour or a gradient. */
  color?: string | VeProgressGradient;
  /** Position of the loader line relative to the empty line. */
  lineMode?: VeProgressLineMode;
  /** Shape of the loader line ends. */
  line?: LineCap;
  /** Opacity of the loader line from `0` to `1`. @default 0.55 */
  opacity?: number | string;
  /** Duration of one loader rotation in milliseconds. @default 1000 */
  duration?: number | string;
}

/** State of the animated legend counter. Passed to the default slot and to `legendFormatter`. */
export interface VeProgressCounterTick {
  /** The value shown now as a number: `parseFloat` of `currentFormattedValue`. */
  currentValue: number;
  /** The value shown now, formatted like the `legend` (delimiter, decimals, leading zeros). */
  currentFormattedValue: string;
  /** The value shown now, before rounding and formatting. */
  currentRawValue: number;
  /** Progress of the count from `0` to `100`. */
  countProgress: number;
  /** Duration of the count in milliseconds. */
  duration: number;
  /** The amount counted up to the previous step. */
  previousCountStepValue: number;
  /** The value the count started from. */
  start: number;
  /** The value the count ends at. */
  end: number;
  /** Absolute difference between `start` and `end`. */
  difference: number;
  /** Absolute difference between `end` and the current value. */
  currentDifference: number;
  /** The difference counted per millisecond. */
  oneStepDifference: number;
  /** Animation frame timestamp of the start of the count, `0` while not counting. */
  startTime: number;
  /** Milliseconds since the start of the count. */
  elapsed: number;
}

/**
 * One entry of the `data` prop: every prop except `data`. An entry overrides the props of the component for
 * its circle. Some props have no effect when the component renders several circles: the legend props (the
 * legend value is hidden), `emptyThickness` (the empty line gets the thickness of the progress line) and
 * `lineMode` (the circles are placed by `gap`).
 */
export interface VeProgressData {
  /**
   * Progress in percent from `-100` to `100`. Without a valid number (`null`, `undefined`) the progress line is
   * empty and the legend value is hidden.
   */
  progress?: number | null;
  /**
   * The value shown in the legend instead of `progress`, for example `120`, `"1,5"` or `"020"`. A string keeps
   * its delimiter, decimals and leading zeros while counting.
   */
  legend?: number | string | null;
  /** Width and height of the circle in pixels. @default 200 */
  size?: number | null;
  /** Thickness of the progress line in pixels or percent of `size`, for example `10` or `"5%"`. @default "5%" */
  thickness?: number | string;
  /** Thickness of the empty line in pixels or percent of `size`. @default "5%" */
  emptyThickness?: number | string;
  /** Shape of the line ends (`stroke-linecap`). @default "round" */
  line?: LineCap | null;
  /** Position of the progress line relative to the empty line, for example `"in 10"`. @default "center" */
  lineMode?: VeProgressLineMode;
  /** Position of the progress line relative to its fill circle, for example `"out 5"`. @default "center" */
  linePosition?: VeProgressLinePosition;
  /** Position of the empty line relative to its fill circle. @default "center" */
  emptyLinePosition?: VeProgressLinePosition;
  /** Colour of the progress line: any CSS colour or a gradient. @default "#3f79ff" */
  color?: string | VeProgressGradient;
  /** Colour of the empty line: any CSS colour or a gradient. @default "#e6e9f0" */
  emptyColor?: string | VeProgressGradient;
  /** Fill colour of the progress circle: any CSS colour or a gradient. @default "transparent" */
  colorFill?: string | VeProgressGradient;
  /** Fill colour of the empty circle: any CSS colour or a gradient. @default "transparent" */
  emptyColorFill?: string | VeProgressGradient;
  /** Font size of the legend, any CSS length, for example `"2rem"`. */
  fontSize?: string | null;
  /** Colour of the legend, any CSS colour. */
  fontColor?: string | null;
  /** Animation of the progress line, for example `"rs 700 300"`. @default "default 1000 400" */
  animation?: VeProgressAnimation;
  /** Hides the legend value. The `legend-caption` slot stays visible. @default false */
  hideLegend?: boolean | null;
  /** Class added to the legend element. */
  legendClass?: string | null;
  /** Rotation of the circle in degrees. @default -90 */
  angle?: number | string | null;
  /** Shows the loading indicator instead of the progress. @default false */
  loading?: boolean;
  /** Shows the circle without progress and legend. @default false */
  noData?: boolean | null;
  /**
   * Dashes of the empty line: `"strict <count> <spacing>"` for evenly distributed dashes (spacing from `0` to
   * `1`), or any `stroke-dasharray` value. @default ""
   */
  dash?: string;
  /** Draws a half circle. @default false */
  half?: boolean | null;
  /** Gap between the circles in pixels when `data` has several entries. @default 0 */
  gap?: number | null;
  /** Shows the loading indicator together with the progress. @default false */
  determinate?: boolean | null;
  /** The dot at the end of the progress line, for example `10`, `"5% red"` or `{ size: 10, backgroundColor: "red" }`. @default 0 */
  dot?: VeProgressDot;
  /** Mirrors the circle, so that the progress runs counterclockwise. @default false */
  reverse?: boolean | null;
  /**
   * Formats the legend. Called with the state of the counter on every step, and the result is shown as text.
   * If the formatter returns a string with markup for a zeroed counter state, its results are inserted as HTML
   * without sanitising, so do not build that markup from untrusted input. When set, the default slot is not
   * rendered.
   */
  legendFormatter?: ((counterTick: VeProgressCounterTick) => unknown) | null;
  /** Options of the loading indicator. @default {} */
  loader?: VeProgressLoader;
}

/** The props of the `ve-progress` component. */
export interface VeProgressProps extends VeProgressData {
  /**
   * Several circles in one component. Each entry overrides the props of the component for its circle. Used
   * when it has more than one entry. @default []
   */
  data?: readonly VeProgressData[];
}

/**
 * The scope `attrs` of the `circle-progress` slot. The keys listed here are the contract. Every other key is an
 * internal of the component, typed `any`.
 * @experimental The scope exposes internals and will change.
 */
export interface VeProgressCircleAttrs {
  /** Radius of the progress circle. */
  radius: number;
  /** Centre on both axes, half of `size`. */
  position: number;
  /** Path length of the progress circle. */
  circumference: number;
  /** Dash offset for the current progress on a path of that length. */
  strokeDashOffset: number;
  /** The same for a shape with another path length. */
  calculateProgressOffset: (pathLength: number) => number;
  /** `"ep-circle--progress"`. */
  class: string;
  /** The animation classes, for `:class`. */
  animationClass: (string | false)[];
  /** Transition, offset and the `--ep-*` custom properties. */
  styles: CSSProperties;
  /** The part of `styles` that fits any path. */
  baseStyles: CSSProperties;
  /** The `color` prop as passed. */
  color: NonNullable<VeProgressData["color"]>;
  /** Stroke paint of the empty line, `url(#…)` for a gradient. */
  emptyColor: string;
  /** Progress line thickness in pixels. */
  thickness: number;
  /** The `line` prop as passed. */
  line: VeProgressData["line"];
  /** Radius of the empty circle. */
  emptyRadius: number;
  /** Dash array of the empty line, `undefined` for a strict `dash` without a count or a spacing. */
  emptyDasharray: string | undefined;
  /** The `size` prop as passed. */
  size: VeProgressData["size"];
  /** The `progress` prop as passed. */
  progress: VeProgressData["progress"];
  // eslint-disable-next-line typescript/no-explicit-any -- the untyped keys stay as readable as in v2 (ADR 0016)
  [key: string]: any;
}

/** The slots of the `ve-progress` component. */
export interface VeProgressSlots {
  /** Replaces the legend value. Not rendered when `legendFormatter` is set. */
  default?: (scope: { counterTick: VeProgressCounterTick }) => unknown;
  /** Content after the legend value, hidden together with it. */
  legend?: () => unknown;
  /** Content below the legend value. Stays visible when the value is hidden. */
  "legend-caption"?: () => unknown;
  /**
   * Replaces the progress circle element of a full circle.
   * @experimental The scope exposes internals and will change.
   */
  "circle-progress"?: (scope: { attrs: VeProgressCircleAttrs }) => unknown;
}
