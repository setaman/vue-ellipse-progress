import { computed } from "vue";
import type { CSSProperties } from "vue";
import type { VeProgressGradient, VeProgressLoader } from "@/types";
import { isValidNumber } from "@/utils";
import type { ParsedLineMode, ParsedLoader, PreviousCircle, RadiusOptions, RootProps } from "../internal";
import {
  animationParser,
  calcThickness,
  dashParser,
  dotParser,
  lineModeParser,
  linePositionParser,
  loaderParser,
} from "../optionsParser";
import {
  emptyRadius as calcEmptyRadius,
  fillRadius as calcFillRadius,
  radius as calcRadius,
} from "./radiusCalculation";
import { isSamePreviousCircles, shallowEqual, stableComputed } from "../stableComputed";
import type { CircleProps } from "./useCircleProps";

/** The props of `CircleContainer`. `previousCircles` may list every circle, only those before `index` are used. */
export interface ContainerProps {
  rootProps: RootProps;
  index: number;
  previousCircles: readonly PreviousCircle[];
}

/** The loader options that are not props of a circle (`opacity`, `duration`), taken from the public types. */
type LoaderOnlyOption = Exclude<keyof VeProgressLoader, keyof CircleProps>;

const isGradient = (color: unknown): boolean => Array.isArray((color as VeProgressGradient).colors);

/** The stroke dash offset that shows `progress` percent of a path of the length `pathLength`. */
export const calculateProgressOffset = (progress: number, pathLength: number): number => {
  const offset = pathLength - (progress / 100) * pathLength;
  if (Math.abs(pathLength - offset) < 1) return pathLength - 0.5;
  return offset;
};

// the parser returns a new `lineMode` object on every call
const isSameLoader = (a: ParsedLoader, b: ParsedLoader): boolean =>
  shallowEqual(a.lineMode, b.lineMode) && shallowEqual({ ...a, lineMode: undefined }, { ...b, lineMode: undefined });

/**
 * The parsed and derived values of one circle. Every value is a `computed` that reads only what it needs, so
 * nothing is calculated before it is read. `uid` makes the gradient ids of this circle unique.
 */
export function useCircle(circleProps: CircleProps, container: ContainerProps, uid: number) {
  // several circles
  const multiple = computed(() => container.rootProps.data.length > 1);
  const previousCircles = stableComputed(
    () => container.previousCircles.slice(0, container.index),
    isSamePreviousCircles,
  );

  // passed through to the templates
  // for the arithmetic, where a `size` of `null` counts as `0`. The `<svg>` gets the prop as passed
  const size = computed(() => Number(circleProps.size));
  // `null` and `undefined` both write no `stroke-linecap`
  const line = computed(() => circleProps.line ?? undefined);
  const half = computed(() => circleProps.half);
  const loading = computed(() => circleProps.loading);
  const reverse = computed(() => circleProps.reverse);

  // parse
  const thickness = computed(() => calcThickness(circleProps.thickness, size.value));
  // with several circles the empty line is as thick as the progress line, an entry's `emptyThickness` is ignored
  const emptyThickness = computed(() => {
    if (!multiple.value) return calcThickness(circleProps.emptyThickness, size.value);
    return calcThickness(
      isValidNumber(circleProps.thickness) ? circleProps.thickness : container.rootProps.thickness,
      size.value,
    );
  });
  const globalThickness = computed(() => calcThickness(container.rootProps.thickness, size.value));
  const globalGap = computed(() => container.rootProps.gap);
  const dot = stableComputed(() => dotParser(circleProps.dot, size.value));
  const globalDot = stableComputed(() => dotParser(container.rootProps.dot, size.value));
  const dash = stableComputed(() => dashParser(circleProps.dash));
  // with several circles the line mode is always `multiple`
  const lineMode = stableComputed(() => lineModeParser(circleProps.lineMode, multiple.value));
  const linePosition = stableComputed(() => linePositionParser(circleProps.linePosition));
  const emptyLinePosition = stableComputed(() => linePositionParser(circleProps.emptyLinePosition));
  const animation = stableComputed(() => animationParser(circleProps.animation));
  // without the circle's colour: a colour change must not parse the loader options again
  const loader = stableComputed(
    () =>
      loaderParser(circleProps.loader, {
        // as passed: the slot hands out the parsed `loader`
        line: circleProps.line,
        lineMode: circleProps.lineMode,
        multiple: multiple.value,
        thickness: circleProps.thickness,
        size: size.value,
      }),
    isSameLoader,
  );
  // parsed also when typed as a number: a string from a JavaScript application counts
  const progress = computed(() => parseFloat(String(circleProps.progress || 0)));
  // a string may carry a unit (`"45deg"`), and the dot adds to the angle, so it has to be a number
  const angle = computed(() => (isValidNumber(circleProps.angle) ? parseFloat(String(circleProps.angle)) : -90));

  // geometry
  const radiusOptions = (lineThickness: number, mode: ParsedLineMode): RadiusOptions => ({
    size: size.value,
    thickness: lineThickness,
    emptyThickness: emptyThickness.value,
    dot: dot.value,
    lineMode: mode,
    index: container.index,
    gap: circleProps.gap,
    // a `gap` of `null` adds nothing
    globalGap: globalGap.value ?? 0,
    globalDot: globalDot.value,
    globalThickness: globalThickness.value,
    previousCircles: previousCircles.value,
  });

  const radius = computed(() => calcRadius(radiusOptions(thickness.value, lineMode.value)));
  const emptyRadius = computed(() => calcEmptyRadius(radiusOptions(thickness.value, lineMode.value)));
  const fillRadius = computed(() => calcFillRadius(linePosition.value, thickness.value, radius.value));
  const emptyFillRadius = computed(() =>
    calcFillRadius(emptyLinePosition.value, emptyThickness.value, emptyRadius.value),
  );
  const position = computed(() => size.value / 2);
  const circumference = computed(() => (half.value ? (radius.value * 2 * Math.PI) / 2 : radius.value * 2 * Math.PI));
  const halfCirclePath = (pathRadius: number): string =>
    ` M ${size.value / 2 - pathRadius}, ${size.value / 2} a ${pathRadius},${pathRadius} 0 1,1 ${pathRadius * 2},0`;
  const path = computed(() => halfCirclePath(radius.value));
  const fillPath = computed(() => halfCirclePath(fillRadius.value));
  const emptyPath = computed(() => halfCirclePath(emptyRadius.value));
  const emptyFillPath = computed(() => halfCirclePath(emptyFillRadius.value));

  // state that follows from the props
  const dataIsAvailable = computed(() => isValidNumber(progress.value) && !circleProps.noData);
  // the progress is drawn once the component is also initialised, which is not a prop
  const isProgressShown = computed(() => !circleProps.loading && dataIsAvailable.value);
  const isLoading = computed(() => (circleProps.determinate || circleProps.loading) && dataIsAvailable.value);

  // stroke offsets and styles
  const progressOffset = computed(() => calculateProgressOffset(progress.value, circumference.value));
  // the `--ep-*` properties of the progress line, in the order of the style attribute
  const customProperties = computed(() => ({
    "--ep-circumference": circumference.value,
    "--ep-negative-circumference": circumference.value * -1,
    "--ep-double-circumference": circumference.value * 2,
    "--ep-stroke-offset": progressOffset.value,
    "--ep-loop-stroke-offset": circumference.value * -1 - (circumference.value - progressOffset.value),
    "--ep-bounce-out-stroke-offset": progressOffset.value < 100 ? 0 : progressOffset.value - 100,
    "--ep-bounce-in-stroke-offset":
      circumference.value - progressOffset.value < 100 ? progressOffset.value : progressOffset.value + 100,
    "--ep-reverse-stroke-offset": circumference.value * 2 + progressOffset.value,
    "--ep-loading-stroke-offset": circumference.value * 0.2,
  }));
  const animationDuration = computed(() => `${animation.value.duration}ms`);
  const emptyDasharray = computed(() => {
    const parts = dash.value;
    if (typeof parts === "string") return parts;
    // a strict dash without a count or a spacing has no dashes
    if (!parts.count || !parts.spacing) return undefined;
    const dashPercent = (1 - parts.spacing) / parts.count;
    const spacingPercent = parts.spacing / parts.count;
    // the line break and the spaces are part of the attribute as v2 renders it
    return `${2 * Math.PI * emptyRadius.value * dashPercent},
              ${2 * Math.PI * emptyRadius.value * spacingPercent}`.trim();
  });

  // paints and gradients
  const isColorGradient = computed(() => isGradient(circleProps.color));
  const isColorFillGradient = computed(() => isGradient(circleProps.colorFill));
  const isEmptyColorGradient = computed(() => isGradient(circleProps.emptyColor));
  const isEmptyColorFillGradient = computed(() => isGradient(circleProps.emptyColorFill));
  const color = computed(() =>
    isColorGradient.value ? `url(#ep-progress-gradient-${uid})` : (circleProps.color as string),
  );
  const emptyColor = computed(() =>
    isEmptyColorGradient.value ? `url(#ep-empty-gradient-${uid})` : (circleProps.emptyColor as string),
  );
  const colorFill = computed(() =>
    isColorFillGradient.value ? `url(#ep-progress-fill-gradient-${uid})` : (circleProps.colorFill as string),
  );
  const emptyColorFill = computed(() =>
    isEmptyColorFillGradient.value ? `url(#ep-empty-fill-gradient-${uid})` : (circleProps.emptyColorFill as string),
  );

  const hasColorFill = computed(() => circleProps.colorFill !== "transparent");
  const hasEmptyColorFill = computed(() => circleProps.emptyColorFill !== "transparent");

  // dot
  const dotContainerSize = computed(() => radius.value * 2 + dot.value.size);
  const dotContainerFullRotationDeg = computed(() => (half.value ? 180 : 360));
  const dotStart = computed(() => (half.value ? angle.value - 90 : angle.value + 90));
  const dotEnd = computed(() => {
    const value = half.value && progress.value < 0 ? progress.value - 100 : progress.value;
    return dotStart.value + (value * dotContainerFullRotationDeg.value) / 100;
  });
  const dotContainerAnimationStyle = stableComputed((): Record<string, string | number> | undefined => {
    const { type, duration } = animation.value;
    if (type === "loop") {
      return {
        opacity: half.value ? 0 : 1,
        "--ep-dot-loop-end": `${dotStart.value + dotContainerFullRotationDeg.value + dotEnd.value}deg`,
      };
    }
    if (type === "bounce") {
      return { opacity: 0, "animation-duration": `${duration + (duration * 10) / 100}ms` };
    }
    return undefined;
  });
  const dotStyle = stableComputed((): CSSProperties => ({
    borderRadius: `${dot.value.size / 2}px`,
    width: `${dot.value.size}px`,
    backgroundColor: dot.value.color,
    ...dot.value,
    transitionDuration: isProgressShown.value ? animationDuration.value : "0s",
    height: `${dot.value.size}px`,
  }));

  // loader
  const loaderRadius = computed(() => calcRadius(radiusOptions(loader.value.thickness, loader.value.lineMode)));
  const loaderPosition = computed(() => (half.value ? size.value / 2 - loaderRadius.value : size.value / 2));
  const loaderCircumference = computed(() =>
    half.value ? (loaderRadius.value * 2 * Math.PI) / 2 : loaderRadius.value * 2 * Math.PI,
  );
  const loaderPath = computed(() => halfCirclePath(loaderRadius.value));
  // the colour of the loader, that of the circle where `loader` has none
  const loaderColorOption = computed(() => circleProps.loader.color || circleProps.color);
  const isLoaderColorGradient = computed(() => isGradient(loaderColorOption.value));
  const loaderColor = computed(() =>
    isLoaderColorGradient.value ? `url(#ep-loader-gradient-${uid})` : (loaderColorOption.value as string),
  );
  // v2 hands the loader the circle's options with the loader options on top. So where `loader` has no such key,
  // the key of a `data` entry applies, also for the loader options that are not props
  const loaderOption = <Key extends LoaderOnlyOption>(key: Key): VeProgressLoader[Key] =>
    key in circleProps.loader
      ? circleProps.loader[key]
      : (circleProps as CircleProps & Pick<VeProgressLoader, LoaderOnlyOption>)[key];
  // `Number` and not `parseFloat`: a value with a unit, such as `"50%"`, is not valid and gives the default
  const loaderOpacity = computed(() => {
    const value = loaderOption("opacity");
    // `0` is an opacity, an empty string is not set
    return (value || value === 0) && Number(value) >= 0 ? Number(value) : 0.55;
  });
  const loaderDuration = computed(() => {
    const value = loaderOption("duration");
    // a duration of `0` is not set (ADR 0016, point 6)
    return value && Number(value) >= 0 ? Number(value) : 1000;
  });
  const loaderAnimationDuration = computed(() =>
    half.value ? `${loaderDuration.value}ms` : `${loaderDuration.value * 2}ms, ${loaderDuration.value}ms`,
  );

  // The options object of v2, which the `circle-progress` slot hands out (ADR 0016, point 2). It reads every prop
  // of the circle.
  const slotOptions = computed(() => ({
    index: container.index,
    ...circleProps,
    // the spread has it, but its type does not say so: `progress` has no default
    progress: circleProps.progress,
    ...(multiple.value && { multiple: true, data: undefined }),
    globalDot: globalDot.value,
    globalGap: globalGap.value,
    globalThickness: globalThickness.value,
    previousCircles: previousCircles.value,
    thickness: thickness.value,
    emptyThickness: emptyThickness.value,
    dot: dot.value,
    dash: dash.value,
    lineMode: lineMode.value,
    linePosition: linePosition.value,
    emptyLinePosition: emptyLinePosition.value,
    animation: animation.value,
    loader: { ...loader.value, color: loaderColorOption.value },
    uid,
  }));

  return {
    // several circles
    multiple,
    previousCircles,
    globalThickness,
    globalGap,
    globalDot,
    // passed through to the templates
    size,
    line,
    half,
    loading,
    reverse,
    // parse
    thickness,
    emptyThickness,
    dot,
    dash,
    lineMode,
    linePosition,
    emptyLinePosition,
    animation,
    loader,
    progress,
    angle,
    // geometry
    radius,
    emptyRadius,
    fillRadius,
    emptyFillRadius,
    position,
    circumference,
    path,
    fillPath,
    emptyPath,
    emptyFillPath,
    // state that follows from the props
    dataIsAvailable,
    isProgressShown,
    isLoading,
    // stroke offsets and styles
    progressOffset,
    customProperties,
    animationDuration,
    emptyDasharray,
    // paints and gradients
    isColorGradient,
    isColorFillGradient,
    isEmptyColorGradient,
    isEmptyColorFillGradient,
    color,
    emptyColor,
    colorFill,
    emptyColorFill,
    hasColorFill,
    hasEmptyColorFill,
    // dot
    dotContainerSize,
    dotContainerFullRotationDeg,
    dotStart,
    dotEnd,
    dotContainerAnimationStyle,
    dotStyle,
    // loader
    loaderRadius,
    loaderPosition,
    loaderCircumference,
    loaderPath,
    loaderColorOption,
    isLoaderColorGradient,
    loaderColor,
    loaderOpacity,
    loaderDuration,
    loaderAnimationDuration,
    // the `circle-progress` slot
    slotOptions,
  };
}

/**
 * What `useCircle()` returns: an object of computed refs. `CircleContainer` creates it once per circle and never
 * replaces it, so a child or a composable can keep the object and read `circle.x.value`.
 */
export type UseCircleReturn = ReturnType<typeof useCircle>;
