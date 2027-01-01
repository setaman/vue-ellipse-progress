# 0018. The legend keeps its v2 structure: the default slot is always forwarded

- Status: Accepted (owner decision on 2027-01-01)
- Date: 2027-01-01
- Supersedes: what [ADR 0014](0014-use-circle-composables.md), rule 7, says about the legend's default slot and
  about `Counter` rendering the formatter result and the default value. Two side effects of
  [ADR 0016](0016-behaviour-changes-of-the-redesign.md), point 5, do not happen; they are listed below. The
  `circle-progress` slot is not affected.

## Context

ADR 0014, rule 7, forwards a slot of the application only when it was passed, for `circle-progress` and for the
legend's default slot. A forwarded slot is a dynamic slot when the application passes no slots at all, so Vue
renders the child with every render of the root. For `circle-progress` the two template branches were measured in
PR 4.4 and stay: without them mounting 100 instances takes 241 ms instead of 198 ms and a `progress` update 48 ms
instead of 34 ms, because every container renders and every circle builds the slot scope.

PR 4.5 built the same for the legend and measured it (means, `vue` 3.5.48, the machine of the pull request):

| Benchmark                          | Two branches | Always forwarded |
| ---------------------------------- | ------------ | ---------------- |
| Mounting 100 instances             | 215 ms       | 220 ms           |
| `progress` update on 100 instances | 34 ms        | 34 ms            |
| `color` change on 100 instances    | 31.5 ms      | 33.5 ms          |
| The same with a `legendFormatter`  | 31.8 ms      | 33.7 ms          |
| Three circles through `data`       | 0.48 ms      | 0.49 ms          |

The runs of one state differ by 2 to 3 %. The only difference above that is the colour change, about 0.02 ms per
instance: the cost of one render of `Counter`, a `<span>` with one text node.

What the two branches cost:

- A default slot that the application adds or removes while the component is mounted mounts the counter again,
  and the legend counts from `0` once more. v2 keeps the counter.
- `legendFormatter` is no longer called with every render of the root, so a formatter that reads state Vue
  cannot track is refreshed later than in v2.
- The `<span>` around the legend value moves into `Counter` and loses the scope attribute of the root.
- Eight more lines in the root's template, the formatter logic in a second component and two entries in the
  migration guide.

## Decision

The legend keeps the structure of v2. The root always passes its slot content to `Counter`: the result of
`legendFormatter`, else the default slot of the application, else the formatted value. `Counter` renders the
wrapper element and the slot, and the count is the composable `useCounter()`.

`Counter` therefore renders with every render of the root, as in v2. The update cost spec records that render
(`Counter: 1` for a change that leaves the legend as it is).

## Consequences

- No behaviour of the legend changes against v2: the same DOM including the scope attributes, the same calls of
  `legendFormatter`, and a default slot can come and go without a new count.
- These two side effects of ADR 0016, point 5, do not happen: "`legendFormatter` is called when the counter
  renders" and, for the default slot, "a slot added or removed while mounted". The migration guide has no entry
  for them. The entry for the `circle-progress` slot stays.
- The goal "a change does not render unrelated parts" has this one measured exception. It is one small component
  per instance and below what the benchmark can resolve for a `progress` update.
- If a later measurement shows a cost, for example with a formatter that is expensive to call, the branches can
  be added in a minor release: they change timing, not API.

## Alternatives considered

- **Two branches, as ADR 0014 planned.** Built and measured in PR 4.5, see above. Gains one render of a small
  component and pays with two behaviour changes for users.
- **One `<counter>` with a conditional slot template** (`<template v-if="$slots.default" #default>`). Vue compiles
  a conditional slot to dynamic slots, which forces the render as well.
- **No `Counter` component, the count in the root.** Every step of a count would render the root with its list
  of circles, 60 times per second while a legend counts.
