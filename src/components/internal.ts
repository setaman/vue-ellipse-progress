// Internal types of the options pipeline: the props of one circle go through `parseOptions` and the parsed object
// is read by the circle components and the radius calculation. None of these are public API (the public types
// are in `../types.ts`). Types only, this file has no runtime code.
import type { CSSProperties } from "vue";
import type {
  LineCap,
  VeProgressAnimation,
  VeProgressDot,
  VeProgressGradient,
  VeProgressLineMode,
  VeProgressLinePosition,
  VeProgressLoader,
  VeProgressProps,
} from "../types";

/** The props that have no default. */
type PropWithoutDefault = "progress" | "legend" | "fontSize" | "fontColor" | "legendClass" | "legendFormatter";

/** The props as the root component has them (`$props`): a prop with a default is always set. */
export type RootProps = Readonly<
  Required<Omit<VeProgressProps, PropWithoutDefault>> & Pick<VeProgressProps, PropWithoutDefault>
>;

/** Result of `lineModeParser`. The mode is not validated by the parser, so it stays a `string`. */
export interface ParsedLineMode {
  /** The mode keyword, or `"multiple"` when the component renders several circles. */
  mode: string;
  /** Offset in pixels, `0` when missing or not a number. */
  offset: number;
}

/** Result of `linePositionParser`. The position is not validated by the parser, so it stays a `string`. */
export interface ParsedLinePosition {
  position: string;
  /** Offset in pixels, `0` when missing or not a number. */
  offset: number;
}

/** Result of `animationParser`. The type is not validated by the parser, so it stays a `string`. */
export interface ParsedAnimation {
  type: string;
  /** Milliseconds, never negative. */
  duration: number;
  /** Milliseconds, never negative. */
  delay: number;
}

/** The parts of a `"strict <count> <spacing>"` string. */
export interface ParsedDashParts {
  count: number;
  spacing: number;
}

/** Result of `dashParser`: the `dash` string as it is, or the parts of a `"strict <count> <spacing>"` string. */
export type ParsedDash = string | ParsedDashParts;

/** Result of `dotParser`: the CSS properties of an object dot, with the size in pixels and the colour. */
export interface ParsedDot extends CSSProperties {
  /** Size in pixels. `0` hides the dot. */
  size: number;
  color: string;
}

/** Result of `loaderParser`: the loader options with the gaps filled from the circle. */
export interface ParsedLoader extends Omit<VeProgressLoader, "color" | "line" | "lineMode" | "thickness"> {
  color: string | VeProgressGradient;
  line: LineCap;
  lineMode: ParsedLineMode;
  /** Thickness in pixels. */
  thickness: number;
}

/** What `radius` and `emptyRadius` read. The properties from `index` on are read with several circles only. */
export interface RadiusOptions {
  size: number;
  /** Thicknesses in pixels. */
  thickness: number;
  emptyThickness: number;
  dot: Pick<ParsedDot, "size">;
  lineMode: ParsedLineMode;
  index: number;
  gap?: number | null;
  globalGap: number;
  globalDot: Pick<ParsedDot, "size">;
  globalThickness: number;
  previousCircles: readonly PreviousCircle[];
}

/** What `VueEllipseProgress.vue` lists in `previousCircles` for every circle. */
export interface PreviousCircle {
  /**
   * Taken from the raw options, so it is not necessarily a number for an entry of `data`.
   * The radius calculation falls back to the global gap when it is not a valid number.
   */
  gap: number | null | undefined;
  /** Parsed thickness in pixels. */
  thickness: number;
  dot: ParsedDot;
}

/**
 * The input of `parseOptions`: the props of one circle (the root props, or the root props overridden by one entry
 * of `data`), plus the global values and the circles before this one. The props with a default are required here.
 * Since the root and the container use `useCircle()`, only the test helper calls `parseOptions`.
 *
 * `null`, which the public types allow for `size`, `line` and `gap` because v2 does not throw on it, is not
 * modelled for `size`, `line` and `globalGap`: the code relies on coercion there (`null` counts as `0` in the
 * arithmetic).
 */
export interface RawCircleOptions extends VeProgressProps {
  /** Position of the circle, `0` for the first one. */
  index: number;
  /** `true` when the component renders several circles (entries of `data`). */
  multiple?: boolean;
  /** `dot`, `gap` and `thickness` of the root component, used where an entry does not set them. */
  globalDot: VeProgressDot;
  globalGap: number;
  globalThickness: number | string;
  /** The circles before this one, in order. */
  previousCircles: PreviousCircle[];
  size: number;
  thickness: number | string;
  emptyThickness: number | string;
  line: LineCap;
  color: string | VeProgressGradient;
  emptyColor: string | VeProgressGradient;
  colorFill: string | VeProgressGradient;
  emptyColorFill: string | VeProgressGradient;
  lineMode: VeProgressLineMode;
  linePosition: VeProgressLinePosition;
  emptyLinePosition: VeProgressLinePosition;
  animation: VeProgressAnimation;
  dash: string;
  dot: VeProgressDot;
  loader: VeProgressLoader;
}

/**
 * The options of one circle, read by the circle components and the radius functions. `CircleContainer.vue` builds
 * them from `useCircle()`; `parseOptions` returns the same shape.
 */
export interface ParsedCircleOptions extends Omit<
  RawCircleOptions,
  | "thickness"
  | "emptyThickness"
  | "globalThickness"
  | "dot"
  | "globalDot"
  | "dash"
  | "lineMode"
  | "linePosition"
  | "emptyLinePosition"
  | "animation"
  | "loader"
> {
  /** Thickness in pixels. */
  thickness: number;
  /** Thickness of the empty line in pixels. */
  emptyThickness: number;
  globalThickness: number;
  dot: ParsedDot;
  globalDot: ParsedDot;
  dash: ParsedDash;
  lineMode: ParsedLineMode;
  linePosition: ParsedLinePosition;
  emptyLinePosition: ParsedLinePosition;
  animation: ParsedAnimation;
  loader: ParsedLoader;
  /** The instance uid of `CircleContainer.vue`, missing in the result of `parseOptions`. */
  uid?: number;
}

/**
 * What the loader components receive as `options`: the options of the circle with the parsed loader options on
 * top (`Circle.vue` and `HalfCircle.vue` build it with `{ ...options, ...options.loader }`), so the `color`, `line`,
 * `lineMode` and `thickness` of the loader replace those of the circle. They have the same types in both, so only
 * `opacity` and `duration`, which only the loaders read, are added here. The loader components read them as
 * numbers, as v2 does, but the public type also allows strings.
 *
 * phase 4: give the loaders their own `options` prop, and parse `opacity` and `duration` to numbers.
 */
export type ParsedLoaderOptions = ParsedCircleOptions & {
  opacity?: number;
  duration?: number;
};

/**
 * What the circle mixin reads from the component that uses it: `circumference` is a computed property of four of
 * the five components that use the mixin, and not of the mixin. `CircleDot.vue` has none; it never evaluates the
 * computed properties and methods that read it.
 *
 * phase 4: replace the mixin by a composable that takes the circumference as an argument.
 */
export interface CircleMixinHost {
  circumference: number;
}

/**
 * The `styles` computed property of the circle mixin. The templates of `Circle.vue` and `HalfCircle.vue` read
 * `transitionDuration` and `Circle.vue` reads `animationDuration`, which the mixin never sets: both are always
 * `undefined`.
 *
 * In the two loaders the types of `transition` and `animation-duration` are not true: they override
 * `animationDuration` with a number, so `animation-duration` is that number and `transition` has no unit. The
 * loader templates add the unit themselves.
 *
 * phase 4: drop the two keys together with the reads (changes nothing that is rendered), and give the loaders
 * their own duration instead of the override.
 *
 * This is a type alias, not an interface, so that it is assignable to `CSSProperties` (custom properties).
 */
export type CircleStyles = {
  transition: string;
  strokeDashoffset: number;
  transitionTimingFunction: string;
  transformOrigin: string;
  opacity: number;
  "--ep-circumference": number;
  "--ep-negative-circumference": number;
  "--ep-double-circumference": number;
  "--ep-stroke-offset": number;
  "--ep-loop-stroke-offset": number;
  "--ep-bounce-out-stroke-offset": number;
  "--ep-bounce-in-stroke-offset": number;
  "--ep-reverse-stroke-offset": number;
  "--ep-loading-stroke-offset": number;
  "animation-duration": string;
  transitionDuration?: undefined;
  animationDuration?: undefined;
};
