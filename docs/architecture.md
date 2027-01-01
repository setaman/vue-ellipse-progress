# Architecture

How the library works on `dev` today: the path from props to SVG. All components are `<script setup lang="ts">`
([ADR 0013](adr/0013-script-setup-and-composables.md)) and work with composables. It is updated with every
structural change.

## Entry point

`src/plugin.ts` exports the plugin and the component:

- default export `install(app, name = "ve-progress")`, which registers the component under `name`,
- named exports `VeProgress` (the component) and `install`,
- type exports: the eleven `VeProgress*` names of `src/types.ts`, listed one by one so that nothing else leaks.

`VeProgress` is exported with a hand-written component type (props and slots from `src/types.ts`) instead of the
type of the `.vue` file, and the entry declares it in `GlobalComponents` of `vue`, which types `<ve-progress>` and
`<VeProgress>` in the templates of an application ([ADR 0011](adr/0011-hand-written-component-type-and-declarations.md)).

`src/main.ts` and `src/App.vue` are the demo page, not part of the package. Vue is a peer dependency
(`^3.2.0`).

## Component tree

```
VueEllipseProgress.vue            root: wrapper, legend, the list of previous circles
├── CircleContainer.vue           one per circle: props and values of the circle, SVG, gradient defs, keyframes
│   ├── Gradient.vue              linear or radial gradient defs
│   ├── Circle.vue                full circle (default)
│   │   ├── CircleLoader.vue      loading indicator
│   │   └── FadeInTransition.vue
│   ├── HalfCircle.vue            half circle (`half` prop)
│   │   ├── HalfCircleLoader.vue
│   │   └── FadeInTransition.vue
│   └── CircleDot.vue             dot at the end of the line
└── Counter.vue                   animated legend number (the count is in useCounter.ts)
```

`Circle`, `HalfCircle`, `CircleLoader`, `HalfCircleLoader` and `CircleDot` take one prop, `circle`, the values of
`Circle/useCircle.ts`. Radius maths lives in `Circle/radiusCalculation.ts`. The root and `CircleContainer` work
through the composables `Circle/useCircleProps.ts` and `Circle/useCircle.ts` (with `stableComputed.ts`, see below).
The root destructures its typed props with their defaults
(`const { size = 200, ... } = defineProps<VeProgressProps>()`); string-shorthand props are parsed by the functions of
`components/optionsParser.ts`.

**Types.** `src/types.ts` is the public type contract (`VeProgressProps`, `VeProgressSlots` and the value types,
[ADR 0010](adr/0010-public-type-contract.md)), and the root component declares its props with it. `RootProps` in
`components/internal.ts` is the same type with every prop that has a default set. `src/keywords.ts` holds the keyword
lists of the string props, from which the types are derived.
`components/internal.ts` has the types of the internal data: the props of the root, the results of the parsers and
what the radius calculation reads. All sources are strict TypeScript
([ADR 0012](adr/0012-typescript-sources-in-place.md)).

## From props to SVG

1. **Props.** `VueEllipseProgress` declares all public props by destructuring them with their defaults,
   `const { size = 200, ... } = defineProps<VeProgressProps>()` (`progress`, `legend`, `fontSize`, `fontColor`,
   `legendClass` and `legendFormatter` have none). Values are not
   validated at runtime. The build (`isProduction`) keeps a runtime type only for the booleans and `legendFormatter`, so in an
   application Vue warns about a wrong type of those props alone.
2. **Circles list.** The root renders one `CircleContainer` per circle: one, or one per entry when `data` has more
   than one. It passes its `$props` (`rootProps`), the `index` and `previousCircles`, and parses no options of
   a circle. `previousCircles` is a computed list of gap, thickness in pixels and parsed dot of every circle, empty
   for a single circle. It reads only `gap`, `thickness`, `dot` and `size` of the entries and the root, and stays
   the same array while its content is the same, so a `progress` change neither recomputes it nor renders a
   container.
3. **Circle props and values.** `CircleContainer` calls the two composables (see below).
   `useCircleProps()` gives the props as they apply to its circle (the root props, with the entry's own keys on
   top). `useCircle()` parses the shorthand strings and derives the values, each in its own `computed`, with the
   pure functions of `optionsParser.ts` (`angle` is read as a number, `-90` when it is none):

   | Prop                                    | Shorthand               | Parsed                                                                                                                                            |
   | --------------------------------------- | ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
   | `lineMode`                              | `"in 10"`               | `{ mode, offset }`, mode `"multiple"` when several circles                                                                                        |
   | `linePosition`, `emptyLinePosition`     | `"out 5"`               | `{ position, offset }`                                                                                                                            |
   | `animation`                             | `"rs 700 300"`          | `{ type, duration, delay }`, defaults 1000 and 400, negatives become 0                                                                            |
   | `dash`                                  | `"strict 10 0.5"`       | `{ count, spacing }`, no `stroke-dasharray` when one of the two is zero or no number; any other string passes through as `stroke-dasharray`       |
   | `dot`                                   | `"10 red"` or an object | `{ ...styles, size, color }`; for an object the parsed `color` is always `"white"`, the object's own keys apply through the spread in `CircleDot` |
   | `thickness`, `emptyThickness`, dot size | `"5%"` or `8`           | pixels (percent of `size`)                                                                                                                        |
   | `loader`                                | object                  | line, lineMode and thickness filled from the circle's options; colour: see `loaderColorOption`                                                    |

4. **Circle container.** `CircleContainer` renders the `<svg>`, one `<gradient>` per colour that is a gradient
   object, and picks `Circle` or `HalfCircle`. `CircleDot` renders next to the SVG when `dot.size` is set. All three
   get the same `circle` object, so each renders again only when a value that its template reads changes. The
   gradient ids use the container's instance uid. The `circle-progress` slot is forwarded (by the root and the
   container) only when the application passed it, and `Circle` builds its scope only then.
5. **Circle geometry.** `useCircle()` computes the radii (`radiusCalculation.ts` depends on line mode, thickness,
   dot size, gap and `previousCircles`), the circumference (`2πr`, half of that for a half circle), the stroke dash
   offset from `progress` and the CSS custom properties. `Circle` and `HalfCircle` draw the progress line with
   `Circle/useProgressLine.ts`: its classes, its styles and the handler of the animation events. The loaders have their own
   radius, from the loader's thickness and line mode.
6. **Animation.** Everything animated is CSS. The keyframes live in the unscoped style block of
   `CircleContainer.vue` and read `--ep-*` custom properties set on the circle element (the `--ep-dot-*` ones on
   the dot container). The class `animation__<type>` starts the initial animation after `animation.delay`
   (`Circle/useInitialAnimation.ts`, one delay per circle component; skipped when `loading` is set at mount; while
   loading, without data or before initialisation the class is `animation__none`); later changes of `progress`
   are a CSS transition of `stroke-dashoffset`. `ep-animation-playing` switches the transition off while the
   keyframe animation runs (Safari workaround).
7. **Legend.** For a single circle only (`data` with more than one entry hides it), `Counter` shows `legend`, also
   `0`, and `progress` when no legend is given. It counts from the
   previous to the new value with `requestAnimationFrame` (`useCounter.ts`) and passes a `counterTick` to the
   slot content of the root: the result of `legendFormatter`, else the default slot of the application, else the
   formatted value. Whether the formatter returns HTML is decided once, from what it returns for a zeroed
   `counterTick`. The root always forwards this content, so `Counter` renders with the root, as in v2
   ([ADR 0018](adr/0018-legend-slot-always-forwarded.md)). Counting is JavaScript, not CSS.

## The composables of a circle

The two composables of [ADR 0014](adr/0014-use-circle-composables.md) take a circle from its props to its values.
`CircleContainer` calls both.

- `Circle/useCircleProps.ts`: `useCircleProps(container)` takes `{ rootProps, index }` and returns the props as
  they apply to one circle, a `shallowReactive` object kept equal to `{ ...rootProps, ...entry }` by a synchronous
  watcher. A reader is notified only when its own key changes.
- `Circle/useCircle.ts`: `useCircle(circleProps, container, uid)` returns the parsed props and the values that a
  component's template or script reads, each a `computed`. The values for several circles (`multiple`,
  `previousCircles` up to this one, `globalThickness`, `globalGap`, `globalDot`) are among them, for the
  `circle-progress` slot. `container` is `{ rootProps, index, previousCircles }`,
  `uid` makes the gradient ids unique. It has no lifecycle hooks and calculates nothing before a value is read.
  `customProperties` holds the `--ep-*` properties of the progress line. The loader's thickness, line mode and line are
  read from the parsed `loader`, which does not depend on the circle's `color`; `loaderColorOption` adds that.
  `slotOptions` is the options object of v2 that the slot hands out
  ([ADR 0016](adr/0016-behaviour-changes-of-the-redesign.md), point 2): it reads every prop of the circle.
  State that is not a prop (the initial delay, the running animation) stays in the components, which combine it
  with `isProgressShown`, `progressOffset`, `circumference`, `dotStart`, `dotEnd` and `animation`.
- `Circle/useInitialAnimation.ts`: `isInitialized` turns true after the delay of the initial animation. Used by
  `Circle`, `HalfCircle` and `CircleDot`, each with its own state.
- `Circle/useProgressLine.ts`: what `Circle` and `HalfCircle` share for the progress line (`animationClass`,
  `strokeDashOffset`, `styles` and `toggleIsAnimationPlaying`, which their templates bind to `animationstart` and
  `animationend` of the progress element).
- `stableComputed.ts`: a `computed` that keeps its previous object while the content is the same. Used for
  the parsed objects.

What each value may read, directly or through other values. A plain name is a prop of the circle
(`circleProps`), `root.` a prop of the root, `index` and `previousCircles` are props of `CircleContainer`. The test
`tests/unit/composables/use-circle-dependencies.spec.js` fails when a value reads anything else or when this table
differs from its own.

| Values                                                            | Read                                                                                                                                               |
| ----------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `multiple`                                                        | `root.data`                                                                                                                                        |
| `previousCircles`                                                 | `index`, `previousCircles`                                                                                                                         |
| `globalThickness`                                                 | `root.thickness`, `size`                                                                                                                           |
| `globalGap`                                                       | `root.gap`                                                                                                                                         |
| `globalDot`                                                       | `root.dot`, `size`                                                                                                                                 |
| `size`, `position`                                                | `size`                                                                                                                                             |
| `line`                                                            | `line`                                                                                                                                             |
| `half`, `dotContainerFullRotationDeg`                             | `half`                                                                                                                                             |
| `loading`                                                         | `loading`                                                                                                                                          |
| `reverse`                                                         | `reverse`                                                                                                                                          |
| `thickness`                                                       | `thickness`, `size`                                                                                                                                |
| `emptyThickness`                                                  | `emptyThickness`, `thickness`, `size`, `root.data`, `root.thickness`                                                                               |
| `dot`                                                             | `dot`, `size`                                                                                                                                      |
| `dash`                                                            | `dash`                                                                                                                                             |
| `lineMode`                                                        | `lineMode`, `root.data`                                                                                                                            |
| `linePosition`                                                    | `linePosition`                                                                                                                                     |
| `emptyLinePosition`                                               | `emptyLinePosition`                                                                                                                                |
| `animation`, `animationDuration`                                  | `animation`                                                                                                                                        |
| `loader`                                                          | `loader`, `line`, `lineMode`, `thickness`, `size`, `root.data`                                                                                     |
| `progress`                                                        | `progress`                                                                                                                                         |
| `angle`                                                           | `angle`                                                                                                                                            |
| `radius`, `emptyRadius`, `path`, `emptyPath`, `dotContainerSize`  | `size`, `thickness`, `emptyThickness`, `dot`, `lineMode`, `gap`, `root.data`, `root.thickness`, `root.dot`, `root.gap`, `index`, `previousCircles` |
| `fillRadius`, `fillPath`                                          | what `radius` reads, `linePosition`                                                                                                                |
| `emptyFillRadius`, `emptyFillPath`                                | what `radius` reads, `emptyLinePosition`                                                                                                           |
| `circumference`                                                   | what `radius` reads, `half`                                                                                                                        |
| `dataIsAvailable`                                                 | `progress`, `noData`                                                                                                                               |
| `isProgressShown`                                                 | `progress`, `noData`, `loading`                                                                                                                    |
| `isLoading`                                                       | `progress`, `noData`, `loading`, `determinate`                                                                                                     |
| `progressOffset`, `customProperties`                              | what `radius` reads, `half`, `progress`                                                                                                            |
| `emptyDasharray`                                                  | what `radius` reads, `dash`                                                                                                                        |
| `isColorGradient`, `color`                                        | `color`                                                                                                                                            |
| `isColorFillGradient`, `colorFill`, `hasColorFill`                | `colorFill`                                                                                                                                        |
| `isEmptyColorGradient`, `emptyColor`                              | `emptyColor`                                                                                                                                       |
| `isEmptyColorFillGradient`, `emptyColorFill`, `hasEmptyColorFill` | `emptyColorFill`                                                                                                                                   |
| `dotStart`                                                        | `angle`, `half`                                                                                                                                    |
| `dotEnd`                                                          | `angle`, `half`, `progress`                                                                                                                        |
| `dotContainerAnimationStyle`                                      | `animation`, `angle`, `half`, `progress`                                                                                                           |
| `dotStyle`                                                        | `dot`, `size`, `progress`, `noData`, `loading`, `animation`                                                                                        |
| `loaderRadius`, `loaderPath`                                      | what `radius` reads, `loader`, `line`                                                                                                              |
| `loaderPosition`, `loaderCircumference`                           | what `radius` reads, `loader`, `line`, `half`                                                                                                      |
| `loaderColorOption`, `isLoaderColorGradient`, `loaderColor`       | `loader`, `color`                                                                                                                                  |
| `loaderOpacity`                                                   | `loader`, `opacity`                                                                                                                                |
| `loaderDuration`                                                  | `loader`, `duration`                                                                                                                               |
| `loaderAnimationDuration`                                         | `loader`, `duration`, `half`                                                                                                                       |
| `slotOptions`                                                     | every prop, `index`, `previousCircles`, `root.data`, `root.thickness`, `root.dot`, `root.gap`                                                      |

`opacity` and `duration` in the last rows are not props. v2 hands the loader the options of its circle with the
loader options on top, so these two keys of a `data` entry reach the loader when `loader` has none. `useCircle()`
keeps that.

## The composable of the legend

`useCounter.ts`: `useCounter(value, animation, loading)` takes three getters and returns `counterTick`, a `computed`
of the type `VeProgressCounterTick`. A new `value` starts a count from the value shown now. The first count waits for
the delay of the `animation`, unless the component is loading at mount or the duration is `0`; a value that changes
during that wait counts at once, and the delayed count is dropped. A difference of `0.1` or less is not counted: the
new value is shown at once. The pending timer and animation frame are released on unmount.

## Public surface in the DOM and slots

Class names (`ep-*`) and custom properties (`--ep-*`) are public API, see the project rules. Slots:
`default` (scope `counterTick`), `legend`, `legend-caption` and the experimental `circle-progress` (scope
`attrs`, which exposes the parsed options and derived geometry, built by `Circle` and typed as
`VeProgressCircleAttrs`).

## Styles

Styles are SCSS blocks in the single-file components: `CircleContainer.vue` is unscoped, `VueEllipseProgress`,
`Circle` and some others are scoped, `Counter` and `Gradient` have none. `src/styles/animations.scss` is not
imported anywhere; it is a stale duplicate of the keyframes.

The build extracts the CSS and `build/inline-styles.ts` folds it back into the entry chunk of
`dist/veprogress.js`. When the module is evaluated in a browser it inserts one `<style data-vep-css="<hash>">`
element into `document.head`, unless an element with the same hash of the CSS exists already (so a second copy of
the same build adds nothing, while another version brings its own, differently scoped styles). Without a
`document` (server rendering) it does nothing. The attribute is an implementation detail, not public API. So there is no CSS file to import ([ADR 0003](adr/0003-package-outputs-and-styles.md)).

## Build, tests and tooling

Vite+ (`vp`) is the entry point, configured in `vite.config.ts` ([ADR 0002](adr/0002-vite-plus-toolchain.md)).

- Build: `pnpm build` (`vp pack`, tsdown on Rolldown) compiles `src/plugin.ts` with `unplugin-vue` and
  `sass-embedded` to one file, `dist/veprogress.js`: ESM, syntax level ES2016, not minified, `vue` is the only
  import ([ADR 0003](adr/0003-package-outputs-and-styles.md)). The styles are folded in by
  `build/inline-styles.ts`. The same build writes `dist/veprogress.d.ts` from `src/plugin.ts`, `src/types.ts` and
  `src/keywords.ts` through `tsconfig.build.json` (isolated declarations, no type checker, build only;
  [ADR 0011](adr/0011-hand-written-component-type-and-declarations.md)). Both Vue plugins
  (build, and dev server and tests) get file system access (`compilerFs`) to read the imported props type of the
  root component.
- Package entry: `package.json` is `"type": "module"` with an `exports` map; `main`, `module`, `unpkg` and
  `jsdelivr` point to the built file, `types` and the `types` condition of `exports["."]` to the declaration,
  `sideEffects` lists it because it inserts the styles. There is no `engines`
  field: the library runs in browsers, and contributors' Node version is pinned by `.node-version`.
- Playground: `pnpm dev` (`vp dev`) serves `index.html`, `src/main.ts` and `src/App.vue`. They are not part of the
  package.
- Unit tests: `pnpm test`, Vitest 5 with `@vue/test-utils` and happy-dom, the `unit` project in `vite.config.ts`.
  16 spec files in `tests/unit`, helpers in `tests/helper.js`. `expect`, `describe` and `it` come from
  `vite-plus/test`. 11 of the files are the ported v2 suite. Two were added for the internals redesign
  ([ADR 0015](adr/0015-proof-of-fine-grained-updates.md)), written against the v2 structure:
  `reactivity/update-cost.spec.js` (parser calls, radius calls, renders and mounts per change, with fixtures in
  `tests/fixtures`) and `circle/animation-events.spec.js`. Three in `tests/unit/composables` test the composables
  without mounting a component. `pnpm bench` runs `tests/bench` (timings, a report, not part of `pnpm test`
  or CI).
- Tests of the built package: `pnpm test:dist` (the `dist` project, run after `pnpm build`). `tests/dist` loads
  `dist/veprogress.js` and checks the exports, that the styles are inserted exactly once without a CSS import
  (and match the components' scope ids), server rendering without a DOM, resolution through the `exports` map in
  Node, closed deep imports, the package metadata and the declaration file (its imports from `vue`, its export names).
  `vue-imports.spec.js` checks that the built file imports only what `vue` 3.2.0 exports (the list is a fixture) and
  `source-parity.spec.js` that it renders the same HTML as the sources.
  `pnpm publint` lints the package.
- Type tests of the built declaration: `pnpm test:types` (after `pnpm build`) runs `tsc` on `tests/dist-types`,
  which imports the package by its name and has only `dist/veprogress.d.ts` in the program: exports, props, slots,
  `h()`, `app.use`, and `.vue` fixtures with local and global usage. `pnpm attw` runs Are the Types Wrong on the
  packed tarball (`--profile esm-only`).
- Type check: `pnpm typecheck` runs `tsc --noEmit --runExternalCode` (TypeScript 7 with `@vue/content-mapper`,
  [ADR 0004](adr/0004-typescript-7-and-vue-type-checking.md)) on three configurations: `tsconfig.json` for the
  library sources (ES2016 and DOM, no Node types), `tsconfig.node.json` for `vite.config.ts`, `build/` and
  `tests/helper.js`, and `tests/types/tsconfig.json` for the type tests. The type tests in `tests/types` are
  compiled, not run: they check that the props type of the real component agrees with `VeProgressProps`, and which
  values the public types accept and reject.
- Format and lint: `pnpm check` (`vp check`) runs Oxfmt and Oxlint with their default configuration
  ([ADR 0008](adr/0008-default-lint-and-format-config.md)); the `fmt` and `lint` blocks of `vite.config.ts` only
  ignore generated and mirrored files and add the `vue` plugin, which lints the `<script>` of `.vue` files (not
  the templates). Warnings do not fail the check. `pnpm lint` and `pnpm fmt` run one tool each.
- Git hooks: `vp config` (the `prepare` script) installs the dispatcher for `.vite-hooks`. `pre-commit` runs
  `vp staged` (`vp check --fix` on staged files, the `staged` block of `vite.config.ts`), `commit-msg` runs
  commitlint (`commitlint.config.cjs`).

The rest of the target stack lands in the next phase 2 PRs, see [ROADMAP.md](ROADMAP.md) and the
[ADRs](adr/README.md).
