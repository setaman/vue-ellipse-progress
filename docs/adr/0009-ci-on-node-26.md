# 0009. CI runs on Node 26 only

- Status: Accepted
- Date: 2026-12-20

## Context

[ADR 0002](0002-vite-plus-toolchain.md) planned CI on Node 24 and 26 and, optionally, a non-blocking job
against `vue@rc`. PR 2.3 implemented both. The owner decided that they are not worth their weight: the library
runs in browsers, so Node only matters for the tooling and the tests, and `.node-version` already pins 26.

## Decision

1. CI runs once, on Node 26, taken from `.node-version` so that CI and contributors use the same version.
2. There is no job against `vue@rc`. Vue 3.6 is looked at when it is stable (see the deferred items in
   `docs/ROADMAP.md`).

This supersedes the sentences of ADR 0002 about CI on Node 24 and 26 and about the `vue@rc` job. The rest of
ADR 0002, including the Node versions that contributors may use (`^22.18.0 || ^24.11.0 || >=26.0.0`), stays.

## Consequences

- One CI job less and no matrix: faster and simpler to read. The job keeps the name `build-test`, so required
  status checks on `dev` that use that name keep working.
- A tooling problem that appears only on Node 24 or 22 is found by a contributor, not by CI.
- A Vue 3.6 incompatibility is found after 3.6 is stable, not before.

## Alternatives considered

- Keep the matrix and the `vue@rc` job: rejected by the owner.
- Node 24 only: it is the oldest supported LTS line, but contributors and `.node-version` use 26.
