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

/** Result of `dashParser`: the `dash` string as it is, or the parts of a `"strict <count> <spacing>"` string. */
export type ParsedDash = string | { count: number; spacing: number };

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

/** What `VueEllipseProgress.vue` pushes to `previousCircles` for every parsed circle. */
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
 * The input of `parseOptions`: the props of one circle as `VueEllipseProgress.vue` builds them in
 * `normalizedCircles` (the root props, or the root props overridden by one entry of `data`), plus the global
 * values and the circles before this one. The props with a default are required here.
 *
 * `null`, which the public types allow for `size`, `line` and `gap` because v2 does not throw on it, is not
 * modelled for `size`, `line` and `globalGap`: the code relies on coercion there (`null` counts as `0` in the
 * arithmetic). The root component passes its props across this boundary as they are.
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

/** The output of `parseOptions`: the options of one circle, read by the circle components and the radius functions. */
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
  /** Added by `CircleContainer.vue` (`$.uid`) after parsing, so it is missing in the result of `parseOptions`. */
  uid?: number;
}
