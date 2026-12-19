# 0001. Start v3 from `master`, keep the earlier migration branch as reference

- Status: Proposed
- Date: 2026-12-19

## Context

`master` holds the released v2.2.0: Vue 3 Options API in plain JavaScript, built with Vue CLI 5, with 11 unit
spec files (459 test cases at run time).

The branch `250-migrate-project-to-modern-tooling` is an earlier, unfinished migration. It converts the main
circle path to `<script setup lang="ts">` and adds `src/types.ts`, but:

- all unit tests are deleted and none is ported,
- half circle, loaders and the dot still use the old mixin, and dot rendering is commented out,
- it changes the public API without a record (`install(app, name)` became `install(app, props)`, runtime prop
  definitions and validators are gone, several prop types are narrower than v2, the UMD build is gone),
- its tooling (Vite 6, Vitest 3, TypeScript 5.7, ESLint 9, Prettier 3) is two major versions behind today.

Nothing from the branch was published to npm (latest is 2.2.0).

`dev` is the integration branch for v3. It is 8 commits behind `master` and has no commits of its own.

## Decision

v3 work starts from `master`. `dev` is fast-forwarded to `master` and becomes the target of all v3 pull
requests. The earlier branch is kept as reference material and is not merged or rebased.

Carried over from the branch as ideas, each in its own phase and reviewed against the v2 behaviour:

- `AGENTS.md` and the agent skills under `.agents/skills` (phase 1),
- `src/types.ts` with template literal types for the string-shorthand props (phase 3),
- one computed value per parsed prop and radius functions with explicit arguments (phase 4).

## Consequences

- The v2 test suite stays the safety net from the first commit on.
- The tooling is set up once, on current versions, instead of being upgraded twice.
- Work already done on the branch is redone where it is still wanted. This is accepted because the redo
  happens under tests.

## Alternatives considered

- Continue on the branch: rejected. It would mean restoring the tests against already changed code, which
  cannot prove parity with v2, and undoing unrecorded API changes.
- Cherry-pick the branch's commits onto `master`: rejected. The commits mix tooling, typing and behaviour
  changes.
