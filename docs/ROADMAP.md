# Roadmap to v3

v3 moves the library to a current, fully typed stack and redesigns its internals. v2 usage keeps working,
except for breaking changes that the owner approved and that are recorded in an ADR and in the migration
guide. Approved so far (ADR 0003): the package is ESM only, so the UMD file and the `veprogress` global are
removed, and the output is ES2016 without bundled polyfills. `master` stays the released v2 line. v3 work is
integrated on `dev`.

## Phases

| # | Phase | Status |
| --- | --- | --- |
| 1 | Baseline: docs structure, v2 tests ported to the new runner against unchanged code | Plan approved 2026-12-20, implementation next |
| 2 | Tooling: build, lint, format, type check, CI, package outputs | Plan approved 2026-12-20, starts after phase 1 |
| 3 | TypeScript and public types | Not started |
| 4 | Props and reactivity redesign | Not started |
| 5 | Release preparation: migration guide, docs site, pre-releases | Not started |

Each phase has a research step (ADRs in status Proposed, a plan) and an implementation step (small pull
requests against `dev`, each leaving checks green). A phase starts after the previous one is approved.

## Stack migration plan (phases 1 and 2)

Phases 1 and 2 were researched together, because the baseline already needs the new test runner. Decisions
are recorded in [ADR 0001 to 0005](adr/README.md), accepted by the owner on 2026-12-20. Versioning and
release channels are in ADR 0006. The target stack: Vite+ 1.x (Vite 8, Rolldown, tsdown,
Vitest 5, Oxlint, Oxfmt), TypeScript 7.1 with the Vue content mapper, Vue 3.5, pnpm, Node 26.

No library source file changes behaviour in these two phases. TypeScript conversion is phase 3.

Before the first pull request `dev` is fast-forwarded to `master` (it is 8 commits behind and has nothing
of its own).

### Phase 1: Baseline

| PR | Content | Done when |
| --- | --- | --- |
| 1.1 | Docs skeleton: `docs/architecture.md` describing v2 as it is, `docs/migration/v2-to-v3.md` (empty frame), `AGENTS.md` and agent skills carried over from the earlier branch and corrected | Docs describe the code on `dev` |
| 1.2 | Add Vite+ for tests only. Port the 11 spec files to Vitest 5 with happy-dom: `expect` from `vite-plus/test`, the 7 `done` callbacks become async. Remove Mocha and Chai. CI moves from Node 20 to 24, which Vite+ requires, and runs on every pull request instead of only when `src/**` changes, so this and the following tooling PRs are checked. Source files and the Vue CLI build stay untouched | The same 459 cases pass under `vp test`; lint and the Vue CLI build still pass |

Every changed or removed test is listed with its reason in the pull request.

### Phase 2: Tooling

| PR | Content | Done when |
| --- | --- | --- |
| 2.1 | Build: `vp pack` for an ESM-only package with the styles inside the JavaScript, `exports` map, `vp dev` playground, tests that load the built file, `publint`. Remove Vue CLI, webpack, Babel, PostCSS config and browserslist. Switch npm to pnpm. The `lint` script, which ran through `vue-cli-service lint`, calls ESLint directly and its parser setting no longer needs the Babel config; ESLint and Prettier themselves stay until PR 2.2. The existing CI workflow gets the new install, lint, build and test commands so it keeps checking this PR; its rework is PR 2.3. First entries in the migration guide: UMD build and global removed, ES2016 output (ADR 0002, 0003) | v2 bundler usage works against the built file (default and named import, no CSS import); lint, build and tests pass in CI; size reported against v2.2.0 |
| 2.2 | Lint and format: Oxlint and Oxfmt configured in `vite.config.ts`, one formatting-only commit, `vp staged` and `.vite-hooks` replace Husky, commitlint stays. Remove ESLint and Prettier (ADR 0005) | `vp check` passes; hooks work in a fresh clone |
| 2.3 | CI: `setup-vp`, Node 24 and 26: `vp check`, `vp test`, `vp pack`, package checks, size report. Non-blocking job against `vue@rc` | CI green on `dev` |
| 2.4 | Type tooling: `tsconfig.json`, TypeScript 7.1, `@vue/content-mapper`, `typecheck` task covering `vite.config.ts` and the test helpers. Update `CONTRIBUTING.md`, `README.md` development section and `AGENTS.md`. Phase report in this file (ADR 0004) | `typecheck` passes in CI; docs match the tooling |

Order matters in two places: 1.2 comes before any build change, so the tests guard the build swap; 2.1
comes before 2.2, so the reformatting commit does not collide with the build changes.

## Open questions

| Question | Needed by | Note |
| --- | --- | --- |
| Lowest supported Vue 3 version. v2 declares `vue: ^3` | Owner decision | Measured in PR 2.1 against the built file: it works with Vue 3.2.0 to 3.5.48 (client mount and server rendering) and fails at import on 3.0.11 and 3.1.5, because the compiled templates import `createElementBlock` and `createElementVNode`, added in Vue 3.2.0. The v2.2.0 file imports the same helpers, so v2 never worked on 3.0 and 3.1 either. Recommendation: declare `^3.2.0` as the peer range, which only states the truth, but raising a peer range counts as a break and needs approval. Not changed in PR 2.1 |
| How users switch off the automatic style insertion when they load `style.css` themselves | Before the `style.css` export lands | PR 2.1 inserts the styles automatically (one `<style data-vep-css="<hash>">` in `document.head`, skipped without a `document`) and does not export `style.css` yet, see Deferred. The attribute is not public API. The switch needs a deliberate design, for example a documented marker element, and an owner decision, because it becomes public API |
| Quality of declarations generated through the Vue content mapper (internal `__VLS_*` types in the output) | Phase 3 | Decides between the mapper and the `vue-tsc` fallback for declarations (ADR 0004) |
| Runtime prop definitions and validators next to typed props. v2 prints dev warnings from validators, and type-only `defineProps` would drop them | Phase 3 | Part of the public behaviour |
| Real-browser tests for the CSS animations (Vitest browser mode with Playwright) | Phase 4 | The DOM emulation cannot observe animations |
| Pages that load the unversioned jsDelivr URL of the removed UMD file get a 404 when v3 becomes `latest` | Phase 5 | Options: announce it in a last 2.x release and README with the advice to pin `@2`; ship a small file at the old path that logs an error with a link to the migration guide |
| Changelog and release tooling. `auto-changelog` stays for now; Vite+ plans a `vp release` command | Phase 5 | Version scheme and dist-tags are decided in ADR 0006. The owner releases |

## Deferred

| Item | Why | Revisit |
| --- | --- | --- |
| Type check and type-aware lint rules inside `vp check` | Vite+ 1.11 cannot run content mappers in its lint path | When Vite+ supports it |
| Vue template linting | Oxlint lints only the `<script>` blocks of `.vue` files | When Oxlint supports templates |
| Vue 3.6 (Vapor mode) | Pre-release (rc.20) | When 3.6 is stable |
| `./style.css` export (ADR 0003, point 3) | Needs the switch-off design above, and nothing in the PR 2.1 "done when" column needs it | With the style switch-off decision, phase 2 or 3 |
| Bundle size report in CI (ADR 0003, point 6) | PR 2.1 reports the size in its description; the CI step belongs to the CI rework | PR 2.3 |
| `tsrs` as the compiler | First stable release on 2026-12-18 | With the `vp check` item above |

## Findings outside the current scope

- The CI workflow runs only when `src/**` changes, so changes to tests, config or dependencies are not
  checked. Fixed in PR 1.2.
- The `progress` prop is declared with `require` instead of `required`, so it is optional at runtime. v3
  types must keep it optional unless a break is approved (phase 3).
- The `circle-progress` slot (experimental in 2.2.0) exposes the internal parsed options object. Its
  contract has to be decided before the internals are redesigned (phase 4).
- The README build badge points to a workflow file that does not exist (`build.yml`).
