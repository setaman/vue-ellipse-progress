# vue-ellipse-progress

[![NPM Version](https://img.shields.io/npm/v/vue-ellipse-progress?style=for-the-badge&color=success)](https://www.npmjs.com/package/vue-ellipse-progress)
![GitHub](https://img.shields.io/github/license/setaman/vue-ellipse-progress?style=for-the-badge)
![GitHub Workflow Status (with event)](https://img.shields.io/github/actions/workflow/status/setaman/vue-ellipse-progress/build-test.yml?style=for-the-badge)

A dependency-free, simple, flexible and smooth Vue.js plugin to create beautiful circle progress bars,
implemented with SVG.
Follow these three steps to get started:

```js
// install
npm i vue-ellipse-progress
// initialize
import veProgress from "vue-ellipse-progress";
createApp(App).use(veProgress);
// use
<ve-progress :progress="50"/>
```

> [!TIP]
> Dive into the [documentation ](https://setaman.github.io/vue-ellipse-progress-docs/) to
> get more information about the installation, usage, and configuration of the plugin.
> Explore a wide range of interactive examples showcasing various styles, animations, and use cases.

- [Installation](https://setaman.github.io/vue-ellipse-progress-docs/guide/installation.html)
- [Usage](https://setaman.github.io/vue-ellipse-progress-docs/guide/usage.html)
- [Configuration](https://setaman.github.io/vue-ellipse-progress-docs/guide/options/)
- [Compatibility](https://setaman.github.io/vue-ellipse-progress-docs/guide/compatibility.html)
- [Development](https://setaman.github.io/vue-ellipse-progress-docs/guide/development.html)
- [Contributing](https://setaman.github.io/vue-ellipse-progress-docs/guide/contribution.html)

<div align="center" style="text-align: center;">
  <img src="https://github.com/setaman/Bilder/blob/master/vue-ellipse-demo.gif" alt="Component demo">  
</div>

## Quick start

Install via npm:

```
npm i vue-ellipse-progress
```

Import and initialize the component in your `main.js`. After initialization, the component is available as `<ve-progress/>`.

```js
import { createApp } from "vue";
import veProgress from "vue-ellipse-progress";
createApp(App).use(veProgress);
```

You also have the option to import the component directly:

```js
import { VeProgress } from "vue-ellipse-progress";
```

The package is an ES module. The styles are part of the JavaScript, so there is no CSS file to import.

### TypeScript

The package includes its type declarations. Props and slots are checked and completed in the editor, and
`<ve-progress>` is typed in templates without any setup. For string props such as `animation="rs 700 300"` the
types check and complete the keyword (`rs`) and leave the rest of the string open. The types of the props are
exported, for example:

```ts
import type { VeProgressProps, VeProgressAnimation } from "vue-ellipse-progress";
```

If you register the component under another name with `app.use(veProgress, "my-progress")`, see the
[migration guide](https://github.com/setaman/vue-ellipse-progress/blob/dev/docs/migration/v2-to-v3.md#new-type-declarations)
for the one line that types it.

### CDN

To use the component without a build tool, load it as an ES module from [JSDelivr](https://www.jsdelivr.com/package/npm/vue-ellipse-progress)
and map `vue` to a browser build with an import map:

```html
<script type="importmap">
  { "imports": { "vue": "https://cdn.jsdelivr.net/npm/vue@3/dist/vue.esm-browser.js" } }
</script>
<script type="module">
  import { createApp } from "vue";
  import veProgress from "https://cdn.jsdelivr.net/npm/vue-ellipse-progress@3/dist/veprogress.js";
  createApp({}).use(veProgress).mount("#app");
</script>
```

The `veprogress.umd.min.js` file and the `veprogress` global of v2 are gone, see the
[migration guide](https://github.com/setaman/vue-ellipse-progress/blob/dev/docs/migration/v2-to-v3.md). Pin the version: unversioned URLs follow `latest`.

## Development

The development always happens in `dev` branch. You'll find all the latest updates there.
`dev` will only be merged into the master when all unit tests have been passed, builds are successful,
documentation is updated, and functionality is verified on the [documentation ](https://setaman.github.io/vue-ellipse-progress-docs/).
Before all that, changes remain in beta.

#### Run for local development

The project uses [Vite+](https://viteplus.dev) and [pnpm](https://pnpm.io) with Node 22.22.1+, 24.11+ or 26+. Execute the following commands to start development locally:

```
pnpm install
pnpm dev
```

Other commands: `pnpm test` (unit tests), `pnpm build` then `pnpm test:dist` and `pnpm test:types` (build and test the built package and its type declarations), `pnpm check` (format and lint), `pnpm typecheck` (TypeScript 7 with the Vue content mapper).
