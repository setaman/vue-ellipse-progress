import type { Plugin } from "vite-plus";

/**
 * Folds the CSS that Rolldown emits as a separate asset back into the entry chunk.
 *
 * v2 users never import a CSS file: the styles arrive with the JavaScript. The entry chunk inserts one
 * `<style>` element into `document.head` on the client, once, and does nothing without a `document`
 * (server rendering). See docs/adr/0003-package-outputs-and-styles.md.
 */
export const STYLE_ELEMENT_ID = "vue-ellipse-progress-css";

export function inlineStyles(): Plugin {
  return {
    name: "vep:inline-styles",
    generateBundle: {
      // `post`: run after Rolldown has emitted the CSS asset
      order: "post",
      handler(_options, bundle) {
        const cssFiles = Object.keys(bundle).filter((name) => name.endsWith(".css"));
        const css = cssFiles.map((name) => String((bundle[name] as { source: string | Uint8Array }).source)).join("");
        if (!css) {
          this.error("inline-styles: the build emitted no CSS, the component styles would be missing");
        }
        const inject =
          `(function (css) {\n` +
          `  if (typeof document === "undefined") return;\n` +
          `  if (document.getElementById(${JSON.stringify(STYLE_ELEMENT_ID)})) return;\n` +
          `  var style = document.createElement("style");\n` +
          `  style.id = ${JSON.stringify(STYLE_ELEMENT_ID)};\n` +
          `  style.textContent = css;\n` +
          `  document.head.appendChild(style);\n` +
          `})(${JSON.stringify(css)});\n`;
        let patched = 0;
        for (const chunk of Object.values(bundle)) {
          if (chunk.type === "chunk" && chunk.isEntry) {
            chunk.code = inject + chunk.code;
            patched++;
          }
        }
        if (patched !== 1) this.error(`inline-styles: expected one entry chunk, found ${patched}`);
        for (const name of cssFiles) delete bundle[name];
      },
    },
  };
}
