# AGENTS.md

Guidance for coding agents working in this repository. Keep it in sync with the tooling.

## What this is

`vue-ellipse-progress` is a published Vue 3 component library (animated circle progress bars). `master` is the
released v2 line. v3 is being built on `dev`: modern toolchain (Vite+), strict TypeScript, redesigned
internals on the Composition API. Read [docs/ROADMAP.md](docs/ROADMAP.md) for the current phase and
[docs/architecture.md](docs/architecture.md) for how the code works.

## The public API is a contract

Everything a user can depend on is public API: package entry points and export names (default plugin export,
`VeProgress`, `install`), the `ve-progress` component name, every prop with its accepted formats and
default, every slot and its scope, the `ep-*` class names and `--ep-*` custom properties.

- v2.2.0 is the compatibility baseline. Follow semver.
- Do not change public API without the owner's explicit approval. A change needs an ADR, an "API impact" section in the
  PR, an entry in `docs/migration/v2-to-v3.md` and a `!` or `BREAKING CHANGE:` marker in the commit.
- A replaced API keeps working, gets `@deprecated` JSDoc and a dev-only console warning.
- Never publish to npm (do not run `pnpm run publish-beta`), create tags or releases. The owner releases and merges.
- The library has no runtime dependencies. `vue` is the only peer dependency.

## Workflow

- Branch from `dev`, open PRs against `dev`. Never push to `master` or to `250-migrate-project-to-modern-tooling`
  (reference material only).
- Conventional Commits, in English.
- One phase at a time, small PRs, each leaving lint, type check, build and tests green. Do not mix phases.
- Update docs in the same PR as the code: `docs/architecture.md` for structural changes,
  `docs/migration/v2-to-v3.md` for user-visible changes, an ADR for every non-trivial decision (accepted ADRs
  are not edited, a new ADR supersedes them).
- Record out-of-scope findings in `docs/ROADMAP.md` instead of fixing them on the side.
- A new dev dependency needs a one-line justification in the PR.
- Check versions of tools against npm, never from memory.

## Commands

Node 22.22.1, 24.11 or 26 and newer, not 23 or 25 (`.node-version` pins 26, CI uses the same file) and pnpm (pinned by `packageManager`) are required:
Vite+ does not run on older Node versions.

| Task                       | Command                                                                                                   |
| -------------------------- | --------------------------------------------------------------------------------------------------------- |
| Install                    | `pnpm install` (CI: `pnpm install --frozen-lockfile`)                                                     |
| Dev server (playground)    | `pnpm dev`                                                                                                |
| Lint and format            | `pnpm check` (Oxfmt and Oxlint, `vp check`); fix: `pnpm check:fix`. Single tools: `pnpm lint`, `pnpm fmt` |
| Type check                 | `pnpm typecheck` (`tsc --noEmit --runExternalCode` on three configurations, see below; ADR 0004, 0012)    |
| Unit tests                 | `pnpm test` (Vitest through Vite+); watch mode: `pnpm exec vp test --project unit`                        |
| Benchmark                  | `pnpm bench` (mount and update timings, a report for phase 4 pull requests, not run in CI)                |
| Build                      | `pnpm build` (`vp pack` writes `dist/veprogress.js` and `dist/veprogress.d.ts`)                           |
| Tests of the built package | `pnpm build && pnpm test:dist`                                                                            |
| Type tests of the package  | `pnpm test:types` (after `pnpm build`): `tsc` on `tests/dist-types`, only the built declaration is used   |
| Package lint               | `pnpm publint` (after `pnpm build`)                                                                       |
| Package types lint         | `pnpm attw` (after `pnpm build`): Are the Types Wrong on the packed tarball, `--profile esm-only`         |
| Bundle size report         | `pnpm size` (after `pnpm build`): raw, gzip and brotli size against v2.2.0                                |

Type tooling (ADR 0004): `typescript` and `@vue/content-mapper` are pinned to exact versions, because the mapper is
an alpha, and upgraded on purpose (`pnpm-workspace.yaml` excludes that version from the release-age policy). The
repository type-checks with TypeScript 7: `tsc` plus the content mapper, which reads the `.vue` files. Never add
`vue-tsc`, the usual Vue type checker: it still needs TypeScript 6 and crashes on 7. Three configurations: `tsconfig.json` (library sources, ES2016 and DOM,
no Node types), `tsconfig.node.json` (`vite.config.ts`, `build/`, `tests/helper.js`) and `tests/types/tsconfig.json`
(type tests, compiled only). `tsconfig.build.json` is not a type-check configuration: only `vp pack` uses it, for
the declaration build (isolated declarations, ADR 0011). `tests/dist-types/tsconfig.json` is a fourth one, run by
`pnpm test:types`, not by `pnpm typecheck`. The sources are all TypeScript, `allowJs` is on only in `tsconfig.node.json` for `tests/helper.js`, which is checked when it
starts with `// @ts-check`. Never put `isolatedDeclarations` into one of them (ADR 0011). `vp check` does not type-check; only
`pnpm typecheck` does. Editors: the Vue extension keeps working on TypeScript 6 until the v4 tooling is released; `pnpm typecheck` is the authority. The fallback if the mapper blocks work is in the ADR.

CI (`.github/workflows/build-test.yml`) installs through `voidzero-dev/setup-vp` (exact tag, Vite+ and pnpm
versions come from `package.json`) and runs `pnpm check`, `pnpm typecheck`, `pnpm test`, `pnpm build`, `pnpm test:dist`, `pnpm test:types`, `pnpm publint` and `pnpm attw` on Node 26 (`.node-version`, ADR 0009). The `Bundle size` job never blocks a pull request: it
writes the size against v2.2.0 and the base branch into the job summary.

Run `pnpm check`, `pnpm typecheck`, `pnpm test`, `pnpm build`, `pnpm test:dist`, `pnpm test:types`, `pnpm publint` and `pnpm attw` before every PR. Never run
`pnpm run publish-beta`: the owner publishes. Git hooks live in `.vite-hooks` (installed by `vp config` through
`pnpm install`): pre-commit runs `vp staged`, which runs `vp check --fix` on staged files, commit-msg runs
commitlint. Keep this table in sync when the tooling changes.

## Types (phase 3, ADR 0010 to 0012)

- `src/types.ts` is the public type contract and `src/keywords.ts` the keyword lists behind it. A change to either is
  a public API change (rules above). Internal types live in `src/components/internal.ts`.
- The root component destructures its props with their defaults
  (`const { size = 200, ... } = defineProps<VeProgressProps>()`) and passes `$props` to `CircleContainer`, typed as
  `RootProps` from `src/components/internal.ts`. `tests/types/component.test-d.ts` fails the type check when the props type of the real
  component differs from `VeProgressProps`.
- `src/plugin.ts` is the whole public surface: three value exports, the ten `VeProgress*` type names, the
  hand-written component type and the `GlobalComponents` declaration. Everything in it ends up in
  `dist/veprogress.d.ts`, so a new export or type name there is a public API change. A JSDoc comment on a value in
  this file also lands in the built JavaScript. `tests/dist-types` and `tests/dist/package.spec.js` pin the
  exports of the built declaration.
- All components except `Counter.vue` are `<script setup lang="ts">` (next section). `Counter.vue` is Options API in
  `<script lang="ts">` with a plain `export default { ... }` until PR 4.5. Do not wrap it in `defineComponent`: the
  content mapper does that for the type check, and with the wrapper in the source the Vue compiler reads every
  template name through the instance proxy, which changes what a template sees when an application has a global
  mixin (roadmap, findings of PR 3.2). A cast that claims something that is not true at runtime carries a
  `// phase 4:` comment that says what would replace it; `grep -rn "phase 4:" src` lists the ones that are left.

## Internals redesign (phase 4, ADR 0013 to 0016)

The plan with its pull requests (4.1 to 4.7) is in `docs/ROADMAP.md`. Keep to its order: a structural pull request
changes nothing that a user can observe beyond what its roadmap row names, and the fixes of ADR 0016, point 3,
come after the structure (PR 4.6), each as its own commit.

Rules for converted code (ADR 0013, 0014):

- Components are `<script setup lang="ts">`. No Options API, no mixin, no `this`, no `defineExpose`.
- Reactive logic that is shared or deserves a name is a Vue composable: a function named `use*`, called in `setup`,
  that takes props or refs and returns refs (`useCircleProps()`, `useCircle()`, `useInitialAnimation()`). Name values
  after what they are in the component: `rootProps` (what `defineProps` returns in the root), `circleProps` (the props
  as they apply to one circle), `circle` (the parsed and derived values of one circle). No "model", "source", "store"
  or "context" objects, no `create*` factories for reactive state. Parsers and radius maths are pure functions with
  plain names. Where two forms do the same job, the simpler one wins.
- A derived value reads only the props it needs. Never spread or copy the props of a circle (the one exception is
  `slotOptions`, the scope of the `circle-progress` slot); a new value is one more computed ref in `useCircle()`.
- Components declare their props with types and destructure them (`defineProps<VeProgressProps>()` in the root,
  `const { circle } = defineProps<{ circle: UseCircleReturn }>()` in an internal component). No runtime prop
  declarations. A default is a destructure default (`const { size = 200 } = defineProps<Props>()`), `withDefaults`
  is not used. `CircleContainer` keeps the props object, because the two composables read from it. A props type from another file is imported with a relative path
  (`"../types"`, not `"@/types"`): the Vue compiler reads the file itself (`compilerFs` in `vite.config.ts`) and
  cannot resolve an alias or a package without the TypeScript API, which TypeScript 7 does not have.
- No HTML comment in a template: the build keeps it and every user gets it in the DOM. A note on the template goes
  into the script.
- Runtime API of `vue` 3.2.0 only (peer range, ADR 0007): no `toValue`, `useId`, `useTemplateRef`, `defineModel`,
  `onWatcherCleanup`. Template refs are function refs (`:ref="setElement"`), never names.
  `tests/dist/vue-imports.spec.js` checks the imports of the built file against the export list of 3.2.0.

The safety net (ADR 0015), written against the v2 structure in PR 4.1:

- No test in the repository compares the whole rendered output with v2 (the owner dropped the DOM snapshots).
  A structural pull request therefore reports a comparison of the rendered DOM before and after, run locally.
  The spec for it is in the history, not in the tree: `git checkout 3e2378e -- tests/unit/parity`. Its snapshots
  describe v2. Once an approved change has altered the DOM, record them again on the base first
  (`pnpm exec vp test run --project unit tests/unit/parity -u`), then run the same command without `-u` on the
  branch. Do not commit the spec or its snapshots.
  Move formulas as they are and do not reorder an expression: the results are floating point numbers.
- `tests/dist/source-parity.spec.js`: the built file renders the same HTML as the sources for a short list of
  cases, because the build compiles `<script setup>` differently from the unit tests.
- `tests/unit/circle/animation-events.spec.js`: the `animationstart` and `animationend` listeners, which the DOM
  emulation never fires on its own.
- `tests/unit/reactivity/update-cost.spec.js`: exact counts of parser calls, radius calls, renders and mounts per
  scenario. The expected numbers are edited on purpose, so that a pull request shows its effect as their diff. A
  number that gets worse needs a reason in the pull request. The spec mocks the parser and radius modules by path:
  when one of them moves, move the mock with it, or the counts are empty for the wrong reason.
- `pnpm bench` (`tests/bench`): timings for 100 instances. A report for the pull request, never a gate, and not
  part of `pnpm test`.
- Specs mount one circle with `mountCircle(props)` (`tests/helper.js`: `CircleContainer` with these props of
  `<ve-progress>`), change them with `setCircleProps(wrapper, props)`, read a value of the circle from
  `wrapper.vm.circle` and reach a circle component with `wrapper.findComponent(Circle)`.
- The ported v2 cases stay. Edit a case only in how it mounts a component, or where the internal it reads no
  longer exists; then replace it by a case that asserts the same behaviour on the composable's result or the DOM.
  List every edited or replaced case with its reason in the pull request. Remove no case without a replacement.

## Agent skills

Skills live in `.agents/skills/` (single source). `.claude/skills` is a symlink to it, never copy skills into
`.claude/`.

| Skill                | Upstream                                                                          | Local structure                                                             |
| -------------------- | --------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| `vue`                | [antfu/skills](https://github.com/antfu/skills) `skills/vue`                      | Mirrors upstream 1:1                                                        |
| `vue-best-practices` | [vuejs-ai/skills](https://github.com/vuejs-ai/skills) `skills/vue-best-practices` | Distilled: only plugin and app-configuration guidance, refs in `reference/` |

### Updating skills

1. Check upstream for changes: `gh api "repos/<owner>/skills/commits?path=skills/<name>&per_page=5"`, compare with
   `GENERATION.md` (vue) or `metadata.version` in `SKILL.md` (vue-best-practices).
2. `vue`: replace `SKILL.md`, `GENERATION.md` and `references/*` with upstream as-is.
3. `vue-best-practices`: keep the distilled index (Plugins and App Configuration sections) and the `reference/`
   folder name. Pull in only the upstream reference files that the index links to; bump `metadata.version`.
4. Verify every link in each `SKILL.md` resolves to a non-empty file.
