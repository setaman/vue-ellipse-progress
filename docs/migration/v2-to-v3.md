# Migrating from v2 to v3

> Work in progress. This guide is written as changes land on `dev`. Each breaking or deprecating change adds
> an entry here in the same pull request.

v3 aims to keep v2 usage working. Every change that cannot is listed below with the reason and what to do.

## Breaking changes

Approved by the owner and recorded in [ADR 0003](../adr/0003-package-outputs-and-styles.md).

### The package is ESM only: UMD build and `veprogress` global removed

v2 shipped one file, `dist/veprogress.umd.min.js`. v3 ships `dist/veprogress.js`, an ES module. There is no UMD
and no CommonJS build.

**Who is affected:** pages that load the library with a classic `<script src=".../veprogress.umd.min.js">` tag and
use the `veprogress` global. Bundler users (Vite, webpack, Rollup, Nuxt and so on) are not affected: the imports
`import veProgress from "vue-ellipse-progress"` and `import { VeProgress, install } from "vue-ellipse-progress"`
work unchanged and still need no CSS import.

**What to do:** load the module with a module script and an import map for `vue`, or stay on
`vue-ellipse-progress@2`:

```html
<!-- v2 -->
<script src="https://unpkg.com/vue@3"></script>
<script src="https://cdn.jsdelivr.net/npm/vue-ellipse-progress/dist/veprogress.umd.min.js"></script>
<script>
  Vue.createApp(App).use(veprogress).mount("#app");
</script>

<!-- v3 -->
<script type="importmap">
  { "imports": { "vue": "https://cdn.jsdelivr.net/npm/vue@3/dist/vue.esm-browser.js" } }
</script>
<script type="module">
  import { createApp } from "vue";
  import veProgress from "https://cdn.jsdelivr.net/npm/vue-ellipse-progress@3/dist/veprogress.js";
  createApp(App).use(veProgress).mount("#app");
</script>
```

Pin the version in CDN URLs (`@2` or `@3`). An unversioned URL such as
`https://cdn.jsdelivr.net/npm/vue-ellipse-progress/dist/veprogress.umd.min.js` follows `latest` and returns 404
once v3 is `latest`.

### `require("vue-ellipse-progress")` needs ES module support

The package has `"type": "module"` and an `exports` map with one `default` condition that points to the ES module.
`require()` works only where Node can require ES modules (Node 20.19, 22.12 or newer) or where the bundler or test
runner handles ESM dependencies. Test runners that do not
handle ESM in `node_modules` need to be configured for it.

### Peer dependency `vue` is `^3.2.0` (was `^3`)

The library needs Vue 3.2.0 or newer: its compiled templates use helpers that Vue added in 3.2.0. On Vue 3.0
and 3.1 the package could not be imported in v2 either, so no working setup changes. Package managers now warn
(or fail, in strict mode) when Vue is older. Upgrade Vue to 3.2 or newer
([ADR 0007](../adr/0007-minimum-vue-version-and-closed-package.md)).

### ES2016 output, no bundled polyfills

v2 bundled Babel output with core-js polyfills. v3 is plain ES2016, the same syntax level as Vue 3's own browser
builds, and ships no polyfills (the build went from 37.5 kB to about 11.7 kB gzip). The CSS also no longer
carries vendor prefixes such as `-webkit-transform` and `-webkit-keyframes` that v2 added through Autoprefixer.
Browsers that run Vue 3 are not affected.

The built file can now also be loaded on the server without a DOM (v2 threw `document is not defined`).

### Deep imports into `dist`

`exports` closes the package: only `vue-ellipse-progress` and `vue-ellipse-progress/package.json` can be imported.
Deep imports such as `vue-ellipse-progress/dist/veprogress.umd.min.js` stop working (the file is gone anyway).
CDN URLs are not affected by `exports`. See [ADR 0007](../adr/0007-minimum-vue-version-and-closed-package.md).

### The component instance has no internals any more

Approved by the owner and recorded in [ADR 0016](../adr/0016-behaviour-changes-of-the-redesign.md), point 1.

The component is written with `<script setup>` and exposes nothing. Its data fields, computed properties and methods
of v2 (for example `normalizedCircles`, `legendHeight` or `updateLegendHeight()`) and `$refs.legend` are not there
any more. None of them was documented.

**Who is affected:** code that reads them through a template ref, `$parent` or a global
mixin, or a test that reads them from a mounted component.

**What still works:** the props are readable through a template ref as in v2 (`progressRef.value.progress`), and so
are the instance properties of Vue such as `$el` and `$props`.

**What to do:** read the values you pass in from your own state. For the rendered result use the DOM (`$el` and the
`ep-*` class names), and for the value the legend shows use the `default` slot or `legend-formatter`. To style or
replace the legend use `legend-class` and the slots.

### Objects changed in place without reactivity are no longer picked up

v2 read every prop again whenever any prop changed, so a change inside a plain (not reactive) object showed up with
the next unrelated update. v3 reads a value again only when Vue reports a change of it.

**Who is affected:** code that changes a plain `data` entry, `data` array, `loader`, `dot` or gradient object in
place and relies on another prop change to show it.

**What to do:** make the object reactive (`ref`, `reactive`) or replace it:

```js
data.value = data.value.map((entry, i) => (i === 1 ? { ...entry, progress: 70 } : entry));
```

### A `circle-progress` slot added or removed while mounted remounts the circle

The component forwards the slot only when you pass it. A slot that appears or disappears while the component is
mounted (a `v-if` on the slot template) creates that circle again, so its initial animation plays again. v2 kept the
elements.

**What to do:** if the circle must not restart, pass the slot all the time and put the condition inside it. A slot
that renders nothing shows the default circle:

```html
<template #circle-progress="{ attrs }">
  <circle
    v-if="custom"
    :r="attrs.radius"
    :cx="attrs.position"
    :cy="attrs.position"
    :style="attrs.styles"
  />
</template>
```

### A `null` entry in `data` is treated as an empty one

v2 threw on `:data="[entry, null]"`. v3 renders a circle with the props of the component for that entry.

### Wrong input that is handled differently

v3 parses a value when it is needed and reads only the options it knows. For input outside of the documented
values this changes three things:

- `null` for `linePosition` or `emptyLinePosition` (and `undefined` for them in a `data` entry) threw in v2. v3
  renders the circle as long as nothing needs the position, and throws once a fill colour (`colorFill`,
  `emptyColorFill`) or a `circle-progress` slot, whose scope holds it, does.
- Keys of `loader` other than its six options (`color`, `thickness`, `line`, `lineMode`, `opacity`, `duration`) have
  no effect on what the component draws. In v2 they reached the geometry of the loader: `:loader="{ size: 50 }"` drew a smaller loader.
- A key `index` in a `data` entry has no effect on what the component draws. In v2 it changed the position that was calculated for that circle.

**What to do:** nothing, if you pass documented values.

### No development warnings for wrong prop values

Approved by the owner and recorded in [ADR 0017](../adr/0017-typed-root-props.md).

v2 declared its props with runtime types and validators. In development, Vue logged a warning for a value of the
wrong type (`size="200"`) or the wrong format (`progress` outside -100 to 100, an unknown `line` or `animation`
keyword, a malformed `dash`, `dot`, colour or `loader`). v3 declares the props with TypeScript types only, and these
warnings are gone. The boolean props and `legend-formatter` still warn about a wrong type.

Nothing changes in what is rendered: the warnings never stopped a value from being used, and they never ran in
production. One exception: `null` for `color` or `lineMode` inside `loader` made the validator throw in development,
so nothing rendered there. It renders now as in production, with the value of the circle.

**Who is affected:** projects that relied on the console warnings to find wrong values.

**What to do:** in a TypeScript project the shipped types report most of these as errors in templates and in `h()`
(see "New: type declarations" below). In a JavaScript project, the editor still shows the types of the props.

`VeProgress.props` still lists every prop with its default, so a wrapper component can keep using it. The entries
have no `validator` any more, and a `type` only for the boolean props and `legend-formatter`.

### A string `angle` is read as a number

Approved by the owner and recorded in [ADR 0016](../adr/0016-behaviour-changes-of-the-redesign.md), point 3.

v2 used a string `angle` as text. With a dot on a full circle, `angle="45"` placed the dot at a wrong position
(`rotate(4590180deg)` at 50 percent), and with a unit (`angle="45deg"`) nothing was rotated. v3 reads the number:
both rotate the circle and the dot by 45 degrees. A value that is no number stays `-90`. The `circle-progress`
slot gets `attrs.angle` as you pass it, as before.

**Who is affected:** applications that pass an `angle` with a unit, which had no effect so far. A unit other than
degrees is not converted: `"1turn"` rotates by 1 degree.

**What to do:** pass the number of degrees you want, or remove the `angle` to keep the default of `-90`.

### `:legend="0"` shows `0`

Approved by the owner and recorded in [ADR 0016](../adr/0016-behaviour-changes-of-the-redesign.md), point 3.

v2 took the number `0` as no legend and showed the progress (the string `"0"` worked). v3 shows `0`. An empty string,
`null` and `undefined` still mean that no legend is given.

**Who is affected:** applications that pass `:legend="0"` to get the progress as the legend.

**What to do:** pass `null`, or no `legend` at all.

### A loader `opacity` of `0` is kept

Approved by the owner and recorded in [ADR 0016](../adr/0016-behaviour-changes-of-the-redesign.md), point 3.

v2 replaced `loader: { opacity: 0 }` with the default `0.55`. v3 draws the loader with opacity `0`, so it is
invisible. A missing or negative value is still `0.55`. A `duration` of `0` still means that none is set (1000 ms).

**Who is affected:** applications that pass `opacity: 0` and expect to see the loader.

**What to do:** remove the `opacity` to keep the default, or pass the value you want.

### A strict `dash` without a count or a spacing renders no dash array

Approved by the owner and recorded in [ADR 0016](../adr/0016-behaviour-changes-of-the-redesign.md), point 3.

For `dash="strict …"` with a count or spacing that is zero, missing or not a number, v2 rendered
`stroke-dasharray="[object Object]"` on the empty line, which browsers ignore. v3 renders no `stroke-dasharray`. The
line looks the same. In the `circle-progress` slot, `attrs.emptyDasharray` is `undefined` where it was the parsed
object `{ count, spacing }`.

**Who is affected:** slot code that reads `count` or `spacing` from `attrs.emptyDasharray`, and tests or CSS selectors
that match the attribute.

**What to do:** slot code finds the parsed object in `attrs.dash`.

### Gradients render `aria-hidden`

Approved by the owner and recorded in [ADR 0016](../adr/0016-behaviour-changes-of-the-redesign.md), point 3.

v2 wrote the attribute `area-hidden="true"`, a typo, on the `<linearGradient>` and `<radialGradient>` elements. v3
writes `aria-hidden="true"`.

**Who is affected:** snapshot tests and selectors that match the old attribute.

**What to do:** update the snapshot or the selector.

### The legend counts once when its value changes during the initial delay

Approved by the owner and recorded in [ADR 0019](../adr/0019-fixes-of-the-legend-count.md), point 1.

The counter waits for the delay of the `animation` before its first count. When the legend value (`legend`, else
`progress`) changed during that wait, v2 counted to the new value at once and started a second count when the delay
was over: from `50` to `60` the legend reached `60`, ran on to about `118` and jumped back. v3 counts once, at once,
to the new value.

**Who is affected:** tests or a `legend-formatter` that saw the values of the second count.

**What to do:** nothing.

### A legend value that differs by `0.1` or less is shown

Approved by the owner and recorded in [ADR 0019](../adr/0019-fixes-of-the-legend-count.md), point 2.

v2 did not count over a difference of `0.1` or less and did not show the new value either, unless the duration of
the `animation` was `0`: `:legend="0.05"` showed `0.00`, and a change from `1.00` to `1.05` stayed at `1.00`. v3
shows the new value at once, without a count.

**Who is affected:** applications with a legend (or a `progress` without a `legend`) that is `0.1` or less, or that
changes by `0.1` or less. They now show the value they pass.

**What to do:** nothing.

## New: type declarations

v3 ships its own TypeScript declarations (`dist/veprogress.d.ts`), v2 had none. Nothing changes at runtime and
JavaScript projects are not affected. The types follow what v2 accepts
([ADR 0010](../adr/0010-public-type-contract.md)), and they work with Vue 3.2 and newer and TypeScript 4.5 and
newer ([ADR 0011](../adr/0011-hand-written-component-type-and-declarations.md)).

**What you get:** typed props, slots and exports, with the documentation of each prop in the editor. The string
props check their keyword and leave the rest open, so `animation="rs 700 300"`, `line-mode="in 10"` and
`line-position="out"` complete in the editor, and a typo such as `animation="bounse"` is an error. `<ve-progress>`
and `<VeProgress>` are typed in templates without any setup. Exported types: `VeProgressProps`, `VeProgressSlots`,
`VeProgressData`, `VeProgressGradient`, `VeProgressDot`, `VeProgressLoader`, `VeProgressCounterTick`,
`VeProgressCircleAttrs`, `VeProgressAnimation`, `VeProgressLineMode` and `VeProgressLinePosition`.

The scope of the `circle-progress` slot is typed: `attrs` is a `VeProgressCircleAttrs`
([ADR 0016](../adr/0016-behaviour-changes-of-the-redesign.md), point 2). It types `radius`, `position`,
`circumference`, `strokeDashOffset`, `calculateProgressOffset`, `class`, `animationClass`, `styles`, `baseStyles`,
`color`, `emptyColor`, `thickness`, `line`, `emptyRadius`, `emptyDasharray`, `size` and `progress`. Every other key
is still readable and has the type `any`.

**What can show up as a type error after the upgrade** in a TypeScript project, in templates (`vue-tsc` or the
editor) and in code such as `h(VeProgress, { ... })`. All of these were already wrong or unchecked in v2:

- A number or boolean prop written as a plain attribute with a value. `size="200"` passes the string `"200"`,
  and v2 already logged a Vue warning for it. Bind the value: `:size="200"`, `:loading="true"`. This applies to
  `progress`, `size` and `gap` and to the boolean props (`loading`, `determinate`, `no-data`, `half`, `reverse`,
  `hide-legend`). A boolean attribute without a value (`<ve-progress loading />`) is fine, and so are props that
  accept strings, such as `thickness="5%"` or `legend="12,5"`.
- A keyword prop that gets its value from a variable of type `string`. Type the variable with the exported type:

  ```ts
  import type { VeProgressAnimation } from "vue-ellipse-progress";
  const animation: VeProgressAnimation = "rs 700 300";
  ```

- An entry of `data` with a value of the wrong type (`{ progress: "50" }`) or, in an object written in place,
  with a property that is not a prop. v2 does not check the entries at all; v3 types them like the props of the
  component (without `data`).
- A template ref to the component that reads the instance, such as `progressRef.value.$el`. The component type
  has `$props` and `$slots` only, because the instance was never public API. For the root element, cast the ref:
  `(progressRef.value as ComponentPublicInstance).$el`.

- Slot code that uses a typed key of `attrs` in the `circle-progress` slot in a way that does not fit every value of
  the key. `attrs.color.toUpperCase()` is an error because `color` can be a gradient, and `attrs.size * 2` because
  `size` can be `null` or `undefined`.

**If the project wrote its own types for the package, remove them:** a `declare module "vue-ellipse-progress"`
shim and your own `GlobalComponents` line for `VeProgress`. The package brings both now. Mostly a leftover does
not raise an error but silently wins over the shipped types, so imports stay `any` or templates stay unchecked.
An error shows up only with `skipLibCheck: false`, and then partly inside the declaration file of the package.

**Another component name:** `app.use(veProgress, "my-progress")` registers the component under your name. The
shipped declaration only knows the default name, so add one line for yours, in any `.d.ts` or `.ts` file of the
project:

```ts
import type { VeProgress } from "vue-ellipse-progress";

declare module "vue" {
  interface GlobalComponents {
    MyProgress: typeof VeProgress;
  }
}
```

The declaration of the default name is always there once the package is imported somewhere in the project, also
when you register the component locally or under another name only.

## Deprecations

None yet.

## Changes needed in the documentation site

The user-facing docs live in `setaman/vue-ellipse-progress-docs`. Needed changes are collected here.

- Change the CDN instructions: module script and import map instead of the script tag and the `veprogress`
  global (see the first breaking change above). Recommend pinned versions.
- Say that the package includes TypeScript declarations, list the exported types and show how to type a custom
  component name (section "New: type declarations" above).
- Check the examples for number props written as plain attributes (`size="200"`, `progress="50"`, `gap="10"`)
  and change them to bindings (`:size="200"`): they are type errors now and were Vue warnings before.
- Document the typed keys of the `circle-progress` slot scope with their types (`VeProgressCircleAttrs`, section
  "New: type declarations" above), and that the other keys are internals that a later major version may remove.
- Say that the internals of the component are not reachable through a template ref (section "The component
  instance has no internals any more" above), in case an example reads one.
- Say that an object passed as a prop (`data`, `color`, `loader`, `dot`) has to be reactive or replaced to be
  picked up (section "Objects changed in place without reactivity are no longer picked up" above).
