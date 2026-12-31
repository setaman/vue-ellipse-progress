# 0017. The root component declares its props with types

- Status: Accepted (owner decision on 2026-12-29)
- Date: 2026-12-29
- Supersedes: point 2 of [ADR 0012](0012-typescript-sources-in-place.md) and what
  [ADR 0013](0013-script-setup-and-composables.md), point 2, says about the root component. Changes two
  consequences of [ADR 0010](0010-public-type-contract.md) and [ADR 0016](0016-behaviour-changes-of-the-redesign.md),
  listed below.

## Context

ADR 0012 and ADR 0013 kept the runtime prop declarations of v2 for the root component: `components/interface.ts`
with `type`, `default` and `validator` per prop, used as `defineProps(props)`. The reason was the 19 validators,
which log a warning in development when a value has the wrong format. The nine internal components declare their
props with types since ADR 0013.

The owner's direction for the redesign is that props are typed with TypeScript and not written in the object
notation. Asked whether that includes the root, he decided on 2026-12-29: the root too, the validators go.

What the runtime declarations cost, as the code stands after PR 4.3:

- The props exist twice, as `VeProgressProps` in `src/types.ts` (the public contract of ADR 0010) and as
  `interface.ts`. A type test (`tests/types/props.test-d.ts`) compares the two key by key so that they do not
  drift apart.
- The compiler cannot see the prop names of an imported object, so the root's template has to read every prop
  as `props.name` (ADR 0013, Context), and the linter rule for `defineProps` is switched off on that line.
- The validators carry two `// phase 4:` markers that the type checker cannot verify (the colour validator
  returns a string, the loader validator looks up other validators by name), and one known false warning (a
  gradient stop with `offset: 0`).

Measured on 2026-12-29 with Vue 3.5.48, `vite-plus` 1.11.1 and TypeScript 7.1.2:

- Type-based props with destructured defaults (`const { size = 200, ... } = defineProps<VeProgressProps>()`,
  the form the Vue documentation gives for 3.5 and newer) type check and build. `vp pack` needs one option for
  it: the Vue compiler reads `src/types.ts` to find the prop names, and the Rolldown plugin has to hand it file
  access (`script.fs`). Without the option the build stops with "No fs option provided to `compileScript`". The
  tests stop the same way, their Vue plugin needs the same option.
- The destructure is resolved by the compiler: a read of `size` in the script becomes a read of the props
  object, and the defaults end up in the props option. The built file needs nothing from `vue` for it, so it
  runs on Vue 3.2.0 like before.
- The built file declares every prop by name. The package is compiled for production, where the compiler keeps
  a runtime type only for the props that Vue has to treat differently: the six boolean props (so that
  `<ve-progress loading />` still means `true`) and `legendFormatter`. All other props have no runtime type:

  ```js
  props: { data: { default: () => [] }, progress: {}, size: { default: 200 }, ...,
    loading: { type: Boolean, default: false }, ... }
  ```

- A `null` inside a type list (`[Boolean, null]`) is understood by Vue 3.2.0.
- The published declarations do not change: the component type is written by hand in `src/plugin.ts`
  (ADR 0011) and never depended on `interface.ts`.
- The built file gets 3.4 kB smaller (0.7 kB gzip).

## Decision

1. The root component declares its props with the public type and destructures them with their defaults:
   `const { data = [], progress, size = 200, ... } = defineProps<VeProgressProps>()`. `VeProgressProps` is the
   one description of the props, and the component is the one place of the defaults, which are those of v2.
   `withDefaults` is not used.
2. `components/interface.ts` is deleted, with all 19 validators. The root hands its props to each
   `CircleContainer` as `$props`. Their type there is `RootProps` (`components/internal.ts`): `VeProgressProps`
   with every prop set except the six that have no default. Those six names are the only prop names written
   outside the public type.
3. The root's template reads the props by their names, as in v2. The compiler knows the names now, so a read
   cannot end at a global mixin's `data` any more (ADR 0013, Context).
4. `vite.config.ts` gives the Vue compiler file access (`script.fs`), for the package build and for the plugin
   that compiles the sources in the tests and the playground.
5. The type test that compared the runtime declarations with the public types is removed, there is nothing left
   to compare. `tests/types/component.test-d.ts` stays: it holds the props of the real component to
   `VeProgressProps`, key by key.
6. No runtime check replaces the validators.

## Consequences

For users, all of it in development only. Nothing changes in what is rendered: validators and type checks
only logged, and Vue does not run them in production. The one exception is a value on which a validator
itself threw, see below.

- The warnings of the 19 validators are gone (`progress` outside -100 to 100, an unknown keyword in `line`,
  `lineMode`, `linePosition`, `emptyLinePosition` or `animation`, a negative `size`, `gap` or thickness, a
  malformed `dash`, `dot`, colour or `loader`, and so on).
- Vue's own warning "type check failed for prop" is gone for every prop except the six boolean props and
  `legendFormatter`. `size="200"` (a string) no longer warns.
- TypeScript users get these as type errors in templates and in `h()`, before the page runs. JavaScript users
  get no hint any more. The types are looser than the validators in places: a value such as
  `animation="rs abc"` passes the type and now passes without a warning (ADR 0010 said the validator would
  still warn).
- Two validators threw on `null` inside `loader` (`{ color: null }`, `{ lineMode: null }`), so in development
  the component did not render. It renders now, with the value of the circle, as it always did in production.
- `VeProgress.props` keeps every prop name and default, so `props: VeProgress.props` in a wrapper component
  still works. The entries no longer have `type` (except the boolean props and `legendFormatter`) or
  `validator`.
- This is a breaking change for anyone who relied on the warnings. It has a migration guide entry.

For the project:

- Of ADR 0016, the fix "a gradient stop with `offset: 0` logs a validator warning" (point 3) and "the colour
  validator returns a boolean" (point 4) are done by this decision: there is no validator. PR 4.6 loses both
  and the two validator markers.
- One description of the props instead of two, and one type test fewer.
- The root's script and template follow the same rules as the other components.
- The package build depends on the compiler resolving an imported type. The import has to be relative
  (`../types`), the compiler does not follow the `@` alias.

## Alternatives considered

- **Keep the runtime declarations** (ADR 0013 as it was). Keeps every warning. Rejected by the owner: two
  descriptions of the props, and the object notation is not how the project wants to write props.
- **Typed props plus a development-only check** that calls the old validators in a watcher. Keeps the validator
  warnings without the object notation, but keeps the validators, their two untyped places and a second
  description of the accepted formats. It also ships code in the built file that only runs in development.
  Not what the owner asked for.
- **Compile the package without the production flag**, so that the compiler writes a runtime type for every
  prop. Would keep Vue's type warnings (not the validators). Not pursued: the flag also controls how the
  templates are compiled into the built file, and the types give the same hint earlier.
- **`withDefaults(defineProps<VeProgressProps>(), propDefaults)`** with the defaults in a module of their own.
  The first version of this change: the root keeps a `props` object to hand to the containers, and the tests
  and `RootProps` read the defaults from one object. Rejected by the owner: since Vue 3.5 destructured defaults
  are the way to declare them, `withDefaults` is the form for older compilers. The price of the destructure is
  small: the template passes `$props` with a cast to `RootProps`, and `RootProps` lists the six props without a
  default. The tests read the defaults from the props option of the component.
