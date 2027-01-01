// Internal types: the props of the root, the results of the parsers and what the radius calculation reads. None of
// these are public API (the public types are in `../types.ts`). Types only, this file has no runtime code.
import type { CSSProperties } from "vue";
import type { LineCap, VeProgressLoader, VeProgressProps } from "../types";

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

/** Result of `loaderParser`: the loader options, with line, line mode and thickness filled from the circle. */
export interface ParsedLoader extends Omit<VeProgressLoader, "line" | "lineMode" | "thickness"> {
  /** `null` when neither `loader` nor the circle has one: no `stroke-linecap`. */
  line: LineCap | null;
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
