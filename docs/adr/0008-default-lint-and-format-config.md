# 0008. Default lint and format configuration

- Status: Accepted
- Date: 2026-12-20

## Context

[ADR 0005](0005-oxlint-and-oxfmt.md) decided on Oxfmt and Oxlint and, in decisions 1 and 2, to configure them
so that they match the v2 setup: `printWidth: 120`, the rules of the v2 ESLint config (`eslint:recommended`
and the script rules of `vue3-essential`) carried over where Oxlint has an equivalent.

The first implementation (PR 2.2) followed that and needed about 50 explicit rules, formatter options
(`printWidth`, `trailingComma`, `sortPackageJson`), and ignore patterns for the playground and the ported
tests. The owner decided on 2026-12-20 to skip everything from the previous tooling and to start from the
recommended defaults for Vue.

## Decision

1. Oxfmt runs with its defaults. The `fmt` block only ignores files that are not ours to format: `dist`, the
   lockfile, the generated `CHANGELOG.md`, `changelog-template.hbs` (whitespace-sensitive template of
   `auto-changelog`) and the mirrored agent skills (`.agents`, `.claude`). Oxfmt reads the `.editorconfig`
   of the repository, so its `max_line_length = 120` still applies. Markdown and `src/App.vue` are formatted.
2. Oxlint runs with its default rules (the `correctness` category, reported as warnings) and the plugins
   `oxc`, `typescript`, `unicorn` and `vue`. The `vue` plugin is the one that lints the `<script>` of `.vue`
   files. No v2 ESLint rule is carried over, nothing is ignored except `dist`.
3. Warnings do not fail `vp check`. They are reported so that they get fixed, not so that they block.
4. The repository is reformatted once more with these defaults, in a formatting-only commit that is added to
   `.git-blame-ignore-revs`.
5. This supersedes decisions 1 and 2 of ADR 0005. Its other decisions stand.

## Consequences

- Less configuration to maintain; tool upgrades bring new default rules without edits.
- Vue templates are still not linted (ADR 0005, decision 3). The script rules ESLint had and Oxlint lacks
  (`no-unused-vars` in `.vue` files, `vue/no-mutating-props`, `vue/no-ref-as-operand`,
  `vue/no-setup-props-destructure`, `vue/require-valid-default-prop` and two deprecated-API rules) are not
  enforced. This is accepted.
- `vp check` reports 28 warnings today, all in `tests/unit`: the ported v2 tests use Chai-style assertions
  (`expect(x).to.be.true`), which Oxlint calls unused expressions. They disappear when the assertions are
  modernised. Changing tests needs a stated reason, so it is not done here.
- `<script setup>` macros (`defineProps` and others) are known to the default config only through the
  `vue` plugin; if `no-undef` is enabled later it needs globals for them.

## Alternatives considered

- Keep the v2-parity configuration of the first PR 2.2 draft: closest to the old behaviour, more
  configuration. Rejected by the owner.
- Add the `vitest` and `import` plugins now (ADR 0005 listed them): they report errors for the Chai-style
  tests and have little to say about the current code. Add them when the tests are modernised.
