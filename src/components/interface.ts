import type { PropType } from "vue";
import { isValidNumber } from "@/utils";
import { animationTypes, lineCaps, lineModes, linePositions } from "@/keywords";
import type {
  LineCap,
  VeProgressAnimation,
  VeProgressCounterTick,
  VeProgressData,
  VeProgressDot,
  VeProgressGradient,
  VeProgressLineMode,
  VeProgressLinePosition,
  VeProgressLoader,
} from "@/types";

// Validators get whatever the user passed, so their parameter is `unknown` and the casts say what the code assumes.

// The validator returns the string itself for a string value (truthy, so valid), not a boolean. Vue types a
// validator as returning `boolean`, and a wider return type makes `ExtractPublicPropTypes` drop the whole prop.
const colorConfig = (defaultColor = "transparent") => ({
  type: [String, Object] as PropType<string | VeProgressGradient>,
  required: false,
  default: defaultColor,
  validator: (value: unknown): boolean => {
    if (typeof value === "string") {
      // phase 4: return a boolean
      return value as unknown as boolean;
    }
    if (typeof value === "object" && (value as VeProgressGradient).colors) {
      return (value as VeProgressGradient).colors.every((config) => config.color && config.offset);
    }
    return false;
  },
});

const validateLoaderProps = (loaderOptions: Record<string, unknown>): boolean =>
  Object.keys(loaderOptions).every((option) => {
    if (["opacity", "duration"].includes(option)) {
      return isValidNumber(loaderOptions[option]) && (loaderOptions[option] as number) >= 0;
    }
    // Looks up the validator of the prop with the same name, `options` is declared below. Not every prop has a
    // validator (`data`), which would throw here, as it did in v2.
    // phase 4: validate the loader options without the untyped lookup
    return (options as unknown as Record<string, { validator(value: unknown): unknown }>)[option].validator(
      loaderOptions[option],
    );
  });

const linePosition = {
  type: String as PropType<VeProgressLinePosition>,
  required: false,
  default: "center",
  validator: (value: unknown): boolean => {
    const [position, offset] = (value as string).toString().split(" ");
    const isValidOffset = offset ? !Number.isNaN(parseFloat(offset)) : true;
    return (linePositions as readonly string[]).includes(position) && isValidOffset;
  },
};

const options = {
  data: {
    type: Array as PropType<readonly VeProgressData[]>,
    required: false,
    default: () => [],
  },
  progress: {
    type: Number as PropType<number | null>,
    require: true,
    validator: (val: unknown): boolean => (val as number) >= -100 && (val as number) <= 100,
  },
  legend: {
    type: [Number, String] as PropType<number | string | null>,
    required: false,
    validator: (value: unknown): boolean =>
      !Number.isNaN(parseFloat((value as number | string).toString().replace(",", "."))),
  },
  size: {
    type: Number as PropType<number | null>,
    required: false,
    default: 200,
    validator: (value: unknown): boolean => (value as number) >= 0,
  },
  thickness: {
    type: [Number, String] as PropType<number | string>,
    required: false,
    default: "5%",
    validator: (value: unknown): boolean => parseFloat(value as string) >= 0,
  },
  emptyThickness: {
    type: [Number, String] as PropType<number | string>,
    required: false,
    default: "5%",
    validator: (value: unknown): boolean => parseFloat(value as string) >= 0,
  },
  line: {
    type: String as PropType<LineCap | null>,
    required: false,
    default: "round",
    validator: (value: unknown): boolean => (lineCaps as readonly string[]).includes(value as string),
  },
  lineMode: {
    type: String as PropType<VeProgressLineMode>,
    required: false,
    default: "center",
    validator: (value: unknown): boolean => {
      const lineModeConfig = (value as string).split(" ");
      const isValidType = (lineModes as readonly string[]).includes(lineModeConfig[0]);
      const isValidOffset = lineModeConfig[1] ? !Number.isNaN(parseFloat(lineModeConfig[1])) : true;

      return isValidType && isValidOffset;
    },
  },
  linePosition,
  emptyLinePosition: linePosition,
  color: colorConfig("#3f79ff"),
  emptyColor: colorConfig("#e6e9f0"),
  colorFill: colorConfig(),
  emptyColorFill: colorConfig(),
  fontSize: {
    type: String as PropType<string | null>,
    required: false,
  },
  fontColor: {
    type: String as PropType<string | null>,
    required: false,
  },
  animation: {
    type: String as PropType<VeProgressAnimation>,
    required: false,
    default: "default 1000 400",
    validator: (value: unknown): boolean => {
      const config = (value as string).split(" ");
      const isValidType = animationTypes.some((val) => val === config[0]);
      const isValidDuration = config[1] ? parseFloat(config[1]) >= 0 : true;
      const isValidDelay = config[2] ? parseFloat(config[2]) >= 0 : true;
      return isValidType && isValidDuration && isValidDelay;
    },
  },
  hideLegend: {
    type: Boolean as PropType<boolean | null>,
    required: false,
    default: false,
  },
  legendClass: {
    type: String as PropType<string | null>,
    required: false,
  },
  angle: {
    type: [String, Number] as PropType<number | string | null>,
    required: false,
    default: -90,
  },
  loading: {
    type: Boolean,
    required: false,
    default: false,
  },
  noData: {
    type: Boolean as PropType<boolean | null>,
    required: false,
    default: false,
  },
  dash: {
    type: String,
    required: false,
    default: "",
    validator: (value: unknown): boolean => {
      if ((value as string).startsWith("strict")) {
        const config = (value as string).split(" ");
        return parseFloat(config[1]) >= 0 && parseFloat(config[2]) >= 0;
      }
      return true;
    },
  },
  half: {
    type: Boolean as PropType<boolean | null>,
    required: false,
    default: false,
  },
  gap: {
    type: Number as PropType<number | null>,
    required: false,
    default: 0,
    validator: (val: unknown): boolean => !Number.isNaN(parseInt(val as string, 10)),
  },
  determinate: {
    type: Boolean as PropType<boolean | null>,
    required: false,
    default: false,
  },
  dot: {
    type: [String, Number, Object] as PropType<VeProgressDot>,
    required: false,
    default: 0,
    validator: (value: unknown): boolean => {
      if (typeof value === "object") {
        if ((value as { size?: string }).size !== undefined) {
          return !Number.isNaN(parseFloat((value as { size: string }).size));
        }
        return false;
      }
      return !Number.isNaN(parseFloat(value as string));
    },
  },
  reverse: {
    type: Boolean as PropType<boolean | null>,
    required: false,
    default: false,
  },
  legendFormatter: {
    type: Function as PropType<((counterTick: VeProgressCounterTick) => unknown) | null>,
    required: false,
  },
  loader: {
    type: Object as PropType<VeProgressLoader>,
    required: false,
    default: () => ({}),
    validator: (value: unknown): boolean => {
      const propsAllowed = Object.keys(value as object).every((prop) =>
        ["thickness", "color", "lineMode", "line", "opacity", "duration"].includes(prop),
      );
      if (propsAllowed) {
        return validateLoaderProps(value as Record<string, unknown>);
      }
      return false;
    },
  },
};

export default options;
