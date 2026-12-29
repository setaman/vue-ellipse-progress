import type { CSSProperties } from "vue";
import { getNumberIfValid, isValidNumber } from "@/utils";
import type { VeProgressDot, VeProgressLoader } from "../types";
import type {
  ParsedAnimation,
  ParsedCircleOptions,
  ParsedDash,
  ParsedDot,
  ParsedLineMode,
  ParsedLinePosition,
  ParsedLoader,
  RawCircleOptions,
} from "./internal";

export const lineModeParser = (lineMode: string, multiple?: boolean): ParsedLineMode => {
  const lineModeConfig = lineMode.trim().split(" ");
  const mode = multiple ? "multiple" : lineModeConfig[0];
  return {
    mode,
    offset: getNumberIfValid(lineModeConfig[1]) || 0,
  };
};

export const animationParser = (animation: string): ParsedAnimation => {
  const animationConfig = animation.trim().split(" ");
  const duration = isValidNumber(animationConfig[1]) ? parseFloat(animationConfig[1]) : 1000;
  const delay = isValidNumber(animationConfig[2]) ? parseFloat(animationConfig[2]) : 400;
  return {
    type: animationConfig[0],
    duration: duration >= 0 ? duration : 0,
    delay: delay >= 0 ? delay : 0,
  };
};

export const dashParser = (dash: string): ParsedDash => {
  const dashConfig = dash.trim().split(" ");
  const isStrict = dashConfig[0] === "strict";
  if (!isStrict) {
    return dash;
  }
  return {
    count: parseInt(dashConfig[1], 10),
    spacing: parseFloat(dashConfig[2]),
  };
};

export const dotParser = (dot: VeProgressDot, circleSize: number): ParsedDot => {
  let dotSize: number | string = 0;
  let dotColor = "white";
  let styles: CSSProperties = {};
  if (typeof dot !== "object") {
    const dotConfig = dot.toString().trim().split(" ");
    dotSize = isValidNumber(dotConfig[0]) ? dotConfig[0] : 0;
    dotColor = dotConfig[1] || "white";
  } else {
    dotSize = dot.size || 0;
    styles = dot;
  }
  return {
    ...styles,
    size: calcThickness(dotSize, circleSize),
    color: dotColor,
  };
};

export const calcThickness = (thickness: number | string, circleSize: number): number => {
  // `parseFloat` coerces a number to a string
  const value = parseFloat(thickness as string);
  return thickness.toString().includes("%") ? (value * circleSize) / 100 : value;
};

export const linePositionParser = (linePosition: string): ParsedLinePosition => {
  const [position, offset] = linePosition.toString().split(" ");
  return {
    position,
    offset: parseFloat(offset) || 0,
  };
};

export const loaderParser = (
  loader: VeProgressLoader,
  options: Pick<RawCircleOptions, "color" | "line" | "lineMode" | "multiple" | "thickness" | "size">,
): ParsedLoader => ({
  ...loader,
  color: loader.color || options.color,
  line: loader.line || options.line,
  lineMode: lineModeParser(loader.lineMode || options.lineMode, options.multiple),
  thickness: calcThickness(loader.thickness || options.thickness, options.size),
});

export const parseOptions = (options: RawCircleOptions): ParsedCircleOptions => ({
  ...options,
  thickness: calcThickness(options.thickness, options.size),
  emptyThickness: calcThickness(options.emptyThickness, options.size),
  globalThickness: calcThickness(options.globalThickness, options.size),
  dot: dotParser(options.dot, options.size),
  globalDot: dotParser(options.globalDot, options.size),
  dash: dashParser(options.dash),
  lineMode: lineModeParser(options.lineMode, options.multiple),
  linePosition: linePositionParser(options.linePosition),
  emptyLinePosition: linePositionParser(options.emptyLinePosition),
  animation: animationParser(options.animation),
  loader: loaderParser(options.loader, options),
});
