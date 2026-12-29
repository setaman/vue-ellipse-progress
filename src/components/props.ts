import type { VeProgressProps } from "../types";

/** The defaults of the props of the root component. An object or array default is a function, as Vue wants it. */
export const propDefaults = {
  data: () => [],
  size: 200,
  thickness: "5%",
  emptyThickness: "5%",
  line: "round",
  lineMode: "center",
  linePosition: "center",
  emptyLinePosition: "center",
  color: "#3f79ff",
  emptyColor: "#e6e9f0",
  colorFill: "transparent",
  emptyColorFill: "transparent",
  animation: "default 1000 400",
  hideLegend: false,
  angle: -90,
  loading: false,
  noData: false,
  dash: "",
  half: false,
  gap: 0,
  determinate: false,
  dot: 0,
  reverse: false,
  loader: () => ({}),
} as const;

type DefaultedProp = keyof typeof propDefaults;

/** The props as the root component has them: a prop with a default is always set. */
export type RootProps = Readonly<Omit<VeProgressProps, DefaultedProp> & Required<Pick<VeProgressProps, DefaultedProp>>>;
