# 0013. Components on `<script setup>` and composables, within the Vue 3.2 API

- Status: Accepted (owner approval on 2026-12-23)
- Date: 2026-12-22

## Context

The ten components are Options API in `<script lang="ts">`. Five of them share `circleMixin.ts`, which reads
`circumference` from whichever component uses it, is instantiated up to three times per circle (circle, dot,
loader) and computes the same radius in each. The sources carry 12 `// phase 4:` markers for places that the v2
structure cannot type honestly. ADR 0012 already said that phase 4 moves to `<script setup>` and keeps the runtime
prop declarations.

The peer range is `vue ^3.2.0` (ADR 0007), so the built file has to run on Vue 3.2. Checked on 2026-12-22:

- npm: `vue` 3.5.48 is `latest`, 3.6.0-rc.20 is `rc` (Vapor mode, still a release candidate).
- Exports of `vue`, read from the installed packages: `useSlots`, `useAttrs`, `getCurrentInstance`,
  `effectScope`, `watchPostEffect` and `mergeDefaults` exist in 3.2.0. `toValue` and `useModel` came with 3.3,
  `useId`, `useTemplateRef` and `onWatcherCleanup` with 3.5.
- Compiler macros (`defineProps`, `defineOptions`, `defineSlots`) are resolved at build time by the 3.5 compiler.
  A throwaway prototype of the root, the circle container, the circle, the dot and the loader in
  `<script setup lang="ts">` was built with `vp pack` and run on Vue 3.2.0, 3.3.13, 3.4.38 and 3.5.48 (server
  rendering, and a mount with a `progress` update): it works on all four without an error or a warning. On top
  of the render helpers the built file imports `computed`, `getCurrentInstance`, `nextTick`, `onMounted`,
  `onUnmounted`, `ref`, `unref` and `watch`, all of which 3.2.0 exports. `pnpm typecheck` passes on
  the prototype, including the type test that compares the props of the real component with `VeProgressProps`.
- One difference showed on 3.2.0: a template ref by name (`ref="circleProgress"`) is compiled to the two props
  `ref` and `ref_key`, and Vue reserves `ref_key` only since 3.2.25. Older 3.2 releases render it as a stray
  attribute `ref_key="circleProgress"`. A function ref compiles without it: with function refs the attribute
  is gone on 3.2.0 and the element's `animationstart` listener still works.
- With `defineProps(importedObject)` the compiler cannot see the prop names. A template that reads a prop by
  its bare name (`size`) is then compiled to a read through the instance proxy (`_ctx.size`), which looks at an
  application's global mixin `data` first: the risk that phase 3 recorded for `defineComponent`. Measured on
  the prototype's root with a global mixin `data: () => ({ size: 7 })`: the root renders `width: 7px`, as v2
  does. A read as `props.size` is not affected. The children declare their one prop in place, so the compiler
  knows it, and they are not affected.
- In `<script setup>` the internals of a component are local variables. In the built file a template ref to
  the root still reads the props, and no longer reaches anything else. The unit tests read 26 internal names
  through `wrapper.vm` in 129 of the 459 cases. Checked on the prototype: `@vue/test-utils` 2.6.0 still reads
  the top-level bindings of a `<script setup>` component in the test build (`wrapper.vm.radius`,
  `vm.progressOffset`, `vm.isInitialized`, the root's `vm.computedLegend`), directly and through
  `findComponent`.
- The unedited unit suite on the prototype: 123 cases pass, 14 fail and 322 are not collected, because 9 of the
  11 spec files stop at the helper, which mounts `CircleContainer` and `Circle` with a parsed `options` object
  that no longer exists. In the two files that ran, the only failures are two cases that read the root's
  `circlesData`.

## Decision

1. All ten components become `<script setup lang="ts">`. `circleMixin.ts` is deleted. Logic that several
   components need lives in plain TypeScript modules: pure functions (parsers, radius maths) and composables.
   No Options API, no mixins and no `this` remain in the shipped sources, and every `// phase 4:` marker is
   resolved.
2. The root component declares its props with `defineProps(props)` and the unchanged runtime declarations of
   `components/interface.ts` (type, default and validator per prop, ADR 0012 point 2). Validators and their
   development warnings behave as in v2 through the structural pull requests; the one change is the gradient
   `offset: 0` warning, which goes in PR 4.6 ([ADR 0016](0016-behaviour-changes-of-the-redesign.md), point 3).
   Type-only `defineProps<T>()` is still not used for the root: it would drop the
   validators. The root's template reads every prop as `props.name`, never by its bare name (see Context).
   The nine internal components have no validators to keep and declare their props with types, each with its
   own inputs: `CircleContainer` takes `rootProps`, `index` and `previousCircles`, the circle components take
   `defineProps<{ circle: UseCircleReturn }>()` ([ADR 0014](0014-use-circle-composables.md)). Checked on a throwaway component with the 3.5 compiler and
   TypeScript 7: it compiles, `pnpm typecheck` checks it through the content mapper, and the template reads
   the props directly. A prop whose type is imported from another file gets no runtime type check in
   development, which does not matter inside the package.
3. Component names stay (`defineOptions({ name })`), the root's `name` is public through devtools and is pinned
   by the tests of the built file.
4. The runtime API is limited to what `vue` 3.2.0 exports. Not used: `toValue`, `useId`, `useTemplateRef`,
   `defineModel`, `onWatcherCleanup`. Template refs are function refs (`:ref="setElement"` with a function
   declared in the script), never names. Guards, all static checks of the built file in `tests/dist`, in the
   way ADR 0011 guards the declaration: the names that `dist/veprogress.js` imports from `vue` are in the
   export list of 3.2.0 (a fixture in the repository), the file contains no `ref_key`, and it reads nothing
   through `_ctx` except `$slots`. CI gets no job on an old Vue version ([ADR 0009](0009-ci-on-node-26.md)
   keeps CI to one run). Instead the built file is run by hand on Vue 3.2.0, 3.3, 3.4 and 3.5 (server
   rendering, mount, update, slots) at the end of 4.4 and of the phase, and the result is in the phase report.
5. The components expose nothing (`defineExpose` is not used). The consequence for users is decided in
   [ADR 0016](0016-behaviour-changes-of-the-redesign.md).
6. Unit tests keep reading internals where they do today: values that a spec reads through `wrapper.vm` stay
   top-level bindings of the same name in the same component (a composable's result is destructured in
   `<script setup>`). A test is edited only in how it mounts a component (the helper builds the new input) or
   where the internal it reads no longer exists; such a case is replaced by one that asserts the same
   behaviour on the composable's result or the DOM. Every edited or replaced test is listed with its reason in the pull
   request, as in phase 1. No case is removed without a replacement.
7. The code uses Vue's terms and stays plain to read. Reactive logic that is shared or that deserves a name is
   a composable: a function named `use*` that is called in `setup`, takes props or refs and returns refs
   (`useCircle()`, `useCircleProps()`, `useInitialAnimation()`). Values are named after what they are in the
   component (`rootProps`, `circleProps`, `circle`), not after a pattern: no "model", "source", "store" or
   "context" objects and no `create*` factories for reactive state. A pure function without reactivity
   (parsers, radius maths) is not a composable and keeps a plain name. Where two forms do the same job, the
   simpler one wins.

## Consequences

- The children's templates resolve their names at compile time, so the risk recorded in phase 3 (a global
  mixin of the application with a `data` key such as `position` changes what a template reads) is gone for
  them. For the root it is gone through the `props.name` rule of point 2 and its guard.
- `<script setup>` is a precondition for Vapor mode (Vue 3.6, still a release candidate), which compiles no
  other kind of component. More would be needed, for example a replacement for the instance uid. Not a goal
  of this phase (roadmap, Deferred).
- Composables can be unit tested without mounting a component.
- The floor of 3.2 costs a few conveniences: getters are passed as plain functions instead of `toValue`
  sources, template refs are functions, and the gradient ids keep using the component instance uid
  (`getCurrentInstance()`), as v2 does. Stable ids for server rendering (`useId`) need Vue 3.5 and are recorded
  in the roadmap.
- The typing work of phase 3 on the mixin is replaced (expected by ADR 0012).

## Alternatives considered

- Keep the Options API and only split `normalizedCircles` into per-prop computed properties: the mixin, its
  casts and the three instances per circle stay, and fine-grained dependencies fight the single `options`
  object. Rejected.
- `defineComponent` with a `setup()` function instead of `<script setup>`: works on 3.2 too, but the template
  then reads through the instance proxy (the phase 3 finding), needs a hand-written return object, and is not
  compiled by Vapor. Rejected.
- Raise the peer range to Vue 3.5 for `useId`, `useTemplateRef` and `toValue`: a breaking change for users on
  3.2 to 3.4 that buys only conveniences. Rejected. The update guarantees of
  [ADR 0014](0014-use-circle-composables.md) differ slightly on 3.2 and 3.3, which is documented there.
- A CI step that runs the tests of the built file on `vue@3.2.0`: the strongest guard for the floor, but it
  needs a second installation of Vue with its test utilities and adds a run that ADR 0009 removed on the
  owner's decision. Not proposed; the static checks and the run by hand replace it. It can be added if the
  owner prefers it.
- Type-only props with hand-written validation: see ADR 0012. Rejected again.
