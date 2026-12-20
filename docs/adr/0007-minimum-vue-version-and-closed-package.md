# 0007. Minimum Vue version 3.2 and a closed package

- Status: Accepted
- Date: 2026-12-20

## Context

v2.2.0 declares the peer dependency `vue: ^3`. Measured on the PR 2.1 build (the built file mounted in a
DOM and rendered on the server, one run per Vue version): it works with Vue 3.2.0, 3.2.47, 3.3.13, 3.4.38 and
3.5.48, and fails at import on 3.0.11 and 3.1.5 with `Named export 'createElementBlock' not found`. The
compiled templates import `createElementBlock` and `createElementVNode`, which Vue added in 3.2.0. The v2.2.0
file imports the same helpers, so v2 never worked on Vue 3.0 and 3.1 either. The declared range was wrong.

ADR 0003 decided on an `exports` map with only `default` and `./package.json`, which also closes deep imports
(`vue-ellipse-progress/dist/...`). That consequence was not listed there. ADR 0003 also planned a
`vue-ellipse-progress/style.css` export and a CI size report; PR 2.1 defers both.

## Decision

1. The peer dependency is `vue: ^3.2.0`. The owner approved this on 2026-12-20. It states what the library
   needs; no user with a working setup is affected, but raising a peer range is a breaking change on paper:
   package managers warn about the mismatch, and strict ones refuse to install.
2. The closed package (no deep imports) is confirmed as part of the `exports` decision of ADR 0003.
3. The `./style.css` export and the way to switch off the automatic style insertion are decided together, in
   a later PR (see `docs/ROADMAP.md`). The size report in CI is part of PR 2.3.

## Consequences

- `docs/migration/v2-to-v3.md` lists the peer range and the closed deep imports.
- The built-package tests check the peer range.
- A future raise of the minimum (for example when a feature needs Vue 3.3 or 3.5) is again a breaking change
  with its own ADR.

## Alternatives considered

- Keep `^3`: wrong for 3.0 and 3.1, where the library cannot even be imported. Rejected.
- Raise to `^3.5`, the version the library is built with: needlessly drops 3.2 to 3.4 users, which work.
  Rejected.
