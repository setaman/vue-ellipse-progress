# 0003. Package outputs and style delivery

- Status: Accepted
- Date: 2026-12-20

## Context

v2.2.0 publishes one file, `dist/veprogress.umd.min.js` (128.9 kB, 37.5 kB gzip), referenced by `main`.
It contains Babel output with core-js polyfills and injects its CSS into the page at runtime. There is no
ESM build, no `exports` map and no types.

What users depend on today:

- `import veProgress from "vue-ellipse-progress"` and `import { VeProgress, install } from "vue-ellipse-progress"`,
- no CSS import: the styles arrive with the JavaScript,
- the CDN path `dist/veprogress.umd.min.js` and the global `veprogress`, an object with `install`,
  `VeProgress` and `default`, used as `app.use(veprogress)` after a classic script tag.

jsDelivr served the package about 29,700 times between 2026-11-19 and 2026-12-19, of which about 18,900
were v2.2.0 and 9,700 were v1.3.1. npm counted 61,770 downloads in the same period.

A Rolldown or Vite library build extracts CSS into a separate `style.css` by default. tsdown has no built-in
runtime injection. Shipping only a separate CSS file would force every user to add an import.

Tried with the unchanged v2 source and `vp pack` (Vite+ 1.11.1):

- ESM and UMD builds both work.
- A small build plugin that folds the emitted CSS back into the entry chunk and inserts one `<style>` tag
  works.
- ESM with the CSS included: 52.5 kB, 10.7 kB gzip. Minified: 34.4 kB, 8.4 kB gzip. That is 78 % smaller
  than v2.2.0 gzip, mostly from dropping the polyfills.

Vue 3's own browser builds target ES2016.

## Decision

1. The package is ESM only: `dist/veprogress.js`. There is no UMD build and no CommonJS build. The owner
   approved this breaking change on 2026-12-20.
2. `package.json`: `"type": "module"`; `exports` with a `default` condition and `./package.json`; `main`,
   `module`, `unpkg` and `jsdelivr` point to `dist/veprogress.js`; `sideEffects` lists the entry file,
   because it inserts the styles. The `types` condition and the `types` field are added in phase 3, in the
   same pull request that first emits the declarations, so the metadata never points to a missing file.
3. Styles stay inside the JavaScript. The library inserts one `<style>` element on the client, once, and
   does nothing on the server. No user has to import a CSS file. In addition
   `vue-ellipse-progress/style.css` is exported for users who want to load the styles themselves (strict CSP);
   a way to switch off the automatic insertion is decided when that export lands.
4. Syntax target ES2016, the same as Vue 3's browser builds. No polyfills are bundled.
5. Type declarations are bundled into `dist/veprogress.d.ts` once phase 3 provides typed sources (ADR 0004).
6. Every build is checked by `publint`, from phase 3 also by `@arethetypeswrong/cli`, and by tests that load
   the built file: default and named imports, styles inserted exactly once, no CSS import needed. CI reports
   the bundle size against v2.2.0.

## Consequences

- Bundler usage of v2 keeps working unchanged: same imports, no CSS import. Bundlers get tree-shakeable ESM
  at roughly a quarter of the v2 size.
- API impact, each with an entry in `docs/migration/v2-to-v3.md` and a `BREAKING CHANGE:` commit:
  - The UMD file `dist/veprogress.umd.min.js` and the global `veprogress` are removed. Pages that load the
    library with a classic script tag switch to a module script with an import map for `vue`, or stay on
    `vue-ellipse-progress@2`.
  - `require("vue-ellipse-progress")` works only where Node can require ES modules (Node 20.19, 22.12 or
    newer) or where the bundler or test runner handles ESM dependencies.
  - Polyfills are no longer bundled and the output is ES2016. Browsers that run Vue 3 are unaffected.
- The README documents the CDN URL without a version. jsDelivr resolves such URLs to `latest`, so pages
  using it get a 404 on the day v3 becomes `latest`, without having upgraded. How to soften this is an open
  question for the release phase (see `docs/ROADMAP.md`).
- The docs site and the README need new CDN instructions. Recorded for the migration guide.
- The style insertion is library code that needs its own tests (single insertion, server rendering, several
  app instances).

## Alternatives considered

- Keep a UMD build next to ESM: no break for script-tag users at the cost of one more output format.
  Proposed first, rejected by the owner: v3 is the major release in which such breaks are made.
- Ship UMD in v3 as deprecated and remove it in v4: softer, but carries the format for another major.
  Rejected with the same reasoning.
- Separate `style.css` only: smallest JavaScript and the most common convention today, but breaks every
  existing installation. Rejected as default, offered as an additional export.
- Keep the `import "./style.css"` statement in the ESM output (`css.inject` in tsdown): works only when the
  consumer's bundler handles CSS in dependencies and fails in plain Node server rendering. Rejected.
- Render the `<style>` element inside each component's SVG: no global insertion, works with server
  rendering and Shadow DOM, but repeats 5 kB of CSS per instance. Can be revisited in phase 4.
- Target a newer syntax level (Baseline Widely Available, the Vite 8 default): saves little on a library
  of this size and narrows browser support below Vue 3's own. Rejected.
