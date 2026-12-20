# AGENTS.md

Guidance for coding agents working in this repository. Keep it in sync with the tooling.

## What this is

`vue-ellipse-progress` is a published Vue 3 component library (animated circle progress bars). `master` is the
released v2 line. v3 is being built on `dev`: modern toolchain (Vite+), strict TypeScript, redesigned
internals on the Composition API. Read [docs/ROADMAP.md](docs/ROADMAP.md) for the current phase and
[docs/architecture.md](docs/architecture.md) for how the code works.

## The public API is a contract

Everything a user can depend on is public API: package entry points and export names (default plugin export,
`VeProgress`, `install`), the `ve-progress` component name, every prop with its accepted formats and
default, every slot and its scope, the `ep-*` class names and `--ep-*` custom properties.

- v2.2.0 is the compatibility baseline. Follow semver.
- Do not change public API without the owner's explicit approval. A change needs an ADR, an "API impact" section in the
  PR, an entry in `docs/migration/v2-to-v3.md` and a `!` or `BREAKING CHANGE:` marker in the commit.
- A replaced API keeps working, gets `@deprecated` JSDoc and a dev-only console warning.
- Never publish to npm (do not run `pnpm run publish-beta`), create tags or releases. The owner releases and merges.
- The library has no runtime dependencies. `vue` is the only peer dependency.

## Workflow

- Branch from `dev`, open PRs against `dev`. Never push to `master` or to `250-migrate-project-to-modern-tooling`
  (reference material only).
- Conventional Commits, in English.
- One phase at a time, small PRs, each leaving lint, type check, build and tests green. Do not mix phases.
- Update docs in the same PR as the code: `docs/architecture.md` for structural changes,
  `docs/migration/v2-to-v3.md` for user-visible changes, an ADR for every non-trivial decision (accepted ADRs
  are not edited, a new ADR supersedes them).
- Record out-of-scope findings in `docs/ROADMAP.md` instead of fixing them on the side.
- A new dev dependency needs a one-line justification in the PR.
- Check versions of tools against npm, never from memory.

## Commands

Node 22.22.1, 24.11 or 26 and newer, not 23 or 25 (`.node-version` pins 26, CI runs 24 and 26) and pnpm (pinned by `packageManager`) are required:
Vite+ does not run on older Node versions.

| Task                       | Command                                                                                                   |
| -------------------------- | --------------------------------------------------------------------------------------------------------- |
| Install                    | `pnpm install` (CI: `pnpm install --frozen-lockfile`)                                                     |
| Dev server (playground)    | `pnpm dev`                                                                                                |
| Lint and format            | `pnpm check` (Oxfmt and Oxlint, `vp check`); fix: `pnpm check:fix`. Single tools: `pnpm lint`, `pnpm fmt` |
| Type check                 | `pnpm typecheck` (`tsc --noEmit --runExternalCode`, TypeScript 7 with `@vue/content-mapper`, ADR 0004)    |
| Unit tests                 | `pnpm test` (Vitest through Vite+); watch mode: `pnpm exec vp test --project unit`                        |
| Build                      | `pnpm build` (`vp pack` writes `dist/veprogress.js`)                                                      |
| Tests of the built package | `pnpm build && pnpm test:dist`                                                                            |
| Package lint               | `pnpm publint` (after `pnpm build`)                                                                       |
| Bundle size report         | `pnpm size` (after `pnpm build`): raw, gzip and brotli size against v2.2.0                                |

Type tooling (ADR 0004): `typescript` and `@vue/content-mapper` are pinned to exact versions, because the mapper is
an alpha, and upgraded on purpose (`pnpm-workspace.yaml` excludes that version from the release-age policy). Never
use `vue-tsc`, it does not run on TypeScript 7. `tsconfig.json` has `checkJs` off while the sources are JavaScript: a
JavaScript file is type-checked when it starts with `// @ts-check`. `vp check` does not type-check; only
`pnpm typecheck` does. Editors: the Vue extension keeps working on TypeScript 6 until the v4 tooling is released; `pnpm typecheck` is the authority. The fallback if the mapper blocks work is in the ADR.

CI (`.github/workflows/build-test.yml`) installs through `voidzero-dev/setup-vp` (exact tag, Vite+ and pnpm
versions come from `package.json`) and runs `pnpm check`, `pnpm typecheck`, `pnpm test`, `pnpm build`, `pnpm test:dist` and
`pnpm publint` on Node 24 and 26. Two more jobs never block a pull request: `Bundle size` writes the size
against v2.2.0 and the base branch into the job summary, and `Vue release candidate` runs tests and build
against `vue@rc`.

Run `pnpm check`, `pnpm typecheck`, `pnpm test`, `pnpm build`, `pnpm test:dist` and `pnpm publint` before every PR. Never run
`pnpm run publish-beta`: the owner publishes. Git hooks live in `.vite-hooks` (installed by `vp config` through
`pnpm install`): pre-commit runs `vp staged`, which runs `vp check --fix` on staged files, commit-msg runs
commitlint. Keep this table in sync when the tooling changes.

## Agent skills

Skills live in `.agents/skills/` (single source). `.claude/skills` is a symlink to it, never copy skills into
`.claude/`.

| Skill                | Upstream                                                                          | Local structure                                                             |
| -------------------- | --------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| `vue`                | [antfu/skills](https://github.com/antfu/skills) `skills/vue`                      | Mirrors upstream 1:1                                                        |
| `vue-best-practices` | [vuejs-ai/skills](https://github.com/vuejs-ai/skills) `skills/vue-best-practices` | Distilled: only plugin and app-configuration guidance, refs in `reference/` |

### Updating skills

1. Check upstream for changes: `gh api "repos/<owner>/skills/commits?path=skills/<name>&per_page=5"`, compare with
   `GENERATION.md` (vue) or `metadata.version` in `SKILL.md` (vue-best-practices).
2. `vue`: replace `SKILL.md`, `GENERATION.md` and `references/*` with upstream as-is.
3. `vue-best-practices`: keep the distilled index (Plugins and App Configuration sections) and the `reference/`
   folder name. Pull in only the upstream reference files that the index links to; bump `metadata.version`.
4. Verify every link in each `SKILL.md` resolves to a non-empty file.
