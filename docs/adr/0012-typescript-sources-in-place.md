# 0012. Convert the sources to TypeScript in place and keep the runtime prop declarations

- Status: Accepted (owner approval on 2026-12-20)
- Date: 2026-12-20

## Context

The sources are JavaScript with the Options API: 10 components, a mixin shared by five of them, and four plain
modules (about 2,000 lines without the playground). Phase 4 redesigns props and reactivity on the Composition
API. Two questions were open: how far phase 3 converts code that phase 4 rewrites, and whether typed props
replace the runtime prop declarations (roadmap open question: type-only `defineProps` drops the validators and
their development warnings).

Measured on 2026-12-20 in a throwaway copy: renaming the four modules and the mixin to `.ts` and wrapping every
component in `defineComponent` with `lang="ts"`, with no other change, leaves 71 errors under `strict` (42 of
them missing parameter types), and all 459 unit tests pass. `defineComponent` types the mixin. The built file
changes slightly (55,883 against 55,804 bytes in the copy that converted only the root component and the
entry), among other things because the template compiler binds names differently once the script is wrapped.

`@vue/compiler-sfc` 3.5 cannot resolve imported types in `defineProps<T>()` with TypeScript 7 without a
workaround (ADR 0004).

## Decision

1. Phase 3 converts every file in `src` that ships to strict TypeScript without restructuring it: same files,
   same components, Options API and the mixin through `defineComponent`. Behaviour does not change: a fix for
   the type checker is an annotation or a cast, never a different runtime expression. The unit tests are not
   edited. Each pull request reports the size of the built file.
2. The runtime prop declarations stay (`type`, `default`, `validator` per prop, in `interface.ts`), with
   `PropType` annotations taken from `src/types.ts` ([ADR 0010](0010-public-type-contract.md)). Validators and
   their warnings behave as in v2. Type-only `defineProps` is not used in this phase.
3. Internal data gets named types where phase 4 needs them anyway: the parsed options object, the parser
   results and the radius functions. Where the v2 structure cannot be typed without restructuring (the mixin
   reading `circumference` from its consumers, the two shapes of `options` in the loaders), a marked escape
   (`// phase 4:` comment with a cast) is used and counted in the phase report.
4. Type-check configurations, all run by `pnpm typecheck`:
   - `tsconfig.json`: the library sources. `strict`, `lib` `ES2016` and `DOM`, no Node types (closes the
     phase 2 finding that the Node types let ES2020 APIs through). `allowJs` goes when the last source file
     is converted.
   - `tsconfig.node.json`: `vite.config.ts`, `build/` and `tests/helper.js`, with the Node types.
   - `tests/types/tsconfig.json`: the source-level type tests. The tests of the built declaration have their
     own configuration and run after the build as `pnpm test:types` (ADR 0011).

   `tsconfig.build.json` is used by `vp pack` only
   ([ADR 0011](0011-hand-written-component-type-and-declarations.md)).

5. The unit tests stay JavaScript in phase 3. They are the safety net for the conversion and import the
   sources without file extensions, so they run unchanged. They are converted when they are modernised
   (ADR 0008 finding). The playground (`src/App.vue`, `src/main.js`) is converted last and only as far as the
   type check needs.

## Consequences

- Phase 4 refactors under type-checked templates and typed internal data instead of typing and restructuring
  at once.
- Some typing work on the mixin is thrown away in phase 4. The measurement above puts it at a few dozen
  annotations.
- "Strict TypeScript everywhere" holds for the shipped code at the end of phase 3, with the listed escapes,
  and without them at the end of phase 4.
- This is a decision for phase 3 only. Phase 4 moves the components to `<script setup>` and the Composition
  API. `defineProps` also takes the runtime declarations, so the validators can stay; replacing them with
  type-only props needs another way to keep their warnings, or an approved break.

## Alternatives considered

- Type only the public surface now and leave the components in JavaScript until phase 4 rewrites them: least
  work, but phase 4 would then change structure and language in the same pull requests, and the guard of
  ADR 0011 could not see the real component's props. Rejected.
- Rewrite to `<script setup lang="ts">` and composables now: that is the phase 4 redesign. Rejected, phases
  are not mixed.
- Type-only `defineProps<VeProgressProps>()` with hand-written validation: changes when and how warnings
  appear and depends on the compiler workaround. Rejected for phase 3.
