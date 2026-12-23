# Architecture

How the library works on `dev` today: the path from props to SVG. The structure is that of v2.2.0 (Vue 3
Options API); the conversion to TypeScript is under way (see **Types** below). It is updated with every structural
change.

## Entry point

`src/plugin.ts` exports the plugin and the component:

- default export `install(app, name = "ve-progress")`, which registers the component under `name`,
- named exports `VeProgress` (the component) and `install`,
- type exports: the ten `VeProgress*` names of `src/types.ts`, listed one by one so that nothing else leaks.

`VeProgress` is exported with a hand-written component type (props and slots from `src/types.ts`) instead of the
type of the `.vue` file, and the entry declares it in `GlobalComponents` of `vue`, which types `<ve-progress>` and
`<VeProgress>` in the templates of an application ([ADR 0011](adr/0011-hand-written-component-type-and-declarations.md)).

`src/main.ts` and `src/App.vue` are the demo page, not part of the package. Vue is a peer dependency
(`^3.2.0`).

## Component tree

```
VueEllipseProgress.vue            root: wrapper, legend, option normalisation
├── CircleContainer.vue           one per circle: SVG, gradient defs, keyframes
│   ├── Gradient.vue              linear or radial gradient defs
│   ├── Circle.vue                full circle (default)
│   │   ├── CircleLoader.vue      loading indicator
│   │   └── FadeInTransition.vue
│   ├── HalfCircle.vue            half circle (`half` prop)
│   │   ├── HalfCircleLoader.vue
│   │   └── FadeInTransition.vue
│   └── CircleDot.vue             dot at the end of the line
└── Counter.vue                   animated legend number
```

`Circle`, `HalfCircle`, `CircleLoader`, `HalfCircleLoader` and `CircleDot` share `Circle/circleMixin.ts`. Radius maths lives in
`Circle/radiusCalculation.ts`. Props are declared in `components/interface.ts`; string-shorthand props are
parsed in `components/optionsParser.ts`.

**Types.** `src/types.ts` is the public type contract (`VeProgressProps`, `VeProgressSlots` and the value types,
[ADR 0010](adr/0010-public-type-contract.md)); the runtime prop declarations in `interface.ts` are typed against
it. `src/keywords.ts` holds the keyword lists of the string props, used by the types and by the validators.
`components/internal.ts` has the types of the internal data: the options of one circle before and after parsing.
All sources are strict TypeScript, converted in place and without restructuring
([ADR 0012](adr/0012-typescript-sources-in-place.md)): the components are still Options API, a plain
`export default { ... }` in `<script lang="ts">` that the content mapper wraps in `defineComponent` for the type
check, and the mixin is a `defineComponent` in a `.ts` file. The places where the v2 structure cannot be typed
honestly carry a cast with a `// phase 4:` comment.

## From props to SVG

1. **Props.** `VueEllipseProgress` declares all public props from `interface.ts`. Each has a type. Most have a
   default, and most have a validator that warns in development (`progress`, `legend`, `fontSize`,
   `fontColor`, `legendClass` and `legendFormatter` have no default; `data`, `fontSize`, `fontColor`,
   `legendClass`, `angle`, `legendFormatter` and the booleans have no validator).
2. **Circles list.** `circlesData` is `[$props]` for a single circle. When `data` has more than one entry it is
   one object per entry: the global props, overridden by the entry, with `multiple: true`, `emptyThickness`
   set to the entry's `thickness` (the global one if the entry has none or it is not numeric) and `data` removed.
3. **Parsing.** `normalizedCircles` runs `parseOptions` for every circle, in order. It adds `index`,
   `globalThickness`, `globalDot`, `globalGap` and `previousCircles` (gap, thickness and dot of the circles
   before it). `parseOptions` turns the shorthand strings into objects:

   | Prop                                    | Shorthand               | Parsed                                                                                                                                            |
   | --------------------------------------- | ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
   | `lineMode`                              | `"in 10"`               | `{ mode, offset }`, mode `"multiple"` when several circles                                                                                        |
   | `linePosition`, `emptyLinePosition`     | `"out 5"`               | `{ position, offset }`                                                                                                                            |
   | `animation`                             | `"rs 700 300"`          | `{ type, duration, delay }`, defaults 1000 and 400, negatives become 0                                                                            |
   | `dash`                                  | `"strict 10 0.5"`       | `{ count, spacing }`; any other string passes through as `stroke-dasharray`                                                                       |
   | `dot`                                   | `"10 red"` or an object | `{ ...styles, size, color }`; for an object the parsed `color` is always `"white"`, the object's own keys apply through the spread in `CircleDot` |
   | `thickness`, `emptyThickness`, dot size | `"5%"` or `8`           | pixels (percent of `size`)                                                                                                                        |
   | `loader`                                | object                  | colour, line, lineMode and thickness filled from the circle's options                                                                             |

   The whole list is recomputed whenever any prop changes, because `normalizedCircles` reads `$props` as a
   whole.

4. **Circle container.** `CircleContainer` gets one parsed options object. It adds a `uid` (the Vue instance
   uid), renders the `<svg>`, one `<gradient>` per colour that is a gradient object, and picks `Circle` or
   `HalfCircle`. `CircleDot` renders next to the SVG when `dot.size` is set.
5. **Circle geometry.** `circleMixin` computes the radii (`radiusCalculation.ts` depends on line mode,
   thickness, dot size, gap and `previousCircles`), the stroke dash offset from `progress` and the CSS custom
   properties. The circumference is defined by each component: `2πr` in `Circle` and `CircleLoader`, half of
   that in `HalfCircle`.
6. **Animation.** Everything animated is CSS. The keyframes live in the unscoped style block of
   `CircleContainer.vue` and read `--ep-*` custom properties set on the circle element (the `--ep-dot-*` ones on
   the dot container). The class `animation__<type>` starts the initial animation after `animation.delay`
   (skipped when `loading` is set at mount; while loading, without data or before initialisation the class is
   `animation__none`); later changes of `progress`
   are a CSS transition of `stroke-dashoffset`. `ep-animation-playing` switches the transition off while the
   keyframe animation runs (Safari workaround).
7. **Legend.** For a single circle only (`data` with more than one entry hides it), `Counter` counts from the previous to the new value with `requestAnimationFrame` and passes a
   `counterTick` to the default slot or to `legendFormatter`. Counting is JavaScript, not CSS.

## Public surface in the DOM and slots

Class names (`ep-*`) and custom properties (`--ep-*`) are public API, see the project rules. Slots:
`default` (scope `counterTick`), `legend`, `legend-caption` and the experimental `circle-progress` (scope
`attrs`, which exposes the parsed options and derived geometry).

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
  [ADR 0011](adr/0011-hand-written-component-type-and-declarations.md)).
- Package entry: `package.json` is `"type": "module"` with an `exports` map; `main`, `module`, `unpkg` and
  `jsdelivr` point to the built file, `types` and the `types` condition of `exports["."]` to the declaration,
  `sideEffects` lists it because it inserts the styles. There is no `engines`
  field: the library runs in browsers, and contributors' Node version is pinned by `.node-version`.
- Playground: `pnpm dev` (`vp dev`) serves `index.html`, `src/main.ts` and `src/App.vue`. They are not part of the
  package.
- Unit tests: `pnpm test`, Vitest 5 with `@vue/test-utils` and happy-dom, the `unit` project in `vite.config.ts`.
  14 spec files in `tests/unit`, helpers in `tests/helper.js`. `expect`, `describe` and `it` come from
  `vite-plus/test`. 11 of the files are the ported v2 suite. Three are the safety net of the internals redesign
  ([ADR 0015](adr/0015-proof-of-fine-grained-updates.md)), written against the v2 structure:
  `parity/dom-parity.spec.js` (snapshots of the rendered DOM for a matrix of props), `reactivity/update-cost.spec.js`
  (parser calls, radius calls, renders and mounts per change, with fixtures in `tests/fixtures`) and
  `circle/animation-events.spec.js`. `pnpm bench` runs `tests/bench` (timings, a report, not part of `pnpm test`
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
  compiled, not run: they check that the runtime prop declarations and the props type of the real component agree
  with `VeProgressProps`, and which values the public types accept and reject.
- Format and lint: `pnpm check` (`vp check`) runs Oxfmt and Oxlint with their default configuration
  ([ADR 0008](adr/0008-default-lint-and-format-config.md)); the `fmt` and `lint` blocks of `vite.config.ts` only
  ignore generated and mirrored files and add the `vue` plugin, which lints the `<script>` of `.vue` files (not
  the templates). Warnings do not fail the check. `pnpm lint` and `pnpm fmt` run one tool each.
- Git hooks: `vp config` (the `prepare` script) installs the dispatcher for `.vite-hooks`. `pre-commit` runs
  `vp staged` (`vp check --fix` on staged files, the `staged` block of `vite.config.ts`), `commit-msg` runs
  commitlint (`commitlint.config.cjs`).

The rest of the target stack lands in the next phase 2 PRs, see [ROADMAP.md](ROADMAP.md) and the
[ADRs](adr/README.md).
