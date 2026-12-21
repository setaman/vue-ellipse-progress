// The props type of the real component (`VueEllipseProgress.vue`) against the public contract. `props.test-d.ts`
// compares the runtime declarations; this file compares what the component exposes to its users in a template or in
// `h()`: the type Vue builds from the declarations, through `defineComponent` and the content mapper.
import type { AllowedComponentProps, ComponentCustomProps, VNodeProps } from "vue";
import { expectTypeOf } from "vite-plus/test";
import VueEllipseProgress from "@/components/VueEllipseProgress.vue";
import type { VeProgressProps } from "@/types";

type Instance = InstanceType<typeof VueEllipseProgress>;
type ComponentProps = Instance["$props"];
type Contract = VeProgressProps;

// Identity, not assignability: `any`, a plain `Object` or an extra optional key are assignable both ways
type Identical<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Defined<T> = Exclude<T, undefined>;

// `$props` carries the global attributes of the element (`class`, `style`, `key`, `ref`, ...) next to the declared
// props, so only the keys of the contract are compared. A prop that is missing in `ComponentProps` is not covered by
// `keyof Contract & keyof ComponentProps`, so the first check below looks for it.
type MismatchingKeys = {
  [K in keyof Contract]-?: K extends keyof ComponentProps
    ? Identical<Defined<ComponentProps[K]>, Defined<Contract[K]>> extends true
      ? never
      : K
    : K;
}[keyof Contract];

// Per-key identity works on `$props`: every one of the 30 props has exactly the type of the contract
expectTypeOf<MismatchingKeys>().toEqualTypeOf<never>();
expectTypeOf<keyof Contract>().toEqualTypeOf<Extract<keyof ComponentProps, keyof Contract>>();

// ... and the component declares no prop that the contract does not have: without the keys Vue adds to every
// component, the keys of `$props` are the keys of the contract
type GlobalKeys = keyof VNodeProps | keyof AllowedComponentProps | keyof ComponentCustomProps;
expectTypeOf<Exclude<keyof ComponentProps, GlobalKeys>>().toEqualTypeOf<keyof Contract>();

// Nothing is required: v2 renders `<ve-progress />`. As in `props.test-d.ts`, this cannot see a `required: true` in
// the declarations as they are written (the object is widened, so `true` is a `boolean` for the type checker)
expectTypeOf<Record<string, never>>().toExtend<ComponentProps>();

// What the contract allows is accepted ...
expectTypeOf<Contract>().toExtend<ComponentProps>();
expectTypeOf<{
  progress: 50;
  size: null;
  line: null;
  gap: null;
  legend: "12,5";
  animation: "rs 700 300";
  lineMode: "in 10";
  color: { colors: [{ color: "red"; offset: 0 }]; radial: true };
  dot: { size: 8; color: "red" };
  data: [{ progress: 10; color: "red" }];
  legendFormatter: (tick: { currentValue: number }) => string;
}>().toExtend<ComponentProps>();

// ... and the declared props reject what the contract rejects
// @ts-expect-error not a number
expectTypeOf<{ progress: "50%" }>().toExtend<ComponentProps>();
// @ts-expect-error not a line cap
expectTypeOf<{ line: "triangle" }>().toExtend<ComponentProps>();
// @ts-expect-error not an animation type
expectTypeOf<{ animation: "wobble" }>().toExtend<ComponentProps>();
// @ts-expect-error `null` is not allowed for `color`
expectTypeOf<{ color: null }>().toExtend<ComponentProps>();
// @ts-expect-error `half` is a boolean
expectTypeOf<{ half: "yes" }>().toExtend<ComponentProps>();
// @ts-expect-error `data` takes circles, not numbers
expectTypeOf<{ data: number[] }>().toExtend<ComponentProps>();
