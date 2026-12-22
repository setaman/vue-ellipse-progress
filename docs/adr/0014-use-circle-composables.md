# 0014. One `useCircle()` per circle: circle props, parse, derive

- Status: Proposed
- Date: 2026-12-22

## Context

The project goal for this phase: each derived value depends only on the props it needs, and changing one prop
(typically `progress`) must not re-parse, recompute or re-render unrelated state.

How v2 works (the code on `dev`, [architecture.md](../architecture.md)):

- The root computes `normalizedCircles` by spreading all props into one object per circle and running
  `parseOptions` on it. The spread reads every prop, so any prop change runs every parser for every circle (15
  parser calls per circle) and produces new objects.
- `CircleContainer` copies that object again (`{ ...options, uid }`), and `Circle` and `HalfCircle` copy it a
  third time for the loader. Each child gets a new `options` object, so it renders again and all its computed
  properties are invalidated, whatever changed.
- The mixin is instantiated in the circle, the dot and the loader, so the radius is computed up to three times
  per circle.
- The root forwards the `circle-progress` slot and the legend's default slot through nested templates. When the
  application passes no slots at all, which is the usual case, Vue treats forwarded slots as dynamic and renders
  those children whenever the root renders. The `circle-progress` scope object is built on every render of
  `Circle`, used or not.

Two facts about Vue limit what any design can reach:

- A component whose props changed renders once, whatever it reads. So the root renders once per change that
  comes in through its props.
- Measured with `@vue/reactivity` 3.2.0, 3.3.13, 3.4.38 and 3.5.48: a computed value that is recomputed to an
  equal primitive stops the propagation only on 3.4 and newer. On 3.2 and 3.3 everything downstream of a
  changed dependency runs again. A computed value that returns a new object propagates on every version; on
  3.4 and newer it does not when it returns its previous object.

## Decision

Three names carry the design. Everything else is ordinary Vue: `defineProps`, `computed` and composables that
return refs ([ADR 0013](0013-script-setup-and-composables.md), point 7).

| Name          | What it is                                                                                                                                       | Where it comes from                               |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------- |
| `rootProps`   | The props of `<ve-progress>`                                                                                                                     | The object that `defineProps` returns in the root |
| `circleProps` | The same props as they apply to one circle: with `data`, the entry's value where the entry has the key. Read like props: `circleProps.thickness` | The composable `useCircleProps()`                 |
| `circle`      | Every parsed and derived value of one circle, each a computed ref: `circle.radius`, `circle.progressOffset`                                      | The composable `useCircle()`                      |

### The flow, today and proposed

Today every arrow carries a new object after any prop change, so every component below it renders:

```mermaid
flowchart TD
  root["VueEllipseProgress<br/>normalizedCircles: all props spread per circle,<br/>parseOptions runs 15 parsers"]
  container["CircleContainer<br/>copies the object, adds uid"]
  gradient["Gradient"]
  circle["Circle or HalfCircle<br/>mixin: radius, offsets, styles"]
  dot["CircleDot<br/>mixin again"]
  loader["CircleLoader<br/>mixin again"]
  counter["Counter"]
  root -- "options: new object on every prop change" --> container
  root -- "value, animation" --> counter
  container -- "options: copy" --> circle
  container -- "options: copy" --> dot
  container -- "color" --> gradient
  circle -- "options with loader spread in: copy" --> loader
```

Proposed: the objects on the arrows are created once and never replaced. A component renders when a ref that
its own template reads changes.

```mermaid
flowchart TD
  root["VueEllipseProgress<br/>props = defineProps(...)<br/>previousCircles, legend"]
  container["CircleContainer<br/>circleProps = useCircleProps(props)<br/>circle = useCircle(circleProps, props)"]
  gradient["Gradient"]
  circle["Circle or HalfCircle<br/>reads circle.radius, circle.progressOffset ..."]
  dot["CircleDot<br/>reads circle.radius, circle.dot, circle.progress"]
  loader["CircleLoader<br/>reads circle.loaderRadius, circle.loader"]
  counter["Counter"]
  root -- "rootProps: the root's props object<br/>index, previousCircles" --> container
  root -- "value, animation" --> counter
  container -- "circle: same object for the component's life" --> circle
  container -- "circle" --> dot
  container -- "color" --> gradient
  circle -- "circle" --> loader
```

### The code, top down

```vue
<!-- VueEllipseProgress.vue -->
<script setup lang="ts">
const props = defineProps(propsDeclaration);
const circleCount = computed(() => (props.data.length > 1 ? props.data.length : 1));
// what a circle must know about the circles before it: their gap, thickness in px and dot
const previousCircles = computed(() => /* ... */);
</script>

<template>
  <circle-container
    v-for="n in circleCount"
    :key="n"
    :root-props="props"
    :index="n - 1"
    :previous-circles="previousCircles"
  />
</template>
```

```vue
<!-- CircleContainer.vue -->
<script setup lang="ts">
const props = defineProps<{
  rootProps: RootProps;
  index: number;
  previousCircles: PreviousCircle[];
}>();

const circleProps = useCircleProps(props);
const circle = useCircle(circleProps, props);
const { size, dot } = circle;
</script>

<template>
  <svg :width="size" :height="size">
    <component :is="circleType" :circle="circle" />
  </svg>
  <circle-dot v-if="dot.size" :circle="circle" />
</template>
```

```ts
// useCircle.ts
export function useCircle(circleProps: CircleProps, container: ContainerProps) {
  // 1. parse: props that have a shorthand or a unit
  const thickness = computed(() => calcThickness(circleProps.thickness, circleProps.size));
  const dot = stableComputed(() => dotParser(circleProps.dot, circleProps.size));
  const progress = computed(() => parseFloat(circleProps.progress || 0));

  // 2. derive: geometry, offsets, colours
  const radius = computed(() =>
    calcRadius(/* size, thickness, emptyThickness, dot, lineMode, gap, previous circles */),
  );
  const circumference = computed(() => radius.value * 2 * Math.PI);
  const progressOffset = computed(() => circumference.value * (1 - progress.value / 100));

  return { thickness, dot, progress, radius, circumference, progressOffset /* ... */ };
}
```

```vue
<!-- Circle.vue -->
<script setup lang="ts">
const props = defineProps<{ circle: UseCircleReturn }>();
// refs from a composable: fine to destructure, the object is never replaced
const { radius, position, circumference, progressOffset, color } = props.circle;
</script>
```

The code blocks show the shape. Names of types and helper functions are settled in the pull requests.

### Inside `useCircle()`: what reads what

A reduced view: about half of the values, and `size`, which `radius` also reads directly, is drawn only
through the parsed values. The full table goes into `docs/architecture.md` and is kept true by the contract
test of [ADR 0015](0015-proof-of-fine-grained-updates.md). Blue is everything a change of `progress` can
reach. `radius` never reads `progress`, so no parser and no geometry runs for it.

```mermaid
flowchart LR
  subgraph cp["circleProps"]
    progress
    color["color, emptyColor ..."]
    size
    thickness["thickness, emptyThickness"]
    dot
    lineMode["lineMode, gap"]
  end
  prev["previousCircles<br/>(from the root)"]
  subgraph parse["useCircle(): parse"]
    pProgress["progress (number)"]
    pThickness["thicknesses (px)"]
    pDot["dot { size, ... }"]
    pLineMode["lineMode { mode, offset }"]
  end
  subgraph derive["useCircle(): derive"]
    dataIsAvailable
    progressOffset
    paints["colours, gradient urls"]
    circumference
    radius
  end
  subgraph readers["rendered by"]
    cCircle["Circle or HalfCircle"]
    cDot["CircleDot"]
  end
  progress --> pProgress
  pProgress --> dataIsAvailable
  pProgress --> progressOffset
  pProgress --> cDot
  dataIsAvailable --> cCircle
  progressOffset --> cCircle
  color --> paints
  paints --> cCircle
  size --> pThickness
  thickness --> pThickness
  size --> pDot
  dot --> pDot
  lineMode --> pLineMode
  pThickness --> radius
  pDot --> radius
  pLineMode --> radius
  prev --> radius
  radius --> circumference
  circumference --> progressOffset
  radius --> cCircle
  radius --> cDot
  classDef hot fill:#2f5fd0,stroke:#2f5fd0,color:#ffffff
  class progress,pProgress,dataIsAvailable,progressOffset,cCircle,cDot hot
```

One change traced, `progress` from 40 to 60 on one circle:

1. Vue updates `props.progress` and renders the root once. The root is the component whose prop changed, so
   this render cannot be avoided.
2. The root's patch reaches `CircleContainer` with the same `rootProps` object, the same `index` and the same
   `previousCircles`. The container is skipped.
3. Inside `useCircle()`, `progress`, `dataIsAvailable` and `progressOffset` are marked stale. Nothing else is.
4. `Circle` reads `progressOffset` in its style, so it renders and the stroke moves. `CircleDot` reads
   `progress` for its rotation and renders when there is a dot.
5. The legend's counter gets the new value from the root and counts.

### The rules

1. **One `useCircle()` per circle.** `useCircle(circleProps, container)` returns a plain object of `computed`
   refs, one per parsed or derived value. It has no lifecycle hooks and reads no component instance, so a unit
   test calls it without mounting anything. `CircleContainer` calls it once in `setup`; every value is lazy, so
   nothing is calculated until a template reads it.
2. **Two groups of values**, each value reading only what it needs:

   | Group  | What                                                                                          | Example                                                                                               |
   | ------ | --------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
   | Parse  | One computed value per prop that has a shorthand or a unit, through the existing pure parsers | `thickness` in pixels from `thickness` and `size`; `animation` as `{ type, duration, delay }`         |
   | Derive | Geometry, stroke offsets, colours, classes and styles, each from the parsed values it needs   | `radius` from size, thicknesses, dot, line mode; `progressOffset` from `progress` and `circumference` |

   `parseOptions` as one function over all options is removed. The parsers themselves (`lineModeParser`,
   `animationParser`, `dashParser`, `dotParser`, `calcThickness`, `linePositionParser`, `loaderParser`) and the
   radius functions stay pure functions with their v2 results; their parameter types shrink to what they read.

3. **`useCircleProps()` reads through, it does not copy.** v2 builds `{ ...$props, ...entry }` per circle on
   every change. `useCircleProps()` returns one small `Proxy` per circle, created once:

   ```ts
   // useCircleProps.ts
   export function useCircleProps(container: { rootProps: RootProps; index: number }) {
     // this circle's entry of `data`, when there are several circles
     const dataEntry = computed(() => {
       const { data } = container.rootProps;
       return data.length > 1 ? data[container.index] : undefined;
     });

     return new Proxy(container.rootProps, {
       get(rootProps, name) {
         const entry = dataEntry.value;
         if (entry) {
           // read first, so that Vue also tracks a key that a reactive entry gains later
           const value = entry[name];
           if (hasOwn(entry, name)) return value;
         }
         return rootProps[name];
       },
     });
   }
   ```

   A read of `circleProps.thickness` returns the entry's value when the entry has the key as its own property
   and the root's value otherwise. That is the rule of the v2 spread: an entry's own key wins, also with the
   value `undefined`. Vue's own props object is a `Proxy` as well, and this one behaves the same way for the
   reader: every read goes through to the reactive root props, so Vue tracks it like a prop read in a
   template. There is no list of prop names and nothing is copied. The two v2 rules for several circles
   (`lineMode` is parsed as `multiple`, `emptyThickness` follows the entry's `thickness`) sit in `useCircle()`,
   next to the parsing of those two props.

   Checked with `@vue/reactivity` 3.2.0, 3.3.13, 3.4.38 and with `vue` 3.5.48: a change of `data[1].progress`
   in a reactive array runs only the `progress` value of circle 1; a change of the root's `progress` runs only
   the circles whose entry has no own `progress`; a root `thickness` change does not reach a circle whose
   entry has `thickness: undefined`; and a reactive entry that gains a key later, or loses it, is picked up,
   as the v2 spread does. The last case is why the entry is read before the own-property check: the check
   alone is not tracked by Vue.

4. **Children get `circle`, not copies.** `Circle`, `HalfCircle`, the loaders and `CircleDot` take `circle` as
   their one prop. Its identity never changes, so a child renders again only when a value it reads changes.
   The loader's values (its thickness, line mode, radius, colour) are separate values of `circle` instead of
   the circle's options with the loader options spread on top.
5. **Across circles.** A circle's radius depends on the thickness, dot and gap of the circles before it, in
   pixels, and so also on the `size` of those circles when one of the values is a percentage. The root computes
   that list once (`previousCircles`, as today) from exactly those four props of each circle and passes it down;
   it does not read `progress`, colours or anything else.
6. **Objects that feed other values keep their identity.** A parsed object (`dot`, `lineMode`, the line
   positions, `animation`, a strict `dash`, the loader options, `previousCircles`) is replaced only when its
   content changes: `stableComputed()` is a `computed` that returns its previous object while the new result
   has the same content. Objects of the user that are passed through (a gradient, the style keys of an object
   dot) are compared by identity, never deeply. This has an effect on Vue 3.4 and newer.
7. **User slots are forwarded only when they were passed.** The root and `CircleContainer` render their child
   with the forwarding template when the application passed `circle-progress`, and without slot children
   otherwise; the same for the legend's default slot. `Counter` renders the formatter result and the default
   value itself. This keeps Vue's own slot rules (a dynamic slot of the application still updates correctly)
   and removes the forced renders in the usual case.
8. **Lifecycle state stays in components.** The initial delay (`isInitialized`), the Safari workaround
   (`isAnimationPlaying` with its listeners) and the counter's animation frames are composables of their own
   (`useInitialAnimation()` and the counter's), used by the components that render the affected elements.
   Timers, listeners and frames are released on unmount.

### What was measured

A throwaway prototype of this design (root, container, full circle, dot, loader, counter; not in the
repository, and without the half circle) against the unchanged sources, both with Vue 3.5.48 and happy-dom.
Counted between "settled after mount" and "settled after one change": calls of the parsers and of `radius` and
`emptyRadius`, and renders per component.

How the calls were counted: the exported functions are wrapped by module mocks, which do not see a call from
one function to another in the same module. For the v2 structure the mock sees one `parseOptions` call per
circle; the 15 parser calls behind it are read from the code (11 direct ones, one `calcThickness` in each of
the two `dotParser` calls, and `lineModeParser` and `calcThickness` in `loaderParser`). The prototype's numbers
are the calls the mock sees plus the nested ones, counted the same way. All scenarios use
`animation="default 0 0"`, so that the legend counter finishes in one step; with the default animation the
counter renders once per frame for a second in both structures. The test stub of `Transition` is left out.

| Change                                                                   | v2 structure                                                             | Prototype                                             |
| ------------------------------------------------------------------------ | ------------------------------------------------------------------------ | ----------------------------------------------------- |
| `progress`, one circle, otherwise default props                          | 15 parser and 2 radius calls; renders root, container, circle, counter 2 | no calls; root, circle, counter 2                     |
| `progress`, with dot, gradient, `determinate` and `legend`               | 15 and 4; root, container, circle, dot, loader, counter                  | no calls; root, circle, dot                           |
| `color`                                                                  | 15 and 2; root, container, circle, counter                               | 3 parser calls (see below); root, circle              |
| `size`                                                                   | 15 and 2; root, container, circle, counter                               | 13 and 2; root, container, circle                     |
| `progress` of one of three entries, reactive `data` changed in place     | 45 and 6; root, 3 containers, 3 circles                                  | no calls; 1 circle                                    |
| `data` replaced by a new array of three, one `progress` differs          | 45 and 6; root, 3 containers, 3 circles                                  | 39 and 6; root, 1 circle                              |
| Parent renders, same values, fresh object literals for `loader`, `color` | 15 and 2; root, container, circle, 2 gradients, counter                  | 3 parser calls; root, container, 2 gradients          |
| `loading` switched on                                                    | 15 and 3; root, container, circle, counter 2                             | 1 radius call (the loader's); root, circle, counter 2 |
| `progress` with a `circle-progress` slot from a compiled template        | 15 and 2; root, container, circle, counter 2                             | no calls; root, circle, counter 2                     |
| 100 instances, `progress` changed on all (median of 7 runs, range)       | 65 ms (61 to 72)                                                         | 42 ms (38 to 46)                                      |
| 100 instances mounted (median of 7 runs, range)                          | 216 ms (198 to 241)                                                      | 226 ms (208 to 260)                                   |

Notes on the table: the counter's second render is the count itself. The three parser calls after a colour change
are the loader options, because the loader's colour falls back to the circle's; the implementation gives the
loader colour its own value. Replacing `data` gives every circle a new entry object, so the parsers of all entries
run again, and the identity rule of point 6 keeps the result from reaching circles whose values are equal. A
fresh gradient object renders the gradient that shows it.

The rendered HTML of the prototype was compared with that of the unchanged sources for 32 full-circle cases of
props and slots (20 after mount, 4 after a change, 7 before and after a change, and the dump of the
`circle-progress` scope): the 31 HTML cases are identical. The scope dump differs because the prototype built a
narrower scope object; the decision is to keep the scope of v2
([ADR 0016](0016-behaviour-changes-of-the-redesign.md)).

The built file of the prototype on the Vue runtimes 3.2.0 and 3.3.13, used from application templates: the
`progress` rows are as above. Where the result relies on equal values stopping the propagation, these versions
do more: a colour change also renders the container, and a replaced `data` array renders all containers and
circles as v2 does.

### What is guaranteed

Tested by [ADR 0015](0015-proof-of-fine-grained-updates.md), with the exact numbers of the final implementation.

- On every supported Vue version: a value of `circle` is recomputed only when a prop it depends on changed.
  A change of `progress` runs no parser and no radius function and renders neither `CircleContainer` nor the
  gradients nor the loader. A change of `progress` or of a colour inside a reactive `data` entry touches only
  that circle. A change of an entry's `thickness`, `dot`, `gap` or `size` also reaches the circles after it,
  because their radius depends on it. In the prototype this also rendered the root and all containers; the
  implementation aims to limit it to the circles whose radius changes, and the update cost test records what
  it reaches.
- On Vue 3.4 and newer in addition: a value that comes out equal causes no further work, also for parsed
  objects (point 6).
- Not avoidable: the root renders once when one of its props changes, and an element that shows an object of
  the user (a gradient) renders when that object is replaced.

The granularity is the component, not the DOM node: when the progress element's style changes, `Circle`
renders once and Vue's compiled patch flags limit the DOM work to that style.

## Consequences

- The cost of an update follows what changed instead of the number of props. The typical case, a `progress`
  that changes often on many instances, does the least work.
- More, smaller computed values per circle, but fewer evaluations in total: v2 creates the mixin's set three
  times per circle. Mounting 100 instances was about 5% slower at the median in the prototype, with overlapping
  ranges; the benchmark of ADR 0015 reports it for every structural pull request.
- The dependency of each value is explicit and listed in `docs/architecture.md`; a test keeps the list true.
- Internal components are no longer usable with a hand-made `options` object. They are not exported, so this is
  not public API; the test helper calls the composables instead.
- The `circle-progress` slot can no longer hand out "the internal options object", because there is none. Its
  scope is built from `circle` with the keys of v2, only when the slot is used, and gets a type (ADR 0016).
- Slots, two edge cases that differ from v2: a slot that the application adds or removes while the component
  is mounted switches between the two templates of point 7, which remounts that circle (or the counter) once;
  the implementation checks whether a render function for these two places avoids it. And `legendFormatter` is
  called when the counter renders (a new value, a step of the count, a new formatter function), no longer on
  every render of the root, so a formatter that reads state Vue cannot track is refreshed later than in v2.
  Both go into the migration guide.
- Applications that call the component from a render function (`h(VeProgress, props, slots)`) pass slots that
  Vue treats as dynamic, so with a `circle-progress` slot the container and the circle render with the root, as
  in v2. Templates are not affected.
- On Vue 3.2 and 3.3 the structural part of the guarantee holds and the value-based part does not. The
  migration guide says so as a reason to prefer Vue 3.4 or newer, not as a requirement.
- Size: the built file of the prototype, which does not contain the half circle, its loader or the mixin, is
  54.7 kB (12.3 kB gzip) against 56.1 kB (11.8 kB gzip) today. So the gzip size grows by at least 4%; the size
  of the full implementation is not known yet. Each pull request reports it.

## Alternatives considered

- **Memoise inside the current pipeline** (per-prop computed values in the root, then assemble one options
  object per circle): the assembled object is still new after any change, so every child still renders and
  recomputes. Stopping that needs a stable reactive object per circle, which is this ADR's `circle` without
  its clarity. Rejected.
- **Flat props down**: the container computes everything and passes primitives to dumb children (about 20 props
  for `Circle`, 15 for the dot, 10 per loader). Idiomatic and easy to test, and Vue skips children whose props
  are equal. But the container renders on every change to evaluate all bindings, each value is declared three
  times (computed, binding, prop), and the existing specs mount the children with one object. Rejected in
  favour of the one `circle` prop; the children are private to the package.
- **provide/inject** for `circle` or for the slot functions: the same reactivity as a prop, but an implicit
  dependency, tests need `global.provide`, and injected slot functions go stale when the application's slots
  are dynamic. Rejected; the first prototype used an injected flag for the slot and the second removed it.
- **`useCircle()` for all circles in the root** (a list of `circle` objects): the list has to be rebuilt or
  patched when the number of circles changes, and children that destructured an old object would hold stale
  values. Calling the composable in the per-circle component ties its lifetime to that component. Rejected.
- **`circleProps` as a merged computed** (`computed(() => ({ ...rootProps, ...entry }))`): the shortest code,
  but the merge reads every prop, so any change replaces the object and every value of `useCircle()` runs
  again. On Vue 3.4 and newer equal results stop there; on 3.2 and 3.3 the renders follow as in v2. Rejected.
- **`circleProps` as an object with one getter per prop name** (the prototype's form): the same behaviour as
  the `Proxy`, but it needs the list of prop names and a loop that defines the getters. Rejected as more code
  for the same result.
- **A function instead of an object** (`circleProp("thickness")`): no `Proxy`, and equally exact. Rejected
  because every read then looks different from a prop read.
  It stays the fallback if the `Proxy` causes trouble with the type checker or the devtools.
- **Factory functions with their own vocabulary** (`createCircleModel(source, context)`, the wording of the
  first draft of this ADR): the same reactivity, but names that a Vue developer has to learn first. Replaced
  by the composables in review.
- **A signals or store library**: Vue's `computed` already is the needed primitive, and the library has no
  runtime dependencies. Rejected.
