// The runtime prop declarations (`src/components/interface.ts`) must agree with the public types
// (`VeProgressProps` in `src/types.ts`). The cast of the component to its public type is not checked by the
// compiler, so this file is the guard (ADR 0011, point 4).
import type { ExtractPublicPropTypes } from "vue";
import { expectTypeOf } from "vite-plus/test";
import props from "@/components/interface";
import type { VeProgressProps } from "@/types";

type Runtime = ExtractPublicPropTypes<typeof props>;
type Contract = VeProgressProps;

// `any` is assignable both ways, so it has to be excluded for every key
type IsAny<T> = 0 extends 1 & T ? true : false;
type Defined<T> = Exclude<T, undefined>;
type Mutual<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;

type MismatchingKeys = {
  [K in keyof Runtime & keyof Contract]-?: IsAny<Runtime[K]> extends true
    ? K
    : Mutual<Defined<Runtime[K]>, Defined<Contract[K]>> extends true
      ? never
      : K;
}[keyof Runtime & keyof Contract];

type MissingInRuntime = Exclude<keyof Contract, keyof Runtime>;
type MissingInContract = Exclude<keyof Runtime, keyof Contract>;

// Whole objects are not compared with `toEqualTypeOf`: it checks identity, which fails for types that agree.
expectTypeOf<MissingInRuntime>().toEqualTypeOf<never>();
expectTypeOf<MissingInContract>().toEqualTypeOf<never>();
expectTypeOf<MismatchingKeys>().toEqualTypeOf<never>();
