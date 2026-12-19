# 0003. Package outputs and style delivery

- Status: Proposed
- Date: 2026-12-19

## Context

v2.2.0 publishes one file, `dist/veprogress.umd.min.js` (128.9 kB, 37.5 kB gzip), referenced by `main`.
It contains Babel output with core-js polyfills and injects its CSS into the page at runtime. There is no
ESM build, no `exports` map and no types.

What users depend on today (all part of the public API contract):

- `import veProgress from "vue-ellipse-progress"` and `import { VeProgress, install } from "vue-ellipse-progress"`,
- no CSS import: the styles arrive with the JavaScript,
- the CDN path `dist/veprogress.umd.min.js` and the global `veprogress`, an object with `install`,
  `VeProgress` and `default`, used as `app.use(veprogress)`.

A Rolldown or Vite library build extracts CSS into a separate `style.css` by default. tsdown has no built-in
runtime injection. Shipping only a separate CSS file would force every user to add an import, which is a
breaking change.

Tried with the unchanged v2 source and `vp pack` (Vite+ 1.11.1):

- ESM and UMD builds work. The UMD global has the same shape as v2.2.0 (`VeProgress`, `default`, `install`),
  and mounts with Vue's global build in a DOM smoke test.
- A small build plugin that folds the emitted CSS back into the entry chunk and inserts one `<style>` tag
  works for both formats.
- UMD, minified, CSS included: 37.3 kB, 8.5 kB gzip. That is 77 % smaller than v2.2.0 gzip, mostly from
  dropping the polyfills.

Vue 3's own browser builds target ES2016.

## Decision

1. Formats: ESM (`dist/veprogress.js`) and minified UMD (`dist/veprogress.umd.min.js`, global `veprogress`).
   No CommonJS build; `require()` resolves to the UMD file, as in v2.
2. `package.json`: `exports` with `types`, `import` and `require` conditions and `./package.json`; `module`
   and `types` fields; `main`, `unpkg` and `jsdelivr` keep pointing to `dist/veprogress.umd.min.js`;
   `sideEffects` lists the entry files, because they insert the styles.
3. Styles stay inside the JavaScript in both formats. The library inserts one `<style>` element on the
   client, once, and does nothing on the server. No user has to import a CSS file. In addition
   `vue-ellipse-progress/style.css` is exported for users who want to load the styles themselves (strict CSP);
   a way to switch off the automatic insertion is decided when that export lands.
4. Syntax target ES2016, the same as Vue 3's browser builds. No polyfills are bundled.
5. Type declarations are bundled into `dist/veprogress.d.ts` once phase 3 provides typed sources (ADR 0004).
6. Every build is checked by `publint` and `@arethetypeswrong/cli`, and by tests that load the built files:
   ESM import, UMD global shape, styles inserted exactly once, no CSS import needed. CI reports the bundle
   size against v2.2.0.

## Consequences

- v2 usage keeps working unchanged: same import, same CDN URL, same global, no CSS import.
- Bundlers get tree-shakeable ESM. The bundle is roughly a quarter of the v2 size.
- API impact, to be listed in `docs/migration/v2-to-v3.md`: polyfills are no longer bundled and the output
  is ES2016. Browsers that run Vue 3 are unaffected. This is the only user-visible change of this ADR and
  needs the owner's approval as part of accepting it.
- The style insertion is library code that needs its own tests (single insertion, server rendering, several
  app instances).

## Alternatives considered

- Separate `style.css` only: smallest JavaScript and the most common convention today, but breaks every
  existing installation. Rejected as default, offered as an additional export.
- Keep the `import "./style.css"` statement in the ESM output (`css.inject` in tsdown): works only when the
  consumer's bundler handles CSS in dependencies and fails in plain Node server rendering. Rejected.
- Render the `<style>` element inside each component's SVG: no global insertion, works with server
  rendering and Shadow DOM, but repeats 5 kB of CSS per instance. Can be revisited in phase 4.
- Target a newer syntax level (Baseline Widely Available, the Vite 8 default): saves little on a library
  of this size and narrows browser support below Vue 3's own. Rejected.
