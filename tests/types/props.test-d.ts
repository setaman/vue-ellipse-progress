// The runtime prop declarations (`src/components/interface.ts`) must agree with the public types
// (`VeProgressProps` in `src/types.ts`). The cast of the component to its public type is not checked by the
// compiler, so this file is the guard (ADR 0011, point 4).
import type { ExtractPublicPropTypes } from "vue";
import { expectTypeOf } from "vite-plus/test";
import props from "@/components/interface";
import type { VeProgressProps } from "@/types";

type Runtime = ExtractPublicPropTypes<typeof props>;
type Contract = VeProgressProps;

// Identity, not assignability: `any`, a plain `Object` or an extra optional key are assignable both ways
type Identical<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Defined<T> = Exclude<T, undefined>;
type OptionalKeys<T> = { [K in keyof T]-?: object extends Pick<T, K> ? K : never }[keyof T];

// Whole objects are not compared: an interface and the mapped type that Vue derives are never identical. Each
// prop type is.
type MismatchingKeys = {
  [K in keyof Runtime & keyof Contract]-?: Identical<Defined<Runtime[K]>, Defined<Contract[K]>> extends true
    ? never
    : K;
}[keyof Runtime & keyof Contract];

expectTypeOf<Exclude<keyof Contract, keyof Runtime>>().toEqualTypeOf<never>();
expectTypeOf<Exclude<keyof Runtime, keyof Contract>>().toEqualTypeOf<never>();
expectTypeOf<MismatchingKeys>().toEqualTypeOf<never>();
// Every prop is optional in the contract (`progress` is optional in v2, see the `require` typo in `interface.ts`).
// The runtime side cannot be checked for this: Vue reads `required: true` only from a literal type, and the
// declarations are a plain object, so every prop is optional in `Runtime` whatever `required` says.
expectTypeOf<OptionalKeys<Contract>>().toEqualTypeOf<keyof Contract>();

// `null` is accepted for exactly the props that v2 handles without a warning or an error (ADR 0010)
type NullableKeys = { [K in keyof Contract]-?: null extends Contract[K] ? K : never }[keyof Contract];
expectTypeOf<NullableKeys>().toEqualTypeOf<
  | "progress"
  | "legend"
  | "angle"
  | "fontSize"
  | "fontColor"
  | "legendClass"
  | "legendFormatter"
  | "size"
  | "gap"
  | "line"
  | "hideLegend"
  | "noData"
  | "half"
  | "determinate"
  | "reverse"
>();
