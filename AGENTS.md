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
- Never publish to npm (do not run `npm run publish-beta`), create tags or releases. The owner releases and merges.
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

## Commands (current, v2 tooling)

Node 22.18 or newer (Node 24 in CI) is required: Vite+ does not run on older versions.

The tooling is being replaced in phases 1 and 2. Until then:

| Task | Command |
| --- | --- |
| Install | `npm ci` |
| Dev server (demo) | `npm run serve` |
| Lint | `npm run lint` |
| Unit tests | `npm run test` (Vitest via Vite+, `vp test run`); watch mode: `npx vp test` |
| Build | `npm run build` |

The commands change with the tooling PRs of phases 1 and 2; update this table in the same PR.

## Agent skills

Skills live in `.agents/skills/` (single source). `.claude/skills` is a symlink to it, never copy skills into
`.claude/`.

| Skill | Upstream | Local structure |
| --- | --- | --- |
| `vue` | [antfu/skills](https://github.com/antfu/skills) `skills/vue` | Mirrors upstream 1:1 |
| `vue-best-practices` | [vuejs-ai/skills](https://github.com/vuejs-ai/skills) `skills/vue-best-practices` | Distilled: only plugin and app-configuration guidance, refs in `reference/` |

### Updating skills

1. Check upstream for changes: `gh api "repos/<owner>/skills/commits?path=skills/<name>&per_page=5"`, compare with
   `GENERATION.md` (vue) or `metadata.version` in `SKILL.md` (vue-best-practices).
2. `vue`: replace `SKILL.md`, `GENERATION.md` and `references/*` with upstream as-is.
3. `vue-best-practices`: keep the distilled index (Plugins and App Configuration sections) and the `reference/`
   folder name. Pull in only the upstream reference files that the index links to; bump `metadata.version`.
4. Verify every link in each `SKILL.md` resolves to a non-empty file.
