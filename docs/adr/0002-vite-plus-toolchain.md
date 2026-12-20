# 0002. Vite+ as the single toolchain

- Status: Accepted
- Date: 2026-12-20

## Context

v2 is built with Vue CLI 5 (webpack, Babel), tested with Mocha and Chai, linted with ESLint 7 and formatted
with Prettier 2. Vue CLI is in maintenance mode. The goal of v3 is a current, fast and fully typed stack with
as few moving parts as possible.

Vite+ (`vite-plus`, MIT) bundles the VoidZero tools behind one CLI (`vp`) and one config file
(`vite.config.ts`). It reached 1.0 on 2026-09-28 and has shipped roughly weekly since. Versions on npm on
2026-12-19:

| Tool        | Version              | Role                                             | Maturity                             |
| ----------- | -------------------- | ------------------------------------------------ | ------------------------------------ |
| `vite-plus` | 1.11.1               | CLI, config, task runner, git hooks              | Stable 1.x                           |
| Vite        | 8.4.4                | Dev server (playground)                          | Stable                               |
| Rolldown    | 1.5.1                | Bundler under Vite and tsdown                    | Stable                               |
| tsdown      | 0.23.10 (bundled)    | Library build, `vp pack`                         | Pre-1.0, shipped inside stable Vite+ |
| Vitest      | 5.1.2                | Tests, `vp test`                                 | Stable                               |
| Oxlint      | 1.98.0               | Lint, `vp lint`                                  | Stable                               |
| Oxfmt       | 0.83.0               | Format, `vp fmt`                                 | Pre-1.0, shipped inside stable Vite+ |
| tsrs        | 7.1.0-rc.5 (bundled) | Type-aware lint and type check inside `vp check` | See ADR 0004                         |
| Vue         | 3.5.48               | Build and test target                            | Stable. 3.6 is at rc.20              |

Vite+ requires Node `^22.18.0 || ^24.11.0 || >=26.0.0`. Node 26 and 24 are the current LTS lines.

Tried in a throwaway copy of `master` with Vite+ 1.11.1 (nothing of it is committed):

- `vp test`: the 11 v2 spec files run under Vitest 5 after one mechanical change (import `expect` from
  `vite-plus/test` instead of `chai`). With happy-dom all 459 cases are reported as passed, but the run still
  exits with an error: seven tests use Mocha's `done` callback, which Vitest no longer supports, so their
  assertions run after the test has ended and are reported as uncaught errors. These seven must become
  async before the run is green. With jsdom 31, 13 cases fail on CSS serialisation differences.
- `vp pack`: the unchanged v2 source builds in about 0.3 s. See ADR 0003.
- `vp lint` and `vp fmt` run on the `.js` and `.vue` files. See ADR 0005.

`vp migrate` cannot be used: it needs an existing Vite 7 and Vitest 4 setup. The setup is done by hand.

## Decision

Adopt Vite+ as the only toolchain entry point:

- `vp test` (Vitest 5, happy-dom) replaces Mocha and Chai.
- `vp pack` (tsdown, Rolldown) replaces the Vue CLI library build. `unplugin-vue` compiles the SFCs.
- `vp dev` serves the playground (`src/App.vue`) and replaces `vue-cli-service serve`.
- `vp check` (Oxfmt, Oxlint) replaces ESLint and Prettier.
- `vp staged` and `.vite-hooks` replace Husky. commitlint stays for the `commit-msg` hook.
- All configuration lives in `vite.config.ts`.
- pnpm replaces npm as the package manager, pinned through the `packageManager` field. Node is pinned
  through `.node-version` (26). CI runs on Node 24 and 26 through `voidzero-dev/setup-vp`.
- The library is built and tested against the latest stable Vue (3.5). Vue 3.6 is a pre-release and is not
  adopted. CI may run the tests against `vue@rc` as a non-blocking job.

New dev dependencies and why: `vite-plus` (the toolchain), `unplugin-vue` (SFC compiler plugin for
`vp pack`), `@vitejs/plugin-vue` (SFC compiler plugin for `vp dev` and `vp test`), `happy-dom` (DOM for tests),
`sass-embedded` (the existing SCSS, replaces `sass` and `sass-loader`).

Removed: `@vue/cli-*`, `@babel/*`, `eslint*`, `prettier`, `chai`, `sass`, `sass-loader`, `husky`,
`.browserslistrc`, `babel.config.js`, `postcss.config.js`, `vue.config.js`, `.eslintrc.js`.

The library keeps zero runtime dependencies. `vue` stays the only peer dependency.

## Consequences

- One dependency and one config file for build, test, lint, format, hooks and tasks.
- Tool versions are pinned by the Vite+ release. Upgrading Vite+ upgrades all of them together. A newer
  Vitest or Oxlint cannot be picked independently.
- Test imports come from `vite-plus/test`. Leaving Vite+ later means rewriting those imports and splitting
  `vite.config.ts` into the tools' own config files. All tools underneath are usable on their own, which is
  the fallback.
- tsdown and Oxfmt are pre-1.0. They are used through the stable Vite+ release that pins them. Fallback for
  the build: Vite library mode (`vp build` with `build.lib`). Fallback for formatting: Prettier 3.
- Contributors need pnpm and a Node version that Vite+ supports (`^22.18.0 || ^24.11.0 || >=26.0.0`, so not
  23 or 25). `CONTRIBUTING.md` and `AGENTS.md` are updated with the
  tooling.

## Alternatives considered

- Vite 8, Vitest 5, Oxlint, Oxfmt and tsdown installed separately: the same tools with four more config
  files and manual version alignment. Kept as the fallback.
- Vite library mode instead of `vp pack`: works, but declaration bundling needs an extra plugin and Vite+
  points library builds to `vp pack`.
- Stay on ESLint and Prettier: see ADR 0005.
