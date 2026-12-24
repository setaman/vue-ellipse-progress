# 0015. How the redesign is proven: dependency contract, update cost, benchmark

- Status: Accepted (owner approval on 2026-12-23; point 3 as changed by the owner on 2026-12-24)
- Date: 2026-12-22

## Context

Two project rules need evidence in this phase: behaviour parity with v2 "is proven by tests", and the claim that
one changed prop does not recompute or re-render unrelated state must be proven "with a test or benchmark".

What exists: 459 unit cases. 270 assert on the DOM only, 89 only on component internals through `wrapper.vm`,
40 on both, 34 only check that a child component exists, 24 test the parsers as pure functions and 2 assert
inside a formatter callback. 9 of the 11 spec files mount an internal component with a parsed `options` object
from `tests/helper.js`. No test counts work, and no test compares the whole rendered output.
The redesign replaces exactly the internals that the specs mount and read
([ADR 0013](0013-script-setup-and-composables.md), [ADR 0014](0014-use-circle-composables.md)).

A timing benchmark alone cannot be the proof: timings on CI runners are noisy, and a regression of one extra
parser call per update is far below the noise. Counts are exact and repeatable. The measurement spike of
2026-12-22 used counts (function calls through module mocks, renders through an `updated` hook of a global
mixin in the test) on the unchanged sources and on a prototype; point 2 follows that method.

## Decision

Three instruments and the existing suite. The first two run in CI as part of `pnpm test`.

1. **Dependency contract** (unit test of `useCircle()`, no component). For every value that the composable
   returns the test holds the list of props it may read. It evaluates the value against props that record
   every read and fails when a prop
   outside the list is read, and it changes every prop outside the list and fails when the value's getter runs
   again. The same list is printed as a table in `docs/architecture.md`, so the documentation of "what depends
   on what" cannot drift from the code.
2. **Update cost** (mounted root component). For a fixed list of scenarios the test counts, between two settled
   states, the calls of every exported parser and radius function and the renders of every component, and
   compares them with exact expected numbers. A render is one `updated` call of a component that was already
   mounted; a component that the change creates (the loader when `loading` is switched on) has no `updated`
   call, so mounts are counted next to it and are part of the expected numbers. The scenarios are those of the table in ADR 0014 (`progress` of a
   single circle; the same with dot, gradient, loader and `legend`; a colour; `size`; `loading`; `progress` and
   `thickness` of one entry of a reactive `data` array; `data` replaced by an equal array and by one with a
   changed entry; a parent render with unchanged values; `progress` with a `circle-progress` slot and with a
   default slot from a compiled template, which is the test of the slot rule of ADR 0014), each for the full
   and the half circle where it applies. The file is added before the redesign with the numbers of the v2
   structure, so every later pull request shows its effect as a diff of expected numbers. Module mocks do not
   see calls inside a module: the v2 numbers show one `parseOptions` call where 15 parser calls run, and a
   comment in the spec says so. After the redesign every parser is called from `useCircle()`, which is another
   module, so the mock sees each of those calls; the calls a parser makes inside its own module (`dotParser`
   to `calcThickness`) are a fixed number per call and say nothing about reactivity. The specs unmount what they mount and replace the animation frames, so they do
   not add to the pending-frame fault of the existing specs (roadmap, findings of PR 3.2).
3. **Behaviour parity** rests on the ported cases (below) and on two small additions. A short list of cases
   compares the HTML of the built file with that of the sources (`tests/dist`), because the build compiles
   `<script setup>` components differently from the unit tests. And each structural pull request reports a
   comparison of the rendered DOM before and after for a list of prop combinations, run locally and not kept
   in the repository. The proposal had a third instrument here, DOM snapshots of the root for a matrix of
   props as a golden master in the repository; the owner dropped it on 2026-12-24 (see Alternatives).
4. **Benchmark** (`vp test bench`, reported, not a gate). Mount 100 instances, update `progress` on 100
   instances, update three circles through `data`. Run locally for the pull requests that change the structure
   and at the end of the phase, against the commit before the redesign; the numbers go into the pull request
   and the phase report.

The 459 ported cases stay the functional safety net (ADR 0013, point 6).

The update cost test runs on the Vue version of the repository (3.5). The dependency contract tests the
composable and does not depend on the Vue version. What ADR 0014 says about renders on Vue 3.2 and 3.3 is not tested in
CI (ADR 0009 keeps CI to one run): it is measured by hand with the built file at the end of the phase,
together with the compatibility run of ADR 0013, and reported.

## Consequences

- The goal of the phase becomes a regression test: a later change that makes `radius` read `progress`, or that
  spreads the props again, fails CI with the name of the value.
- Exact render counts are sensitive to Vue's scheduler. A Vue upgrade can change a number without a fault in
  the library; the expected numbers are then updated on purpose, in the upgrade's pull request.
- Nothing in the repository compares the whole rendered output with v2. A difference that no ported case
  asserts can pass CI; the local comparison of point 3 and the manual browser pass are what catches it.
- No new dev dependency: module mocks and `bench` come with Vite+.
- Animations as the browser plays them are still not observed (the DOM emulation has no animation engine). The
  redesign does not touch the CSS, and equal classes, styles and custom properties give the browser the same
  input. No v2 test covers the `animationstart` and `animationend` listeners on the circle, which set and
  remove `ep-animation-playing` (the Safari workaround), because the DOM emulation never fires these events. PR 4.1
  adds a case that dispatches both events and checks the class, written against the unchanged sources. Real-browser tests stay an open question, moved
  from "needed by phase 4" to phase 5; a manual pass through the playground in Chrome, Firefox and Safari
  closes this phase.

## Alternatives considered

- A benchmark as the only proof: noisy, slow, and blind to small regressions. Kept as a report.
- Counting with Vue's `onTrack`/`onTrigger` debug hooks or `app.config.performance`: development-only, tied to
  internals, and they need hooks inside the shipped code. Rejected in favour of counting from outside.
- Visual regression tests in a real browser (Vitest browser mode with Playwright): the strongest parity check,
  but a new dev dependency, browser downloads in CI and flaky pixels for animated SVG. Not needed to prove this
  phase; recorded as the open question it already is.
- DOM snapshots as a golden master in the repository (proposed as point 3): before any source change, a spec
  renders the root for a matrix of prop combinations at three moments and stores the DOM; the structural pull
  requests must reproduce it byte for byte. Built in PR 4.1 (117 cases, a snapshot file of 1.8 MB) and dropped
  by the owner on 2026-12-24 as too heavy for what is a temporary need. The price: 89 of the ported cases
  assert only through internals that are being replaced, so the suite proves less about the rendered result
  during the rewrite than the snapshots would. The same spec is used for the local comparison of point 3.
