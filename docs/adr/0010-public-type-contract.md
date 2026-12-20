# 0010. Public type contract

- Status: Accepted (owner approval on 2026-12-20)
- Date: 2026-12-20

## Context

v2.2.0 ships no types. A TypeScript user gets `any` for the component or writes a shim, so v3 is the first
release whose types can reject something. The project rule: public types are a product feature, as narrow as
is correct, and never narrower than what v2 accepted at runtime unless the owner approves a break.

"Accepted by v2" is defined here as: a value that neither throws nor causes a development warning (Vue's prop
type check or the validator in `interface.js`). From a survey of the source and a run with edge values:

- Warnings never stop a value. `size="200"` or `progress="50"` as static attributes work in v2 and warn.
- The validators of the shorthand props check the keyword strictly and the numbers loosely, through
  `parseFloat`. `animation="rs 700ms"`, `thickness="10px"` and `line-mode="in 10 extra"` pass and work.
- `progress` is optional (a typo, `require`). `null` or `undefined` is the "no data" state.
- Vue does not check `null` on optional props. 15 of the 30 props handle it silently: `progress`, `legend`,
  `angle`, `fontSize`, `fontColor`, `legendClass`, `legendFormatter`, `size`, `gap`, `line`, `hideLegend`,
  `noData`, `half`, `determinate` and `reverse`. `loading` warns (from the internal counter). The other 14
  throw: `data`, the four colours, `thickness`, `emptyThickness`, `lineMode`, `linePosition`,
  `emptyLinePosition`, `animation`, `dash`, `dot` and `loader`.
- Entries of `data` are spread over the root props without type check or validator, so
  `data: [{ progress: "50" }, …]` works silently.
- The result of `legendFormatter` is rendered as text or HTML; numbers, booleans, `null` and `undefined` work.

## Decision

1. The contract is hand-written in `src/types.ts`: one interface `VeProgressProps` with a JSDoc comment and
   `@default` for every prop, one `VeProgressSlots`, and the value types they use. It is the single place where
   the public types are defined; the runtime prop declarations are typed against it
   ([ADR 0012](0012-typescript-sources-in-place.md)).
2. Shorthand strings: the keyword is checked, the rest is open.

   ```ts
   const animationTypes = ["default", "rs", "loop", "reverse", "bounce"] as const;
   type AnimationType = (typeof animationTypes)[number];
   type VeProgressAnimation = AnimationType | `${AnimationType} ${string}`;
   ```

   The editor suggests the keywords, `animation="rss 700"` is an error, and every string that passes the v2
   validator still compiles, such as `"rs 700ms"`. `lineMode` and `linePosition` follow the same pattern. `line`
   is the closed union `"round" | "butt" | "square"`, exactly the validator. The keyword lists are `as const`
   arrays that the validators use too, so types and validators cannot drift apart. Props without keywords are
   plain: `thickness` is `number | string`, `dash` is `string`, colours are `string | VeProgressGradient`; the
   formats are described in JSDoc.

3. Other props follow the runtime declaration: `progress?: number`, `legend?: number | string`,
   `angle?: number | string`, `dot?: number | string | (CSSProperties & { size: number | string })`,
   `legendFormatter?: (counterTick: VeProgressCounterTick) => unknown` (the result is rendered as text, or as
   HTML when it is a string with markup, whatever its type),
   gradient stops with `offset: number | string`, loader `opacity` and `duration` as `number | string`.
   The 15 props that handle `null` silently also accept `null`.
4. `data` is an array of `VeProgressData`: all props except `data`, all optional, with the same value types as
   on the root. This is the one place where the types are deliberately narrower than v2: an entry with a
   wrongly typed value, such as a string `progress`, works in v2 only because entries are not checked at all.
5. Slots: `default` with `{ counterTick }` (13 documented fields), `legend`, `legend-caption`. `circle-progress`
   is typed as `{ attrs: Record<string, any> }` and marked `@experimental`; its contract is decided in phase 4
   (roadmap finding). This is the only `any` in the public types.
6. Exported type names are prefixed, because `Animation`, `Color` and `Gradient` collide with DOM or user
   types: `VeProgressProps`, `VeProgressSlots`, `VeProgressData`, `VeProgressGradient`, `VeProgressDot`,
   `VeProgressLoader`, `VeProgressCounterTick`, `VeProgressAnimation`, `VeProgressLineMode`,
   `VeProgressLinePosition`. Everything else is reachable as `VeProgressProps["line"]`. The value exports stay
   as in v2: default `install`, `VeProgress`, `install`.
7. The declarations register the component for templates:
   `declare module "vue" { interface GlobalComponents { VeProgress: typeof VeProgress } }`. This types
   `<ve-progress>` and `<VeProgress>`. Apps that pass another name to `install` add their own line.

## Consequences

- API impact: additions (types, ten exported type names, the global component declaration) and one type-level
  narrowing, point 4, which needs the owner's approval with this ADR. No runtime change. The names become part
  of the contract with the first v3 release that has them.
- Visible to TypeScript users on upgrade, although v2 already warned about it: a static `size="200"` or
  `progress="50"` in a template is a type error; write `:size="200"`.
- A value held in a variable of type `string` is not assignable to a keyword-checked prop. The user types the
  variable with the exported type. This is the price of catching keyword typos.
- The types accept some values the validators warn about, such as `"rs abc"`. The validators stay, so the
  warning still appears.
- The global declaration applies to every project that imports the package, also when the plugin is not
  installed, and an app that declares its own global `VeProgress` with another type gets a TypeScript error.
  `vue-router` ships its components the same way. Removing the declaration later would be a break.
- Checked in a throwaway copy with accepted and rejected values for each pattern, in `.ts` and in templates.

## Alternatives considered

- Strict numbers as well (`` `${AnimationType} ${number} ${number}` ``): also catches `"rs 70O"`, but rejects
  `"rs 700ms"` and `thickness="10px"`, which v2 accepts. A break for little gain. Can be done in a later major.
- Fully open strings with suggestions only (`AnimationType | (string & {})`): never an error for a `string`
  variable, but no typo is caught. Rejected, it gives up most of the value of the types.
- `null` only for `progress`, where it has a meaning: tidier hovers, but it rejects values that v2 takes
  silently for 14 props, so it would be a second narrowing. Not proposed; the owner can choose it.
- `data` entries typed loosely (`Record<string, unknown>`): no narrowing, but no checking or completion for
  the main use of `data`. Rejected.
- Types derived from the runtime prop objects (`ExtractPublicPropTypes`): no hand-written interface, but no
  JSDoc on props, unreadable hovers and a public type that changes whenever the internals do. Rejected.
- No global component declaration, or an opt-in `vue-ellipse-progress/global` entry: users of `app.use` would
  get no type checking in templates by default. Rejected.
