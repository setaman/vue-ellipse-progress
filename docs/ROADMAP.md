# Roadmap to v3

v3 moves the library to a current, fully typed stack and redesigns its internals. v2 usage keeps working,
except for breaking changes that the owner approved and that are recorded in an ADR and in the migration
guide. Approved so far (ADR 0003): the package is ESM only, so the UMD file and the `veprogress` global are
removed, and the output is ES2016 without bundled polyfills. `master` stays the released v2 line. v3 work is
integrated on `dev`.

## Phases

| #   | Phase                                                                              | Status                                                                        |
| --- | ---------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| 1   | Baseline: docs structure, v2 tests ported to the new runner against unchanged code | Done and approved 2026-12-20, report below                                    |
| 2   | Tooling: build, lint, format, type check, CI, package outputs                      | Done and approved 2026-12-20, report below                                    |
| 3   | TypeScript and public types                                                        | Done 2026-12-21 and approved 2026-12-22, report below                         |
| 4   | Props and reactivity redesign                                                      | Plan approved 2026-12-23 (ADR 0013 to 0017 accepted), in progress, plan below |
| 5   | Release preparation: migration guide, docs site, pre-releases                      | Not started                                                                   |

Each phase has a research step (ADRs in status Proposed, a plan) and an implementation step (small pull
requests against `dev`, each leaving checks green). A phase starts after the previous one is approved.

## Stack migration plan (phases 1 and 2)

Phases 1 and 2 were researched together, because the baseline already needs the new test runner. Decisions
are recorded in [ADR 0001 to 0005](adr/README.md), accepted by the owner on 2026-12-20. Versioning and
release channels are in ADR 0006. The target stack: Vite+ 1.x (Vite 8, Rolldown, tsdown,
Vitest 5, Oxlint, Oxfmt), TypeScript 7.1 with the Vue content mapper, Vue 3.5, pnpm, Node 26.

No library source file changes behaviour in these two phases. TypeScript conversion is phase 3.

Before the first pull request `dev` is fast-forwarded to `master` (it is 8 commits behind and has nothing
of its own).

### Phase 1: Baseline

| PR  | Content                                                                                                                                                                                                                                                                                                                                                                                                | Done when                                                                      |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------ |
| 1.1 | Docs skeleton: `docs/architecture.md` describing v2 as it is, `docs/migration/v2-to-v3.md` (empty frame), `AGENTS.md` and agent skills carried over from the earlier branch and corrected                                                                                                                                                                                                              | Docs describe the code on `dev`                                                |
| 1.2 | Add Vite+ for tests only. Port the 11 spec files to Vitest 5 with happy-dom: `expect` from `vite-plus/test`, the 7 `done` callbacks become async. Remove Mocha and Chai. CI moves from Node 20 to 24, which Vite+ requires, and runs on every pull request instead of only when `src/**` changes, so this and the following tooling PRs are checked. Source files and the Vue CLI build stay untouched | The same 459 cases pass under `vp test`; lint and the Vue CLI build still pass |

Every changed or removed test is listed with its reason in the pull request.

#### Phase 1 report (2026-12-20)

Done:

- PR 1.1 (#299, with the ADRs and roadmap in #298): `docs/architecture.md` (checked against the source),
  `docs/migration/v2-to-v3.md` frame, `AGENTS.md`, the Vue agent skills from the earlier branch (dead links
  and empty files in `vue-best-practices` fixed). `dev` now contains `master`.
- PR 1.2 (#300): the 11 spec files run under `vp test run` with happy-dom, 459 of 459 cases pass, source
  unchanged. The 7 `done` tests are async with identical delays and assertions. Mocha, Chai and the Mocha
  plugin are removed. CI runs on Node 24, on every pull request against `master`, `dev` and `v2-dev` and on
  pushes to them, without the `src/**` path filter. Lint and the Vue CLI build pass.

Deferred, with where it is handled:

- `vue` in `devDependencies` is still `^3.4.38` (locked at 3.4.38), while ADR 0002 targets 3.5. Raised to
  `^3.5.48` in PR 2.1 (#302) together with the build swap.
- `engines` is not set. Vite+ needs Node 22.18 or newer; the requirement is documented in `AGENTS.md` and
  `CONTRIBUTING.md`. Adding `engines` affects consumers of the published package, so it was decided with the
  package metadata in PR 2.1 (#302): no `engines` field, the library runs in browsers; contributors' Node is
  pinned by `.node-version`.
- Linking pull requests to the owner's GitHub project board is not possible from the agent environment
  (project APIs are blocked); done by hand for now.

Findings:

- The v2 Vue CLI build imported `regenerator-runtime/runtime.js` from the project root and only found it
  through a transitive dependency of `@vue/cli-plugin-unit-mocha`. It was an explicit dev dependency until
  Babel was removed in PR 2.1.
- Adding `vite-plus` made npm raise `sass`, `terser` and `postcss` (`sass` and `terser` are optional peers of
  Vite, `postcss` is a dependency of it), so the Vue CLI
  bundle changed from 128,922 to 128,827 bytes. The build is replaced in PR 2.1.
- `src/styles/animations.scss` is not imported anywhere. It duplicates the keyframes in
  `CircleContainer.vue`. Remove it in phase 4 when the animation code is reworked.

### Phase 2: Tooling

| PR  | Content                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | Done when                                                                                                                                               |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2.1 | Build: `vp pack` for an ESM-only package with the styles inside the JavaScript, `exports` map, `vp dev` playground, tests that load the built file, `publint`. Remove Vue CLI, webpack, Babel, PostCSS config and browserslist. Switch npm to pnpm. The `lint` script, which ran through `vue-cli-service lint`, calls ESLint directly and its parser setting no longer needs the Babel config; ESLint and Prettier themselves stay until PR 2.2. The existing CI workflow gets the new install, lint, build and test commands so it keeps checking this PR; its rework is PR 2.3. First entries in the migration guide: UMD build and global removed, ES2016 output (ADR 0002, 0003) | v2 bundler usage works against the built file (default and named import, no CSS import); lint, build and tests pass in CI; size reported against v2.2.0 |
| 2.2 | Lint and format: Oxlint and Oxfmt configured in `vite.config.ts`, one formatting-only commit, `vp staged` and `.vite-hooks` replace Husky, commitlint stays. Remove ESLint and Prettier (ADR 0005)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | `vp check` passes; hooks work in a fresh clone                                                                                                          |
| 2.3 | CI: `setup-vp`, Node 26: `vp check`, `vp test`, `vp pack`, package checks, size report                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | CI green on `dev`                                                                                                                                       |
| 2.4 | Type tooling: `tsconfig.json`, TypeScript 7.1, `@vue/content-mapper`, `typecheck` task covering `vite.config.ts` and the test helpers. Update `CONTRIBUTING.md`, `README.md` development section and `AGENTS.md`. Phase report in this file (ADR 0004)                                                                                                                                                                                                                                                                                                                                                                                                                                | `typecheck` passes in CI; docs match the tooling                                                                                                        |

Order matters in two places: 1.2 comes before any build change, so the tests guard the build swap; 2.1
comes before 2.2, so the reformatting commit does not collide with the build changes.

#### Phase 2 report (2026-12-20)

Done:

- PR 2.1 (#302): `vp pack` builds the ESM-only package `dist/veprogress.js` with the styles inside (55.80 kB raw,
  11.68 kB gzip against 128.92 and 37.32 kB for the v2.2.0 UMD file); `exports` map, `vp dev` playground, tests
  of the built file, `publint`; Vue CLI, webpack, Babel and npm removed in favour of pnpm. Peer range `vue ^3.2.0`
  and closed deep imports (ADR 0007). First entries in the migration guide.
- PR 2.2 (#303): Oxlint and Oxfmt with the tool defaults (ADR 0008), the repository formatted once (commits listed in
  `.git-blame-ignore-revs`), `vp staged` and `.vite-hooks` instead of Husky, ESLint and Prettier removed.
- PR 2.3 (#304): CI through `setup-vp` on Node 26 (ADR 0009), a bundle size report in the job summary (against
  v2.2.0 and the base branch).
- PR 2.4 (#305): `tsconfig.json`, TypeScript 7.1.2, `@vue/content-mapper` 4.0.0-alpha.15 (exact), `pnpm typecheck` in CI.
  It covers `vite.config.ts`, `build/*.ts` and `tests/helper.js` (`// @ts-check` plus JSDoc types, no behaviour
  change), and the content mapper parses every `.vue` file in `src`. Checked on purpose: a type error in a
  `<script setup lang="ts">` block and an unknown name in its template are both reported, and `vp pack`, `vp test`
  and `vp check` are not disturbed by the `contentMappers` entry in `tsconfig.json`.

Deferred, with where it is handled:

- Declarations (`dist/veprogress.d.ts`), the `types` entries in `package.json` and `@arethetypeswrong/cli`: phase 3,
  with the typed sources (ADR 0003, 0004).
- `./style.css` export and the switch to turn off the automatic style insertion: needs an owner decision, see Open
  questions.
- Type check and type-aware lint rules inside `vp check`: waiting for Vite+ (see Deferred).
- Adding the pull requests to the owner's project board: not possible from the agent environment.

Findings:

- `@vue/content-mapper` is an alpha and pnpm 12's release-age policy refused its newest version, so
  `pnpm-workspace.yaml` excludes exactly that version. Dropping the exclusion is part of upgrading the mapper.
- `@types/node` is a direct dev dependency (`^22.20.8`, the 22 line is the oldest that Vite+ supports), so the types
  do not depend on whichever copy a tool pulls in. The `ES2016` lib in `tsconfig.json` is not a full guard against
  newer library APIs, because the Node types add the ES2020 lib to the program. Phase 3 gives `src` its own
  `tsconfig` without the Node types, so that the build target is enforced for the library code.
- See "Findings outside the current scope" for the changed job names, `stale.yml` and the lint warnings.

## Phase 3: TypeScript and public types (plan)

Researched on 2026-12-20. The decisions are in [ADR 0010 to 0012](adr/README.md), accepted by the owner on
2026-12-20. In short: the public types are hand-written in `src/types.ts`
and follow what v2 accepts (shorthand strings check the keyword and leave the rest open), the published
declaration is a small hand-written component type instead of generated output (3.9 kB against 204.5 kB, and
it works on Vue 3.2 to 3.5 where the generated one needs 3.5), and the sources are converted to strict
TypeScript in place with the runtime prop declarations and validators kept. No runtime change. One type-level
narrowing was approved with ADR 0010: entries of `data` are typed like the root props, while v2 does not
check them at all.

Tool versions checked against npm on 2026-12-20, unchanged since phase 2: `typescript` 7.1.2,
`@vue/content-mapper` 4.0.0-alpha.15, `vite-plus` 1.11.1, `vue` 3.5.48, `vue-tsc` 3.4.3 (consumers' editors),
`@arethetypeswrong/cli` 0.18.6 (new in PR 3.3).

| PR  | Content                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | Done when                                                                                                               |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------- |
| 3.1 | `src/types.ts` (the contract of ADR 0010), `interface.ts` typed against it with unchanged validators, `utils`, `optionsParser` and `radiusCalculation` in TypeScript with named types for the parsed options. Type-check configurations split (ADR 0012)                                                                                                                                                                                                                       | `pnpm typecheck` covers the converted files; 459 unit tests pass unedited; size of the built file reported              |
| 3.2 | The 10 components, the mixin and the entry (`src/plugin.ts`) in TypeScript, structure unchanged, fixes type-only. JavaScript is no longer allowed in the library `tsconfig.json`. Playground converted as far as needed. Source-level type test: the component's props match `VeProgressProps`                                                                                                                                                                                 | No JavaScript left in the shipped sources; escapes marked `// phase 4:` and counted; tests pass unedited; size reported |
| 3.3 | Declarations: hand-written component type, `tsconfig.build.json` and `dts` in `vp pack`, `types` in `package.json`, the fix in `build/inline-styles.ts`, `pnpm test:types` against the built file including a `.vue` fixture, `@arethetypeswrong/cli` in CI, the check of the `vue` imports in the declaration (ADR 0011). Migration guide and README: types are included, static number attributes, how to type a custom component name; note for the docs site. Phase report | `publint`, `attw` and the type tests pass in CI                                                                         |

Each pull request updates `docs/architecture.md` and `AGENTS.md` for the files and commands it changes.

#### Phase 3 report (2026-12-21)

Done:

- PR 3.1 (#307): the public type contract `src/types.ts` with the keyword lists in `src/keywords.ts` (ADR 0010),
  the runtime prop declarations typed against it with unchanged validators, `utils`, `optionsParser` and
  `radiusCalculation` in TypeScript, internal types in `components/internal.ts`, the type check split into three
  configurations, and a type test that compares the runtime declarations with `VeProgressProps`.
- PR 3.2 (#308): the 10 components, the circle mixin, the entry and the playground in strict TypeScript, in place
  and without restructuring (ADR 0012). JavaScript is no longer allowed in the library configuration. A type test
  compares the props type of the real component with the contract.
- PR 3.3 (#309): the package ships `dist/veprogress.d.ts` (10.3 kB, most of it the documentation of the props):
  a hand-written component type, the ten exported type names and the `GlobalComponents` declaration (ADR 0010,
  0011). `tsconfig.build.json` builds it with isolated declarations, `package.json` has `types` and a `types`
  condition. `pnpm test:types` tests the built declaration through the package name (exports, props, slots,
  `h()`, `app.use`, `.vue` files with local and global usage), `pnpm test:dist` checks its imports from `vue` and
  its export names, `pnpm attw` checks the packed tarball. All of them run in CI. Migration guide and README
  describe the types.

No runtime change in the whole phase: the 459 unit tests pass unedited, and the built file went from 55,804 to
56,060 bytes (11.81 kB gzip) through shared keyword lists, the `defineComponent` call of the mixin and two
documentation comments in the entry.

Checked by hand, not in CI: consumer projects with the packed tarball and `vue-tsc` 3.4.4 on TypeScript 6.0.2
report their deliberate errors and nothing else on Vue 3.2.0, 3.3.13, 3.4.38 and 3.5.48 (templates with local and
global registration, a custom component name, `h()`, `app.use`), also with `skipLibCheck: false`. Plain `tsc` of
TypeScript 4.5.2 reads the declaration, 4.4.4 does not (`export { type X }`). After the change of the component
type to an alias (Findings), the runs on Vue 3.2.0 and 3.5.48 and the declaration emit of a consumer were
repeated.

Deferred, with where it is handled:

- The 12 marked escapes in the sources (`// phase 4:`), listed under Findings: phase 4.
- The types are not tested against several Vue versions or TypeScript versions in CI (ADR 0011, point 6); the
  runs by hand are above.
- The slot types are not compared with the templates by a guard; only the tests of the built declaration cover
  them. The `circle-progress` slot scope stays `Record<string, any>` until its contract is decided in phase 4.
- The unit tests stay JavaScript until they are modernised (ADR 0008), together with the race in their setup
  (Findings).
- The documentation site: the needed changes are listed in the migration guide.
- Adding the pull requests to the owner's project board: not possible from the agent environment.

Findings:

- `defineComponent` around the default export of a `.vue` file changes what the templates read (Findings, PR
  3.2); the components keep the plain export.
- `src/types.ts` imports `src/keywords.ts`, so the declaration build covers three files, not the two that
  ADR 0011 names. The keyword lists and the unprefixed helper types (`AnimationType`, `LineCap`, `LineModeType`,
  `LinePositionType`) are in the declaration file but not exported; `pnpm test:dist` and `pnpm test:types` check
  that.
- The component type in `src/plugin.ts` is a type alias, not the `interface` that ADR 0011 prints. The shape is
  the same. With an unexported interface, a project that emits declarations (`declaration: true`, a component
  library that wraps `ve-progress`) fails with TS4023 as soon as it exports something derived from `VeProgress`,
  because it cannot write the name. An alias is written out by its structure. Found in review;
  `tests/dist-types` now compiles with `declaration: true` and has such exports.
- The playground (`src/App.vue`) reads `size.height` although its `size` is a number. A `@vue-expect-error`
  comment covers it, the only one left in the playground. To be fixed with the playground, not in this phase.
- A leftover shim or `GlobalComponents` line of a user wins silently over the shipped types in the usual setup
  (`skipLibCheck: true`); ADR 0010 expected a TypeScript error there. The migration guide says so.
- With the `GlobalComponents` declaration in the entry, the playground's `<ve-progress>` is type-checked like a
  user's template.
- ADR 0010 calls `progress: null` the "no data" state in its context; the code only hides the legend value (see
  Findings, PR 3.1). The types document what the code does.

## Phase 4: props and reactivity redesign (plan)

Researched on 2026-12-22, approved by the owner on 2026-12-23. The decisions are in
[ADR 0013 to 0016](adr/README.md), status Accepted. In short:

- The ten components move to `<script setup lang="ts">` and composables, the mixin goes, and the runtime stays
  within what Vue 3.2 exports (ADR 0013).
- Each circle is set up by two composables in `CircleContainer`: `useCircleProps()` gives the props as they
  apply to that circle, and `useCircle()` returns one computed ref per parsed or derived value. Nothing spreads
  or copies the props any more, and the children receive that `circle` object instead of option objects
  (ADR 0014, with diagrams of the flow).
- The proof is a set of tests: a dependency contract per value, exact update costs per scenario, and a
  benchmark as a report. Behaviour parity rests on the ported v2 cases; the proposed DOM snapshots were dropped
  by the owner on 2026-12-24 (ADR 0015).
- What users can notice, approved by the owner with the plan: instance internals are no longer reachable through a ref,
  six small v2 faults are fixed, and a few edge cases behave differently because only what changed is updated.
  The experimental `circle-progress` slot keeps its scope and gets a type (ADR 0016).

Measured with a throwaway prototype (full circle only) against the unchanged sources (Vue 3.5.48, details and
the counting method in ADR 0014): a `progress` change on one circle runs 15 parser calls and 2 radius calls and
renders root, container, circle and counter today; in the prototype it runs none and renders root, circle and
counter. With three circles in a reactive `data` array, a changed `progress` costs 45 parser calls and 7
renders today and one render in the prototype. Updating 100 instances took 65 ms against 42 ms; mounting them
216 ms against 226 ms (about 5% slower at the median, ranges overlap). The prototype's HTML is identical to v2
in 31 full-circle cases of props and slots, and its built file runs on Vue 3.2.0 to 3.5.48. Its gzip size is 4%
above today's without the half circle, so the final size is open.

Versions checked against npm on 2026-12-22: `vue` 3.5.48 (`latest`), 3.6.0-rc.20 (`rc`), `@vue/test-utils` 2.6.0,
`vite-plus` 1.11.1, `typescript` 7.1.2, `@vue/content-mapper` 4.0.0-alpha.16 on the `alpha` tag (the repository
pins alpha.15; an upgrade is not part of this phase), `happy-dom` 21.0.4. No new dev dependency is planned.

| PR  | Content                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | Done when                                                                                                                                                                                                                                                                                  |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 4.1 | Safety net, no source change: the update cost spec with the numbers of the v2 structure, the benchmark file, a case for the `animationstart` and `animationend` listeners, and the static checks of the built file (its `vue` imports against the 3.2.0 export list) and a comparison of its HTML with that of the sources. `AGENTS.md` gets the phase 4 rules in place of "do not restructure, do not edit the unit tests". ADR 0013 to 0016 become Accepted (ADR 0013, 0015)                                                                              | Everything passes on the unchanged sources                                                                                                                                                                                                                                                 |
| 4.2 | The composables `useCircleProps()` and `useCircle()` with their unit tests and the dependency contract test; the parsers and radius functions take only what they read. No component uses them yet. The dependency table in `docs/architecture.md` (ADR 0014, 0015)                                                                                                                                                                                                                                                                                         | Contract test passes; the built file is unchanged                                                                                                                                                                                                                                          |
| 4.3 | Root and `CircleContainer` on `<script setup>`: the root passes its props object and the list of previous circles, the container calls the two composables. The children that are not converted yet get a v2-shaped options object as a temporary bridge, built from `circleProps` (values that are passed through, such as a `progress` of `null`) and `circle` (parsed values). Breaking: instance internals are gone (ADR 0016, point 1). Migration guide: that entry, objects changed in place, a `circle-progress` slot added or removed while mounted | The ported cases pass, edited and replaced tests listed; the DOM comparison before and after is reported; no parser runs in the root on a `progress` change; the built file has no `_ctx` prop read                                                                                        |
| 4.4 | `Circle`, `HalfCircle`, both loaders, `CircleDot`, `Gradient` and `FadeInTransition` on `<script setup>` with `circle` as their one prop. `circleMixin.ts`, `parseOptions` and the bridge are deleted, `components/internal.ts` is reduced to the types that are left. The slot scope is built from `circleProps` and `circle` with all v2 keys. Migration guide: input that no longer throws                                                                                                                                                               | The DOM comparison before and after is reported; a case pins the keys of the slot scope; the update cost spec shows no parser or radius call and no container render for a `progress` change, full and half circle; the built file runs on Vue 3.2.0, 3.3, 3.4 and 3.5, by hand (ADR 0013) |
| 4.5 | `Counter` and the legend: `<script setup>`, the count as a composable, frames and timers released on unmount. Migration guide: when `legendFormatter` is called, a default slot added or removed while mounted. Expected DOM difference: the `<span>` around the legend value is rendered by `Counter` (ADR 0014, point 7) and loses the root's scope attribute, which no scoped rule uses                                                                                                                                                                  | Counter cases pass; the pending-frame cause of the CI flake (findings, PR 3.2) is gone                                                                                                                                                                                                     |
| 4.6 | The approved changes of ADR 0016: the fixes of point 3, each as its own commit with a test, the two validator markers in `interface.ts`, and the type `VeProgressCircleAttrs` for the slot scope with its type tests (eleven exported types in `AGENTS.md` and the tests of the built file). Migration guide entries and notes for the documentation site                                                                                                                                                                                                   | Each change is visible as one commit; `pnpm test:types` covers the slot scope; no `// phase 4:` marker left in `src`                                                                                                                                                                       |
| 4.7 | Report: dead code and `src/styles/animations.scss` removed, a last pass over `docs/architecture.md` and `AGENTS.md`, benchmark numbers against the commit before the redesign, the built file run by hand on Vue 3.2.0, 3.3, 3.4 and 3.5, a manual pass through the playground in Chrome, Firefox and Safari, phase report in this file                                                                                                                                                                                                                     | All checks green; the report has the numbers                                                                                                                                                                                                                                               |

Progress: 4.1 is done (2026-12-24). Its numbers for the unchanged sources, the starting point of every later
diff: 27 update cost cases, 14 cases that compare the built file with the sources. `pnpm test` runs 490 cases,
the 459 ported ones unedited. Benchmark on the machine of the pull request: mounting 100 instances 249 ms, a
`progress` update on 100 instances 51 ms, three circles through `data` 0.8 ms (means). The DOM snapshot spec
that this pull request first contained (117 cases, 1.8 MB) was removed on the owner's decision; it is used
locally for the DOM comparison that the structural pull requests report. What it showed that no ported case
asserts, to check by hand in those pull requests: an entry of `data` overrides the root also with `undefined`
and for `animation`, `line`, `angle`, `reverse`, `dash`, `loader`, `half` and `size`; `null` for `progress`,
`size`, `angle` and `legend`; `hideLegend` switched while mounted; the legend text in the middle of a count;
the gradient ids of two components on one page are different.

4.2 is done: `useCircleProps()`, `useCircle()` and `stableComputed()` are in the sources, no component uses them and
the built file is byte-identical to the one before. 90 new cases (9 for the merge, 22 for values, 59 for the
dependency contract), `pnpm test` runs 580 cases and 1 todo. Checked by hand and not kept in the repository: for 85
sets of props the values equal the internals of the mounted v2 components (6112 comparisons, no difference), and
the three new spec files also pass with `vue` 3.2.0 and 3.3.13. Left for 4.4: the `circle-progress` slot scope needs
`circleProps`, `index` and `uid` next to the values of `circle`, plus `previousCircles`, `globalThickness`,
`globalDot` and `globalGap`, which `useCircle()` computes and does not return. v2's scope has `multiple: true`,
`data: undefined` and the parsed `emptyThickness` for several circles, which `circleProps` does not have.

4.3 is done: the root and `CircleContainer` are `<script setup lang="ts">` and use the composables; the other
components get the v2 options object from a temporary bridge in the container. `pnpm test` runs 585 cases and 1 todo
(5 new contract cases, `useCircle()` returns 5 more values). The `_ctx` guard that ADR 0013 names for
`tests/dist` is not added, on the owner's review of the pull request (no tests of what the Vue compiler emits): the
built root and container were checked once by hand to read nothing but `$slots` through `_ctx`, and the typed root
props remove the cause. Also on that review, the internal components get no `defineOptions({ name })`:
`<script setup>` takes the name from the file name, and only the devtools of Vue before 3.2.34 show such a component
without it. The root keeps its `name`, which is on the exported component. Checked by hand and not kept in the
repository: the 117 DOM snapshot cases of v2 pass
unchanged, and for 89 sets of props the built files before and after render the same DOM and server HTML and hand
out the same `circle-progress` scope, key order included, also after changes to mounted components (props, entries of
`data` changed in place, `data` replaced). The built file mounts and updates on `vue` 3.2.0, 3.3.13, 3.4.38 and
3.5.48. Update cost: a `progress` change runs no parser any more
(2 radius calls and the renders of container and circle stay until 4.4), and a change inside one `data` entry that
no other circle depends on reaches only its own circle. The built file grew by about 11 kB (2.6 kB gzip), because
the composables are in it next to the mixin until 4.4. The two template branches that forward the
`circle-progress` slot only when it is passed (root and container) stay for now, by the owner's decision on the
review: 4.4 measures what they save per render once the bridge is gone, and removes them if that is small.

Typed root props are done, between 4.3 and 4.4, on the owner's decision of 2026-12-29
([ADR 0017](adr/0017-typed-root-props.md), which replaces the root-props part of ADR 0013): the root declares its
props with the public type and destructures them with their defaults
(`const { size = 200, ... } = defineProps<VeProgressProps>()`), `components/interface.ts` and its 19 validators are
deleted, and the root's template reads the props by their names again. Breaking, in development only: the validator warnings are gone, and so is Vue's type warning
for every prop except the booleans and `legendFormatter`, because the package is compiled for production
(migration guide entry). What is rendered does not change: the built files before and after render the same DOM
and hand out the same `circle-progress` scope in 10 scenarios with 49 changes, among them no props at all,
`undefined` and `null` for every prop that takes it, boolean props written as attributes and values the validators
warned about (checked by hand, not kept in the repository). The built file mounts and updates on `vue` 3.2.0,
3.3.13, 3.4.38 and 3.5.48. `pnpm test` still runs 585 cases and 1 todo; no case changed what it
asserts, the specs take the defaults from the props option of the component. Removed: `tests/types/props.test-d.ts`, which compared
the runtime declarations with the public types; its two checks of the contract alone (every prop optional, the
props that accept `null`) moved to `contract.test-d.ts`. The built file is 3.4 kB smaller (63.82 kB, 13.65 kB
gzip). For 4.6 this leaves less: the two validator markers are gone with the file, and the fixes "gradient stop
with `offset: 0` warns" and "the colour validator returns a boolean" of ADR 0016 are done.

4.4 is done: `Circle`, `HalfCircle`, both loaders, `CircleDot`, `Gradient` and `FadeInTransition` are
`<script setup lang="ts">`, the five circle components take `circle` as their one prop, and `circleMixin.ts`,
`parseOptions` and the bridge are deleted (`Counter` follows in 4.5). New: `Circle/useInitialAnimation.ts` (the
initial delay, its timer cleared on unmount) and `Circle/useProgressLine.ts` (what `Circle` and `HalfCircle` share
for the progress line; the templates bind its handler to `animationstart` and `animationend`, so Vue removes the
listeners with the element, which v2 meant to do and did not). `useCircle()` returns `slotOptions`, the options object of v2 for the
`circle-progress` scope; `Circle` builds the scope only when the application passed the slot. The parsed `loader`
does not read the circle's `color` any more.
Update cost: a `progress` change runs no parser and no radius function and renders the root, the circle component
and the counter, for the full and the half circle (before: 2 radius calls and the container as well); a `color`
change calls nothing (before: 2 radius calls and `loaderParser`); `data` replaced by an equal array renders only
the root; at mount `linePositionParser` and `loaderParser` run only when a fill or the loader is drawn or the
application passed the `circle-progress` slot, whose scope holds their results.
Benchmark on the machine of the pull request (means, `dev` before in brackets): mounting 100 instances 198 ms
(223 ms), a `progress` update on 100 instances 34 ms (44 ms), three circles through `data` 0.40 ms (0.66 ms).
The two template branches that forward the `circle-progress` slot only when it is passed stay: without them the
same benchmark gives 241 ms, 48 ms and 0.66 ms, because every render of the root then renders each container and
each circle builds the slot scope. The container's branches are `v-if="half"`, the full circle with the slot and
the full circle without.
`pnpm test` runs 590 cases: one new case pins the keys of the slot scope, four are new rows of the dependency
contract, and the todo for the listeners is gone with its cause. No case changed what it asserts; the specs that
mounted a circle component with a parsed options object mount `CircleContainer` with the props of the component
(`mountCircle()` in `tests/helper.js`) and read the values of `circle` there.
Checked by hand and not kept in the repository: the built files before and after render the same DOM and hand out
the same `circle-progress` scope in 11 scenarios with 54 steps, each with and without the slot, among them the
initial delay before and after it ends; the built file mounts, updates and renders on the server on `vue`
3.2.0, 3.3.13, 3.4.38 and 3.5.48. What differs from the build before, for input outside of the documented values
(migration guide): `null` for `linePosition` or `emptyLinePosition` renders while no fill is drawn and no slot
scope is built, and keys of `loader` that are no loader options and a key `index` in a `data` entry have no
effect on what the component draws (the slot scope still shows them). For any input: inside the scope's `loader` object the key `color` comes last when the loader has no
colour of its own, as with the default `loader`; keys and values are the same. The internal components have the names
of their files in the devtools (`Circle`, `HalfCircle` instead of `CircleProgress`, `HalfCircleProgress`). The
built file is 6.6 kB smaller (57.23 kB, 12.52 kB gzip).
Found on the way: an HTML comment in a template is kept by the build and rendered for every user; `AGENTS.md` has
the rule.

4.5 is done: `Counter` is `<script setup lang="ts">`, so all components are, and the count is the composable
`useCounter()` in `components/useCounter.ts`, with the formulas of v2 unchanged. It takes getters for the value,
the animation and the loading state and returns `counterTick`. The counter clears its delay timer and cancels its
animation frame on unmount.
Not done, on the owner's decision of 2027-01-01 ([ADR 0018](adr/0018-legend-slot-always-forwarded.md), which
replaces the legend part of ADR 0014, rule 7): the root does not get two template branches for the default slot,
and `Counter` does not render the formatter result itself. Both were built and measured: they save one render of
`Counter` for a change that leaves the legend as it is (a `color` change on 100 instances 31.5 ms against
33.5 ms, every other benchmark the same), and cost a new count when a default slot is added or removed while
mounted, later calls of `legendFormatter` and the scope attribute of the `<span>` around the value. So the legend
behaves as in v2, the two migration guide entries and the DOM difference that the row above expected do not
exist, and the update cost table is unchanged.
Benchmark on the machine of the pull request (means of three runs each, `dev` before in brackets): mounting 100
instances 195 ms (207 ms), a `progress` update on 100 instances 34 ms (34 ms), three circles through `data`
0.50 ms (0.48 ms). The runs of one state differ by more than that, so the benchmark shows no change.
`pnpm test` runs 591 cases: one new case checks that no frame and no timer is pending after an unmount. No case
was removed; seven counter cases read `counterTick` where they read internals of the counter.
Checked by hand and not kept in the repository: the built files before and after render the same DOM and hand out
the same `circle-progress` scope in the 11 scenarios of 4.4, and the same legend for 10 sets of props with 4 sets
of slots (numbers and strings as `legend`, a formatter with and without HTML, `loading`, `noData`, `hideLegend`,
several circles), after the mount, after a new value and after a `color` change; a count with a duration hands the
same keys to the default slot and ends on the same value. The built file counts, takes a new value, a default
slot and a formatter on `vue` 3.2.0 and 3.5.48, and mounts, updates and renders on the server on 3.2.0, 3.3.13,
3.4.38 and 3.5.48. The built file is 0.17 kB larger (57.40 kB, 12.51 kB gzip, 11.05 kB brotli).

4.6 is done: the fixes of ADR 0016, point 3, each in its own commit with a test (a string `angle` is parsed,
`:legend="0"` shows `0`, a loader `opacity: 0` stays `0`, a strict `dash` without count or spacing renders no dash
array, gradients carry `aria-hidden`), and two more that the owner approved on the way
([ADR 0019](adr/0019-fixes-of-the-legend-count.md)): a legend value that changes during the initial delay of the
counter counts once, and a value that differs by `0.1` or less is shown (v2 left `:legend="0.05"` at `0.00`; found
in the review of this pull request). The `// phase 4:` markers are gone, and the `circle-progress`
slot scope is typed as `VeProgressCircleAttrs`, the eleventh exported type. The two validator markers and the gradient
stop with `offset: 0` were done with the typed root props. Migration guide: an entry for each fix and for the slot
type.
`pnpm test` runs 607 cases: new cases for the angle, the legend, the dash, the delay, small differences of the count and the loader opacity (full and
half circle), and one for `aria-hidden` that runs for each of the 8 gradient setups of the colour spec. No case was
removed; three cases of `use-circle.spec.js` assert the fixed values where they pinned the v2 faults.
Checked by hand and not kept in the repository: for 213 sets of props, each with and without the `circle-progress`
slot, the built files before and after the type changes (the `refactor` and `feat(types)` commits) render the same
server HTML and hand out the same scope, key order included. In the DOM, the built file of `dev` and the built file
of this pull request differ only where a fix applies (the comparison of PR 4.3 and 4.4 plus sets with `null`, numeric
strings and the fixed values); a loader `opacity` or `duration` given as a numeric string is written as its number
(`"0.30"` as `0.3`), which is the same CSS. The built file passes the smoke test and shows the seven fixes on `vue`
3.2.0, 3.3.13, 3.4.38 and 3.5.48, and renders on the server with all four.
The built file is 0.86 kB larger (58.26 kB, 12.70 kB gzip, 11.20 kB brotli).

Each pull request updates `docs/architecture.md` and `AGENTS.md` for the files and rules it changes, adds the
migration guide entry of every behaviour it changes, reports the size of the built file and lists every edited
or replaced test with its reason. No test is removed without a replacement.

Order matters: 4.1 comes before any source change so that the cost numbers describe v2; 4.6
comes after 4.4 and 4.5 so that a fix cannot hide a regression of the restructuring. For that reason the
structural pull requests reproduce the faults of ADR 0016, point 3, with their `// phase 4:` markers, until 4.6
removes both.

## Open questions

| Question                                                                                                | Needed by                           | Note                                                                                                                                                                                                                                                                                                                                                   |
| ------------------------------------------------------------------------------------------------------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| How users switch off the automatic style insertion when they load `style.css` themselves                | Before the `style.css` export lands | PR 2.1 inserts the styles automatically (one `<style data-vep-css="<hash>">` in `document.head`, skipped without a `document`) and does not export `style.css` yet, see Deferred. The attribute is not public API. The switch needs a deliberate design, for example a documented marker element, and an owner decision, because it becomes public API |
| Real-browser tests for the CSS animations (Vitest browser mode with Playwright)                         | Phase 5                             | The DOM emulation cannot observe animations. Not needed to prove phase 4: the redesign does not touch the CSS, and the classes, styles and custom properties that drive it stay the same (ADR 0015). A manual browser pass closes phase 4                                                                                                              |
| Pages that load the unversioned jsDelivr URL of the removed UMD file get a 404 when v3 becomes `latest` | Phase 5                             | Options: announce it in a last 2.x release and README with the advice to pin `@2`; ship a small file at the old path that logs an error with a link to the migration guide                                                                                                                                                                             |
| Changelog and release tooling. `auto-changelog` stays for now; Vite+ plans a `vp release` command       | Phase 5                             | Version scheme and dist-tags are decided in ADR 0006. The owner releases                                                                                                                                                                                                                                                                               |

Answered by the phase 3 research: the declarations generated through the content mapper are not published, a
hand-written component type is (ADR 0011); the runtime prop declarations and their validators stay next to the
typed props (ADR 0012); ADR 0017 replaced them with typed props in phase 4.

## Deferred

| Item                                                         | Why                                                                                                                                                                                                                                | Revisit                                                                 |
| ------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| Type check and type-aware lint rules inside `vp check`       | Vite+ 1.11 cannot run content mappers in its lint path                                                                                                                                                                             | When Vite+ supports it                                                  |
| Vue template linting                                         | Oxlint lints only the `<script>` blocks of `.vue` files                                                                                                                                                                            | When Oxlint supports templates                                          |
| Vue 3.6 (Vapor mode)                                         | Pre-release (rc.20)                                                                                                                                                                                                                | When 3.6 is stable                                                      |
| `./style.css` export (ADR 0003, point 3)                     | Needs the switch-off design above, and nothing in the PR 2.1 "done when" column needs it                                                                                                                                           | With the style switch-off decision (open question, not part of phase 3) |
| `tsrs` as the compiler                                       | First stable release on 2026-12-18                                                                                                                                                                                                 | With the `vp check` item above                                          |
| Interactive explainer of the props flow in the documentation | The diagrams of ADR 0014 exist as a standalone interactive page (a scenario picker over the component tree and a clickable dependency graph), built during the phase 4 research against the prototype. It is not in the repository | Phase 5, with the docs work, updated to the final implementation        |

## Findings outside the current scope

- PR 2.2: `vp check` reports 28 warnings, all Chai-style assertions in `tests/unit` (`expect(x).to.be.true`
  counts as an unused expression). They go away when the ported tests are modernised (ADR 0008). The `eslint`
  entries in `.codeclimate.yml` and `.coderabbit.yaml` are stale now; they belong to external services the owner
  configures. Rules of the v2 ESLint config that Oxlint cannot enforce are listed in ADR 0008.
- The CI workflow runs only when `src/**` changes, so changes to tests, config or dependencies are not
  checked. Fixed in PR 1.2.
- The `progress` prop is declared with `require` instead of `required`, so it is optional at runtime. v3
  types must keep it optional unless a break is approved (phase 3).
- The `circle-progress` slot (experimental in 2.2.0) exposes the internal parsed options object. Its
  contract has to be decided before the internals are redesigned (phase 4).
- Phase 3 research, behaviour of v2 that phase 4 should look at: the `circle-progress` slot exists only for the
  full circle (`HalfCircle` has no slot); ~~a `strict` dash with count or spacing 0 renders
  `stroke-dasharray="[object Object]"` on the empty circle; a string `angle` such as `"45"` is concatenated in
  `CircleDot` (`rotate(4590deg)`)~~ (both fixed in PR 4.6); a gradient stop with `offset: 0` works but fails the validator;
  `styles.transitionDuration` in the `Circle` and `HalfCircle` templates and `baseStyles["animation-duration"]`
  in the `circle-progress` slot scope are always `undefined`; `globalDotSize` in `CircleDot` is dead code;
  `null` throws for 14 of the 30 props and `loading: null` warns from the internal counter (list in ADR 0010).
- PR 3.1 review, more v2 behaviour for phase 4: `progress: null` hides the legend value but the circle is not in the
  "no data" state (the mixin turns it into `0`), other than ADR 0010 says in its context; ~~`legend: 0` shows the
  progress and a loader `opacity: 0` becomes `0.55` (falsy checks)~~ (fixed in PR 4.6); `dash` is applied to the empty line only; the
  colour validator returns the string instead of a boolean; `legendFormatter` output is inserted with `v-html`
  without sanitising when it looks like markup. That check (`isHTML`) calls the formatter once with
  `defaultCounterTick`, not with each tick, so markup returned only for later ticks is shown as text.
- PR 3.2: the shipped sources carry 12 `// phase 4:` markers (`grep -rn "phase 4:" src`), which stand for 21
  places the type checker does not verify: the two validators of PR 3.1, `progress`, `angle` and `emptyDasharray`
  in the mixin (coercion, a string angle, the dash object), the dead `globalDotSize`, `raf` in `Counter` (`null`
  until the first frame, passed to `cancelAnimationFrame` as it is), the `parseOptions` call in the root component
  (`null` for `size`, `line` and `gap`), the formatter result that the root template gives to `v-html` as a string,
  and three types in `components/internal.ts` (`CircleMixinHost` for the `circumference` the mixin reads from its
  consumers, eight casts; `ParsedLoaderOptions` for the second shape of `options`, four `this` annotations;
  `CircleStyles` for the two keys that are never set). More v2 behaviour for phase 4: ~~`Gradient.vue` renders
  `area-hidden="true"`, a typo of `aria-hidden` (kept, and the reason why `gradientComponent` is typed as
  `string`)~~ (fixed in PR 4.6, and the markers are gone); `loaderColor` and `halfLoaderColor` return `options.color`, which works only because the loader
  colour replaces the circle colour in the options the loaders get; the loaders override the mixin's
  `animationDuration` string with a number, so the mixin's `styles` has a `transition` without a unit there.
- PR 3.2, why the components are not wrapped in `defineComponent`: the content mapper wraps the plain
  `export default { ... }` of a `<script lang="ts">` for the type check, so the wrapper is not needed in a `.vue`
  file, and with it the Vue compiler no longer sees which template names are props, data or options. The render
  functions then read 64 names through the instance proxy (`_ctx.x`) instead of `$props.x` and `$options.x`, and
  the proxy looks at `data` first: an application with a global mixin whose `data` has one of these names
  (`position`, `uid`, `opacity`, ...) would render differently (measured: `cx="7"` instead of `cx="100"`). Only
  the mixin, a `.ts` file, uses `defineComponent`. The built file differs from the one before in that wrapper and
  its import, the `data-v-*` scope ids (they follow the source text and are not public API) and two path
  comments. Phase 4 has to keep this in mind when it moves to `<script setup>`.
- PR 3.2, a race in the unit test setup: one CI run failed with `ReferenceError: cancelAnimationFrame is not
  defined` after all 459 tests had passed, and passed when it was run again. `container.spec.js` replaces
  `requestAnimationFrame` by a polyfill on Node's `setTimeout`, the specs mount their components in the `describe`
  bodies and never unmount them, and `Counter` keeps requesting frames until its animation ends, also after an
  unmount. When the file is done, the test environment removes `cancelAnimationFrame` from the globals, and a
  frame timer that is still pending then throws. Not reproduced in 100 local runs (Node 22 and 26, this branch and
  `dev`). To fix when the unit tests are modernised (ADR 0008): stop the pending frames at the end of a spec file.
  Since PR 4.5 the counter releases its frame and timer when it is unmounted. Still open: the specs that never
  unmount their components keep counters running until the file is done.
- ~~PR 4.5, not changed (v2 behaves the same): when the legend value changes during the initial delay of the counter,
  the count runs at once, and the delay timer starts a second count afterwards. From `50` to `60` the legend counts
  to `60`, then runs on to about `118` and jumps back to `60`.~~ Fixed in PR 4.6.
- Phase 4 research (2026-12-22), not part of the redesign: the legend height is measured on mount and when
  `hideLegend` changes, so legend slot content that changes its height later is clipped or leaves a gap (v2
  users could call the undocumented `updateLegendHeight()` through a ref, which ADR 0016 closes; a
  `ResizeObserver` would remove the need). The gradient ids use the component instance uid, which is not stable
  between server and client; `useId` needs Vue 3.5 (ADR 0013). The `circle-progress` slot exists only for the
  full circle. `null` throws for 14 props (ADR 0010); accepting it everywhere is a widening for a minor release.
  Object formats next to the shorthand strings (`animation`, `lineMode`, `dash`) would be additive and can
  follow in a 3.x minor release. The slot scope's `color` is the prop as passed, so it is no stroke paint for
  a gradient (ADR 0016, point 6).
- PR 4.1 (safety net), v2 behaviour seen while the tests were written. For the structural pull requests: the
  `animationstart` and `animationend` listeners are never removed, because `unmounted` reads the element from
  `$refs`, which Vue has already emptied (the cleanup of ADR 0016, point 4, is new behaviour, not a port; the
  spec has a `todo` case for it). Both events call one toggle, so an `animationend` without a start would set
  `ep-animation-playing`. ~~A string `angle` with a unit also breaks the dot's transform
  (`rotate(45deg90144deg)`), not only the circle's.~~ (Fixed in PR 4.6.) With `noData` a `progress` change still moves the
  `--ep-*` offsets and `--ep-dot-end`. Not part of the redesign: the ported v2 specs depend on their order
  (with `--sequence.shuffle` 2 to 5 of the old spec files fail; the new specs pass shuffled), to fix when the
  unit tests are modernised (ADR 0008).
- PR 4.2: in v2 a `data` entry with the keys `opacity` or `duration`, which are not props, sets them for the loader
  of its circle when `loader` has none, because the loader gets the circle's options with the loader options on
  top. `useCircle()` keeps that for these two keys. Whether it stays is a question for the release (it was never
  documented). Other keys of `loader` that are not loader options no longer reach the loader (ADR 0016, point 5).
  In v2 a `data` entry with `thickness: undefined` throws in `calcThickness` and the circle does not render;
  `useCircle()` throws the same way. Not fixed in PR 4.6 either: it is not one of the approved fixes.
- The README build badge pointed to a workflow file that does not exist (`build.yml`). Fixed in PR 2.3, it points
  to `build-test.yml` now.
- `.github/workflows/stale.yml` uses `actions/stale@v3`, a version from 2020 that runs on a retired Node runtime.
  Not touched in the CI rework, which is about the build and test workflow.
- PR 4.3: with several circles the mount now parses more than v2 did (54 parser calls for three circles against 45,
  counted with the calls inside the parsers), because the root parses `thickness` and `dot` of every entry for
  `previousCircles` and each circle parses its own. A single circle parses `animation` twice (circle and legend).
  An entry of `data` with a key `index` changed the position v2 computed for its circle; `useCircle()` takes the
  position from the list and ignores such a key (it is not a prop). With several circles v2 took the thickness of
  the empty line from `entry.thickness` read directly, so a `thickness` that an entry inherits (a getter of a class,
  a prototype) or that is not enumerable applied to the empty line and not to the progress line. Since `useCircle()`
  both lines use the merged props, which hold only the entry's own enumerable keys. An entry that sets `gap` to
  `undefined` used the gap of the component in v2 as well, but showed `undefined` in `previousCircles` of the
  `circle-progress` scope; the scope now shows the gap that is used.
