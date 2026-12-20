# 0011. Hand-written component type, isolated declarations and type tests

- Status: Accepted (owner approval on 2026-12-20)
- Date: 2026-12-20

## Context

[ADR 0004](0004-typescript-7-and-vue-type-checking.md) planned to generate the declarations with `vp pack`
through the native compiler and `@vue/content-mapper`, and left open whether that output is good enough
(roadmap open question). [ADR 0007](0007-minimum-vue-version-and-closed-package.md) supports Vue 3.2 and newer.

Measured on 2026-12-20 in a throwaway copy (Vite+ 1.11.1, TypeScript 7.1.2, `@vue/content-mapper`
4.0.0-alpha.15, the root component and the entry converted to TypeScript). The same consumer project (script
usage, `h()`, `app.use`, three `.vue` files with four deliberate errors) was checked with `vue-tsc` 3.4.3 on
TypeScript 6.0.2, and on Vue 3.5 also with `tsc` 7.1.2 and the content mapper:

| Declarations                                       | Size                 | Vue 3.5 | Vue 3.4                           | Vue 3.2                                     |
| -------------------------------------------------- | -------------------- | ------- | --------------------------------- | ------------------------------------------- |
| Generated from the component (mapper)              | 204.5 kB, 5388 lines | correct | component is `any`, errors missed | component is `any`, three errors in `.d.ts` |
| Hand-written component type, isolated declarations | 3.9 kB, 111 lines    | correct | correct                           | correct (3.2.0, 3.2.47, 3.3.13 too)         |

The generated file has 69 lines with `__VLS_*` helper types, inlines the types of the internal child
components (which would make internals public by accident) and uses `DefineComponent` with the Vue 3.5
parameter list, `SlotsType` and `vue/jsx-runtime`, which older Vue versions do not have. The `vue-tsc`
fallback of ADR 0004 was not measured; it also emits the `DefineComponent` type of the installed Vue version.
The 3.9 kB file is a draft without the JSDoc comments of [ADR 0010](0010-public-type-contract.md).

`vue-router` (5.7.6) solves the same problem with a hand-written constructor interface (`$props`, `$slots`)
for `RouterLink`.

`isolatedDeclarations` cannot be a flag of a type-check configuration here: with the content mapper `tsc`
reports it for the generated code of every `.vue` file, and it excludes `allowJs`. As a build-only setting it
works: `vp pack` with `dts: { tsconfig: "tsconfig.build.json" }` emits the file in under a second without the
type checker, and stops with TS9007 when an export lacks an annotation.

## Decision

1. The public component type is hand-written in the entry (`src/plugin.ts`), in the `vue-router` style:

   ```ts
   interface VeProgressComponent {
     new (): {
       $props: AllowedComponentProps & ComponentCustomProps & VNodeProps & VeProgressProps;
       $slots: VeProgressSlots;
     };
   }
   export const VeProgress: VeProgressComponent = Component as unknown as VeProgressComponent;
   ```

   The declarations import only `App`, `AllowedComponentProps`, `ComponentCustomProps`, `VNodeProps` and
   `CSSProperties` from `vue`, which exist in every Vue 3 version.

2. `dist/veprogress.d.ts` is emitted by `vp pack` from the entry and `src/types.ts` through
   `tsconfig.build.json`, a build-only configuration that switches `isolatedDeclarations` on for these two
   files. Neither the content mapper nor the type checker takes part in producing the published file. This
   replaces point 3 of ADR 0004 and the declaration part of the fallback in its point 2. The mapper stays for
   type checking (points 1 and 2 of ADR 0004).
3. `package.json` gets `"types"` and a `types` condition in `exports`, in the pull request that first emits
   the file (ADR 0003, point 2).
4. Type tests, compiled by `tsc`, with `expectTypeOf` from `vite-plus/test` (no new dependency):
   - Source level, part of `pnpm typecheck`: a guard for the cast in point 1, which the compiler does not
     check. The props of the real component must have the same keys as `VeProgressProps`, and each prop type
     must be assignable in both directions and not `any`.
   - Built declaration, `pnpm test:types`, run after the build like `test:dist`: imports through the package
     name and checks exports, props, slots, `h()`, `app.use` and `app.component`, a `.vue` file with local and
     global usage, and rejected values with `@ts-expect-error`.
5. `@arethetypeswrong/cli` (0.18.6 on npm) checks the packed tarball in CI with `--profile esm-only`, next to
   `publint` (ADR 0003, point 6). One new dev dependency: it verifies that the declarations resolve for ESM
   consumers (`node16` from ESM and `bundler`). The profile ignores the CommonJS rows, which report that the
   package is ESM only (ADR 0003).
6. The types are not tested against several Vue versions in CI (ADR 0009 keeps CI lean). Instead a test of
   the built package asserts that the declaration imports nothing from `vue` beyond the names in point 1.

## Consequences

- The published types are small, readable, free of internal helpers and work from Vue 3.2 to 3.5.
- Declarations no longer depend on an alpha tool, which removes the main risk recorded in ADR 0004.
- The public type is maintained by hand. The guard in point 4 catches a missing, extra or differently typed
  prop. It does not compare slots with the templates; the slot types are covered by the built-declaration
  tests only.
- `build/inline-styles.ts` must skip the declaration chunk: with `dts` on, the bundle has two entry chunks and
  the plugin stops with "expected one entry chunk".
- Template refs see `$props` and `$slots` only. The instance was never public API in v2.
- Consumers need TypeScript 4.5 or newer (template literal types, `type` modifiers in export lists). Tested
  with 6.0 and 7.1.

## Alternatives considered

- Generated declarations from the mapper (ADR 0004, point 3) or from `vue-tsc`: they would need a minimum of
  Vue 3.5 for the types and a post-processing step (see the table for the mapper). Rejected.
- Hand-written `.d.ts` file checked into the repository: no build step, but the value types would exist twice.
  Rejected, `src/types.ts` is used by the sources too.
- Type tests through Vitest's typecheck mode: nicer report, but it has to start `tsc` with content mappers
  itself. Plain `tsc` projects already work. Can be revisited with the `vp check` item in the roadmap.
