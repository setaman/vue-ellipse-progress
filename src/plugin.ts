import type { AllowedComponentProps, App, ComponentCustomProps, VNodeProps } from "vue";
import Component from "./components/VueEllipseProgress.vue";
import type { VeProgressProps, VeProgressSlots } from "./types";

// The public type of the component is written by hand and not taken from the `.vue` file, so that the published
// declaration is small and works on every supported Vue version (docs/adr/0011). `tests/types/component.test-d.ts`
// checks that the props of the real component agree with it. It is a type alias and not an interface on purpose:
// the name is not exported, and an application that emits declarations can only write out an alias (TS4023).
type VeProgressComponent = {
  new (): {
    $props: AllowedComponentProps & ComponentCustomProps & VNodeProps & VeProgressProps;
    $slots: VeProgressSlots;
  };
};

/** The `ve-progress` component, for local registration or `h()`. */
export const VeProgress: VeProgressComponent = Component as unknown as VeProgressComponent;

/** Registers the component globally: `app.use(veProgress)`, or `app.use(veProgress, "my-name")` for another name. */
export const install: (app: App, name?: string) => App = (app, name = "ve-progress") => app.component(name, VeProgress);
export default install;

export type {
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
} from "./types";

// Types `<ve-progress>` and `<VeProgress>` in the templates of an application that registers the component
// globally under its default name. With another name the application adds its own line (see the README).
declare module "vue" {
  interface GlobalComponents {
    VeProgress: typeof VeProgress;
  }
}
