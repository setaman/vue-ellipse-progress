# 0005. Linting and formatting with Oxlint and Oxfmt

- Status: Accepted, decisions 1 and 2 superseded by [ADR 0008](0008-default-lint-and-format-config.md)
- Date: 2026-12-20

## Context

v2 uses ESLint 7 with `eslint-plugin-vue` 8 (`vue3-essential`), `eslint:recommended` and Prettier 2 run as an
ESLint rule. Both are several major versions behind (ESLint 10.17, eslint-plugin-vue 10.13, Prettier 3).

Vite+ ships Oxlint 1.98 and Oxfmt 0.83 behind `vp lint`, `vp fmt` and `vp check`:

- Oxfmt formats `.vue`, `.ts`, `.js`, `.scss`, JSON and Markdown natively and is Prettier compatible. Its
  default `printWidth` is 100; the repository uses 120.
- Oxlint lints `.js`, `.ts` and the `<script>` blocks of `.vue` files, and has a built-in `vue` plugin for
  script-level rules. It does not lint Vue templates. ESLint plugins with custom parsers, such as
  `eslint-plugin-vue`, cannot be loaded as Oxlint JS plugins yet.

Tried on the unchanged v2 source: both tools run on all files. With `printWidth: 120` Oxfmt wants to
reformat 10 of 33 files. Oxlint with its default rules reports 28 warnings, all of them Chai property
assertions in the tests (`expect(x).to.be.true`) flagged as unused expressions.

## Decision

1. Oxfmt is the formatter, configured in the `fmt` block of `vite.config.ts` to match the current style
   (`printWidth: 120`). The whole repository is reformatted once, in a commit that contains
   nothing else and is listed in `.git-blame-ignore-revs`.
2. Oxlint is the only linter, configured in the `lint` block: `correctness` as errors, the `vue`, `vitest`,
   `import` and, from phase 3, `typescript` plugins. Rules from the v2 ESLint config are carried over where
   an Oxlint equivalent exists; the ones without an equivalent are listed in the pull request.
3. ESLint, `eslint-plugin-vue` and Prettier are removed. Vue templates are not linted. Template mistakes
   are caught by the SFC compiler and by the tests. From phase 3, when the components are typed, the type
   check of templates (ADR 0004) covers them as well; in phase 2 it does not, because the sources are still
   JavaScript.
4. `vp staged` runs `vp check --fix` on staged files before each commit. CI runs `vp check`.

## Consequences

- Lint and format run in well under a second on this repository and need no extra dependencies.
- Style-only template rules of `vue3-essential` (for example `vue/no-unused-vars` in templates or
  `vue/valid-v-for`) are no longer enforced by a linter. On about ten components this is a small loss.
- Oxfmt is pre-1.0. A formatter upgrade can change output; such changes arrive only with a Vite+ upgrade
  and are committed separately.
- Template linting is revisited when Oxlint supports Vue templates.

## Alternatives considered

- Oxlint plus ESLint 10 with only `eslint-plugin-vue` for templates: full template rule coverage at the
  price of a second linter with its own config and dependency tree. Rejected for now; it is the fallback
  if template mistakes slip through in practice.
- ESLint 10 and Prettier 3 only: stable and complete, but slower and against the goal of one toolchain.
- The community wrapper `oxlint-vue`: not an Oxc project, rule coverage unverified. Rejected.
