// @vitest-environment node
// The built entry runs without a DOM (server rendering) and renders on the server.
import { resolve } from "node:path";
import { describe, it, expect } from "vite-plus/test";
import { createSSRApp } from "vue";
import { renderToString } from "vue/server-renderer";

const distFile = resolve(process.cwd(), "dist/veprogress.js"); // `vp test` runs from the package root

describe("built package without a DOM", () => {
  it("loads without touching document", async () => {
    expect(typeof document).toBe("undefined");
    const mod = await import(/* @vite-ignore */ distFile);
    expect(typeof mod.default).toBe("function");
  });

  it("renders the component to a string", async () => {
    const { default: install } = await import(/* @vite-ignore */ distFile);
    const app = createSSRApp({ template: '<ve-progress :progress="50" />' });
    app.use(install);
    expect(await renderToString(app)).toContain("ep-container");
  });
});
