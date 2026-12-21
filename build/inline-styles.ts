import { createHash } from "node:crypto";
import type { Plugin } from "vite-plus";

/**
 * Folds the CSS that Rolldown emits as a separate asset back into the entry chunk.
 *
 * v2 users never import a CSS file: the styles arrive with the JavaScript. The entry chunk inserts one
 * `<style>` element into `document.head` on the client, once, and does nothing without a `document`
 * (server rendering). See docs/adr/0003-package-outputs-and-styles.md.
 *
 * The element carries `data-vep-css="<hash of the CSS>"`. The guard looks for that exact hash, so the same
 * build inserts its styles once, while two different versions on one page each insert their own (their
 * scoped `data-v-*` ids differ). The attribute is an implementation detail, not public API.
 */
export const STYLE_ATTRIBUTE = "data-vep-css";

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
        const hash = createHash("sha256").update(css).digest("hex").slice(0, 12);
        const inject =
          `(function (css, hash) {\n` +
          `  if (typeof document === "undefined") return;\n` +
          `  if (document.querySelector('style[${STYLE_ATTRIBUTE}="' + hash + '"]')) return;\n` +
          `  var style = document.createElement("style");\n` +
          `  style.setAttribute("${STYLE_ATTRIBUTE}", hash);\n` +
          `  style.textContent = css;\n` +
          `  document.head.appendChild(style);\n` +
          `})(${JSON.stringify(css)}, ${JSON.stringify(hash)});\n`;
        let patched = 0;
        for (const chunk of Object.values(bundle)) {
          // With declarations on, the bundle has a second entry chunk for the `.d.ts` file
          if (chunk.type === "chunk" && chunk.isEntry && !/\.d\.[cm]?ts$/.test(chunk.fileName)) {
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
