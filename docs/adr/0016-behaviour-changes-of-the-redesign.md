# 0016. What users can notice: instance internals, `circle-progress` slot scope, fixed and kept v2 behaviour

- Status: Accepted (owner approval on 2026-12-23, as proposed: the break of point 1 and the fixes of point 3 included)
- Date: 2026-12-22

## Context

The redesign of [ADR 0013](0013-script-setup-and-composables.md) and [ADR 0014](0014-use-circle-composables.md)
is internal. Props, defaults, validators, slots, class names and custom properties stay, and the DOM parity
snapshots of [ADR 0015](0015-proof-of-fine-grained-updates.md) hold the rendered output to v2. Some things
cannot stay as they are, or should not:

1. **The component instance.** With the Options API a template ref to `<ve-progress>` reaches every data
   field, computed property and method (`normalizedCircles`, `legendHeight`, `updateLegendHeight()` and so on).
   None of it was documented, and the v3 types expose only `$props` and `$slots` (ADR 0011). In a
   `<script setup>` component these are local variables.
2. **The `circle-progress` slot** (2.2.0, experimental). Its scope `attrs` is the internal parsed options object
   of v2 with derived values on top: 47 keys for a single circle. The documentation site describes `radius`,
   `position`, `circumference`, `styles`, `strokeDashOffset`, `calculateProgressOffset`, `class` and
   `animationClass`, its examples also read `color`, `thickness`, `line`, `emptyColor` and `baseStyles`, and it
   says that the slot "exposes all the (parsed) props passed to the component" and invites to inspect `attrs`.
   The public type is `Record<string, any>`. The redesign has no options object any more. The roadmap requires
   this contract to be decided before the internals change.
3. **Faults of v2** that phases 1 to 3 recorded for this phase (roadmap, findings). Some are invisible, some
   change what is rendered in an edge case. The ones listed below were reproduced on `dev` on 2026-12-22.
4. **Side effects** of updating only what changed.

The project rule: no silent change. Everything a user can notice is listed here for the owner's approval, and
each item gets its entry in the migration guide in the pull request that lands it.

Not proposed in this phase: new prop formats (for example objects next to the shorthand strings). "Props
redesign" is read as the redesign of how props flow through the component. New formats would be additive and
can come in a 3.x minor release without a break.

## Decision

### 1. Instance internals are gone (breaking for undocumented use)

Nothing is exposed with `defineExpose`. Through a template ref, `$parent` or a global mixin, the props are still
readable as in v2. The data fields, computed properties and methods of v2, and `$refs.legend`, are not: code
that reads `normalizedCircles` or calls `updateLegendHeight()` stops working. A test of the built file pins
this. Migration guide: a breaking change for undocumented use.

### 2. The `circle-progress` slot scope keeps its content and gets a type (no break)

`attrs` keeps all keys of the v2 object with their v2 values (one exception, below the table), the internals
included, built from `circleProps` and `circle` only when the slot is used. The scope dump is part of the DOM parity snapshots. The public types get the interface
`VeProgressCircleAttrs` (an eleventh exported type) in place of `Record<string, any>`. It types the keys that
the documentation and its examples use, and four more that a custom shape needs; every other key stays
readable and keeps the type `any` that it has today (an index signature), so code that reads one, such as
`attrs.animation.type`, compiles as before:

| Key                       | Type                                                 | Value                                                         |
| ------------------------- | ---------------------------------------------------- | ------------------------------------------------------------- |
| `radius`                  | `number`                                             | Radius of the progress circle                                 |
| `position`                | `number`                                             | Centre on both axes, half of `size`                           |
| `circumference`           | `number`                                             | Path length of the progress circle                            |
| `strokeDashOffset`        | `number`                                             | Dash offset for the current progress on a path of that length |
| `calculateProgressOffset` | `(pathLength: number) => number`                     | The same for a shape with another path length                 |
| `class`                   | `string`                                             | `"ep-circle--progress"`                                       |
| `animationClass`          | `(string \| false)[]`                                | The animation classes, for `:class`                           |
| `styles`                  | `CSSProperties`                                      | Transition, offset and the `--ep-*` custom properties         |
| `baseStyles`              | `CSSProperties`                                      | The part of `styles` that fits any path                       |
| `color`                   | `string \| VeProgressGradient`                       | The `color` prop as passed                                    |
| `emptyColor`              | `string`                                             | Stroke paint of the empty line, `url(#…)` for a gradient      |
| `thickness`               | `number`                                             | Progress line thickness in pixels                             |
| `line`                    | `"round" \| "butt" \| "square" \| null \| undefined` | The `line` prop as passed                                     |
| `emptyRadius`             | `number`                                             | Radius of the empty circle                                    |
| `emptyDasharray`          | `string \| undefined`                                | Dash array of the empty line, see below                       |
| `size`                    | `number \| null \| undefined`                        | The `size` prop as passed                                     |
| `progress`                | `number \| null \| undefined`                        | The `progress` prop as passed                                 |

For `line` and `size`, "as passed" includes `undefined`: a `data` entry that has the key with the value
`undefined` overrides the root's value with it (point 6), and the type tests cover that case. `color` has no
`undefined`, because such an entry throws before the slot is rendered, in v2 and in v3 (point 6).
`emptyDasharray` is the one typed key whose value changes, and only with the dash fix of point 3: for a strict
`dash` with a count or spacing that is zero, missing or not a number, v2 passes the parsed object
(`{ count, spacing }`) and v3 passes `undefined`. Without that fix the object stays and joins the type.

The typed keys are the contract. Their types say what the value can be, so slot code that `any` lets through
today can get a type error for a case that exists at runtime, such as `attrs.color.toUpperCase()` while `color`
can be a gradient. v2 ships no declarations, so no released type gets narrower; PR 4.6 adds the slot to the
migration guide's list of what can show up as a type error after the upgrade. The untyped rest (the other
parsed props, and `index`, `multiple`, `uid`, `previousCircles`, `globalDot`, `globalGap`, `globalThickness`)
is kept for v3 because v2 has it and may be removed in a later major version. The slot stays `@experimental`
and stays limited to the full circle.

### 3. Fixed v2 behaviour that can be seen

| v2                                                                                                                                                                                                                              | v3                                                                                                                              |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| A string `angle` is used as text. With a dot on a full circle, `"45"` at 50 percent places the dot at `rotate(4590180deg)`. With a unit or spaces (`"45deg"`) the transform is invalid (`rotate(45degdeg)`) and nothing rotates | `angle` is parsed to a number once. `"45"` and `"45deg"` rotate circle and dot by 45 degrees                                    |
| `:legend="0"` shows the progress instead of `0` (the string `"0"` works)                                                                                                                                                        | Shows `0`. An empty string, `null` and `undefined` still mean "no legend given"                                                 |
| Loader `opacity: 0` becomes `0.55`                                                                                                                                                                                              | `0` is `0`, an invisible loader. A missing or negative value stays `0.55`                                                       |
| `dash="strict …"` with a count or spacing that is zero, missing or not a number renders `stroke-dasharray="[object Object]"` (ignored by browsers)                                                                              | No `stroke-dasharray`; the line looks the same. In the slot, `attrs.emptyDasharray` is `undefined` instead of the parsed object |
| Gradients render the attribute `area-hidden="true"`                                                                                                                                                                             | `aria-hidden="true"`                                                                                                            |
| A gradient stop with `offset: 0` works but logs a validator warning in development                                                                                                                                              | No warning                                                                                                                      |

Two of these change what an application sees if it relied on the fault: `:legend="0"` as a way to say "no
legend", and a string `angle` with a unit that so far did nothing.

### 4. Fixed without a visible effect

The counter cancels its animation frame, and the circle components clear their delay timer and listeners, when
they are unmounted. The colour validator returns a boolean. Dead code goes: `globalDotSize` and
`src/styles/animations.scss`. The key `baseStyles["animation-duration"]` of the slot scope, which is always
`undefined` in v2, stays as it is (point 2).
The radius is computed once per circle instead of once per mixin instance.

### 5. Side effects of updating only what changed

- **Objects changed in place without Vue's reactivity.** v2 reads every prop again whenever any prop changes,
  so a change inside a plain (not reactive) `data` entry, `loader`, `dot` or gradient object shows up with the
  next unrelated update. v3 reads a value again when Vue reports a change: the object has to be reactive, or
  be replaced. Measured: a plain `data` entry whose `progress` was changed, followed by a change of
  `fontColor`, moves the line in v2 and not in the prototype.
- **`legendFormatter`** is called when the counter renders: for a new value, for each step of the count and when
  the formatter function itself changes. v2 in most setups also calls it whenever the component renders, for
  any prop change. A formatter that reads reactive state is still tracked. One that reads state Vue cannot
  track is refreshed later than in v2.
- **A slot added or removed while mounted.** A `circle-progress` slot or a default slot that appears or
  disappears (a `v-if` on the slot template) remounts that circle or the legend counter once, so its initial
  animation plays again. v2 keeps the elements. The implementation tries to avoid it (ADR 0014); if it stays,
  it is listed in the migration guide.
- **Input that v2 rejects.** Values are parsed when they are needed, not all at once, so some input that throws
  in v2 no longer throws, or throws from an inner component: `null` for `linePosition` or `emptyLinePosition`
  renders while no fill is drawn, and a `null` entry in `data` is treated as an empty one. Keys in `loader`
  other than its six options (the validator warns about them) no longer reach the loader's geometry: a `size`
  key in `loader` shrinks the loader in v2 and has no effect in v3.
- Not public API, but visible in the DOM: the scope ids (`data-v-*`) change with the sources, as in phase 3,
  and the comment anchors in server-rendered HTML move.

### 6. Kept as in v2, on purpose

- `legendFormatter`: whether its results are inserted as HTML is decided once, from what it returns for a zeroed
  counter state. Deciding per result would turn formatters that are text today into HTML insertion for some
  values, which widens an injection surface. Kept; the JSDoc says so.
- `null` for the props that throw on it today (apart from the cases of point 5), and `progress: null` (legend
  value hidden, circle drawn as `0`). The same goes for a `data` entry that sets one of the four colour props to
  `undefined`: it throws in v2 and in v3.
- Loader `duration: 0` (stays 1000) and `thickness: 0` (falls back to the circle's): zero means "not set".
- `attrs.color` in the slot is the prop as passed, so the documentation's own example (`:stroke="attrs.color"`)
  does not work with a gradient. A resolved paint can be added as a new key later.
- `data` with a single entry is ignored; an entry overrides a prop when it has the key as its own property,
  also with the value `undefined`. The exception is `emptyThickness`: with several circles it is always the
  entry's `thickness` when that parses as a number (a number, a numeric string or a percentage such as `"20%"`)
  and the root's `thickness` otherwise, so an entry's own
  `emptyThickness` has no effect. `dash` applies to the empty line only; the validators only warn.
- Everything else that the DOM parity snapshots pin, including oddities such as the `color` style on the dot.

## Consequences

- One break is proposed in addition to the approved ones, for undocumented use (point 1). Users of the
  documented API change nothing, apart from the edge cases of points 3 and 5.
- The slot scope becomes part of the type tests of the built declaration, and `AGENTS.md` and the tests of the
  built file count eleven exported types.
- Each row of point 3 lands as its own commit with a test and its snapshot diff, after the structural pull
  requests have reproduced v2 byte for byte, so a fix cannot hide a regression.
- Notes for the documentation site are collected in the migration guide: the typed slot keys, that internals
  are not reachable through a ref, and that objects have to be reactive or replaced.

## Alternatives considered

- **Strict parity, no fixes in this phase**: the structural redesign alone, point 3 dropped. Safe, but the
  faults would ship in 3.0 and their fixes would then be behaviour changes in a minor release, while 3.0 is the
  release in which users expect to read a migration guide. Offered to the owner as the conservative option.
- **A narrow slot scope** (only the typed keys): cleaner, but the documentation tells users that all parsed
  props are in `attrs`, so it would break documented use, and the project rule asks for a deprecation period
  with a development warning first. Keeping the keys costs a few lines that run only when the slot is used.
  Rejected for v3; the typed contract prepares it for a later major.
- **`unknown` for the untyped keys of the slot scope**: says more clearly that they are not the contract, but
  code that reads one today would need a cast after the upgrade, a type error for use that the documentation
  describes. Rejected; `any` stays for them.
- **Expose `updateLegendHeight()` with `defineExpose`**: makes one internal public without a known user. The
  underlying limit (the legend height is measured on mount and when `hideLegend` changes) is recorded in the
  roadmap. Rejected.
- **Read every prop object on every update, as v2 does**, to keep in-place changes of plain objects working: it
  is the behaviour this phase removes. Rejected.
- **Accept `null` for every prop**: a widening that needs its own design for the 14 props and their types. Not
  part of the redesign; can follow in a minor release.
