# Migrating from v2 to v3

> Work in progress. This guide is written as changes land on `dev`. Each breaking or deprecating change adds
> an entry here in the same pull request.

v3 aims to keep v2 usage working. Every change that cannot is listed below with the reason and what to do.

## Breaking changes

Approved by the owner and recorded in [ADR 0003](../adr/0003-package-outputs-and-styles.md).

### The package is ESM only: UMD build and `veprogress` global removed

v2 shipped one file, `dist/veprogress.umd.min.js`. v3 ships `dist/veprogress.js`, an ES module. There is no UMD
and no CommonJS build.

**Who is affected:** pages that load the library with a classic `<script src=".../veprogress.umd.min.js">` tag and
use the `veprogress` global. Bundler users (Vite, webpack, Rollup, Nuxt and so on) are not affected: the imports
`import veProgress from "vue-ellipse-progress"` and `import { VeProgress, install } from "vue-ellipse-progress"`
work unchanged and still need no CSS import.

**What to do:** load the module with a module script and an import map for `vue`, or stay on
`vue-ellipse-progress@2`:

```html
<!-- v2 -->
<script src="https://unpkg.com/vue@3"></script>
<script src="https://cdn.jsdelivr.net/npm/vue-ellipse-progress/dist/veprogress.umd.min.js"></script>
<script>
  Vue.createApp(App).use(veprogress).mount("#app");
</script>

<!-- v3 -->
<script type="importmap">
  { "imports": { "vue": "https://cdn.jsdelivr.net/npm/vue@3/dist/vue.esm-browser.js" } }
</script>
<script type="module">
  import { createApp } from "vue";
  import veProgress from "https://cdn.jsdelivr.net/npm/vue-ellipse-progress@3/dist/veprogress.js";
  createApp(App).use(veProgress).mount("#app");
</script>
```

Pin the version in CDN URLs (`@2` or `@3`). An unversioned URL such as
`https://cdn.jsdelivr.net/npm/vue-ellipse-progress/dist/veprogress.umd.min.js` follows `latest` and returns 404
once v3 is `latest`.

### `require("vue-ellipse-progress")` needs ES module support

The package has `"type": "module"` and an `exports` map with one `default` condition that points to the ES module.
`require()` works only where Node can require ES modules (Node 20.19, 22.12 or newer) or where the bundler or test
runner handles ESM dependencies. Test runners that do not
handle ESM in `node_modules` need to be configured for it.

### Peer dependency `vue` is `^3.2.0` (was `^3`)

The library needs Vue 3.2.0 or newer: its compiled templates use helpers that Vue added in 3.2.0. On Vue 3.0
and 3.1 the package could not be imported in v2 either, so no working setup changes. Package managers now warn
(or fail, in strict mode) when Vue is older. Upgrade Vue to 3.2 or newer
([ADR 0007](../adr/0007-minimum-vue-version-and-closed-package.md)).

### ES2016 output, no bundled polyfills

v2 bundled Babel output with core-js polyfills. v3 is plain ES2016, the same syntax level as Vue 3's own browser
builds, and ships no polyfills (the build went from 37.5 kB to about 11.7 kB gzip). The CSS also no longer
carries vendor prefixes such as `-webkit-transform` and `-webkit-keyframes` that v2 added through Autoprefixer.
Browsers that run Vue 3 are not affected.

The built file can now also be loaded on the server without a DOM (v2 threw `document is not defined`).

### Deep imports into `dist`

`exports` closes the package: only `vue-ellipse-progress` and `vue-ellipse-progress/package.json` can be imported.
Deep imports such as `vue-ellipse-progress/dist/veprogress.umd.min.js` stop working (the file is gone anyway).
CDN URLs are not affected by `exports`. See [ADR 0007](../adr/0007-minimum-vue-version-and-closed-package.md).

## Deprecations

None yet.

## Changes needed in the documentation site

The user-facing docs live in `setaman/vue-ellipse-progress-docs`. Needed changes are collected here.

- Change the CDN instructions: module script and import map instead of the script tag and the `veprogress`
  global (see the first breaking change above). Recommend pinned versions.
