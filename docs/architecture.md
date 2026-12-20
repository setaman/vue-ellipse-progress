# Architecture

How the library works on `dev` today: the path from props to SVG. This describes the v2.2.0 code (Vue 3
Options API, plain JavaScript). It is updated with every structural change.

## Entry point

`src/plugin.js` exports the plugin and the component:

- default export `install(app, name = "ve-progress")`, which registers the component under `name`,
- named exports `VeProgress` (the component) and `install`.

`src/main.js` and `src/App.vue` are the demo page, not part of the package. Vue is a peer dependency
(`^3`).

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

`Circle.vue` and `HalfCircle.vue` share `Circle/circleMixin.js`. Radius maths lives in
`Circle/radiusCalculation.js`. Props are declared in `components/interface.js`; string-shorthand props are
parsed in `components/optionsParser.js`.

## From props to SVG

1. **Props.** `VueEllipseProgress` declares all public props from `interface.js`, each with a type, a default
   and a validator that warns in development.
2. **Circles list.** `circlesData` is `[$props]` for a single circle. When `data` has more than one entry it is
   one object per entry: the global props, overridden by the entry, with `multiple: true`, `emptyThickness`
   locked to `thickness` and `data` removed.
3. **Parsing.** `normalizedCircles` runs `parseOptions` for every circle, in order. It adds `index`,
   `globalThickness`, `globalDot`, `globalGap` and `previousCircles` (gap, thickness and dot of the circles
   before it). `parseOptions` turns the shorthand strings into objects:

   | Prop | Shorthand | Parsed |
   | --- | --- | --- |
   | `lineMode` | `"in 10"` | `{ mode, offset }`, mode `"multiple"` when several circles |
   | `linePosition`, `emptyLinePosition` | `"out 5"` | `{ position, offset }` |
   | `animation` | `"rs 700 300"` | `{ type, duration, delay }`, defaults 1000 and 400, negatives become 0 |
   | `dash` | `"strict 10 0.5"` | `{ count, spacing }`; any other string passes through as `stroke-dasharray` |
   | `dot` | `"10 red"` or an object | `{ ...styles, size, color }` |
   | `thickness`, `emptyThickness`, dot size | `"5%"` or `8` | pixels (percent of `size`) |
   | `loader` | object | colour, line, lineMode and thickness filled from the circle's options |

   The whole list is recomputed whenever any prop changes, because `normalizedCircles` reads `$props` as a
   whole.
4. **Circle container.** `CircleContainer` gets one parsed options object. It adds a `uid` (the Vue instance
   uid), renders the `<svg>`, one `<gradient>` per colour that is a gradient object, and picks `Circle` or
   `HalfCircle`. `CircleDot` renders next to the SVG when `dot.size` is set.
5. **Circle geometry.** `circleMixin` computes the radii (`radiusCalculation.js` depends on line mode,
   thickness, dot size, gap and `previousCircles`), the circumference, the stroke dash offset from `progress`
   and the CSS custom properties.
6. **Animation.** Everything animated is CSS. The keyframes live in the unscoped style block of
   `CircleContainer.vue` and read `--ep-*` custom properties set on the circle element. The class
   `animation__<type>` starts the initial animation after `animation.delay`; later changes of `progress`
   are a CSS transition of `stroke-dashoffset`. `ep-animation-playing` switches the transition off while the
   keyframe animation runs (Safari workaround).
7. **Legend.** `Counter` counts from the previous to the new value with `requestAnimationFrame` and passes a
   `counterTick` to the default slot or to `legendFormatter`. Counting is JavaScript, not CSS.

## Public surface in the DOM and slots

Class names (`ep-*`) and custom properties (`--ep-*`) are public API, see the project rules. Slots:
`default` (scope `counterTick`), `legend`, `legend-caption` and the experimental `circle-progress` (scope
`attrs`, which exposes the parsed options and derived geometry).

## Styles

Styles are SCSS in the single-file components (`CircleContainer.vue` unscoped, the others scoped) plus
`src/styles/animations.scss`. The Vue CLI build injects them at runtime (`css.extract: false`), so there is
no CSS file to import.

## Build and tests (v2 tooling)

- Build: `vue-cli-service build --target lib --formats umd-min --name veprogress ./src/plugin.js` writes
  `dist/veprogress.umd.min.js`.
- Tests: Mocha and Chai through `vue-cli-service test:unit`, with `@vue/test-utils` and jsdom. 11 spec files
  in `tests/unit`, helpers in `tests/helper.js`.
- Lint: ESLint 7 and Prettier through `vue-cli-service lint`.

The target stack replaces all of this, see [ROADMAP.md](ROADMAP.md) and the [ADRs](adr/README.md).
