// @vitest-environment node
// The built entry runs without a DOM (server rendering) and renders on the server.
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it, expect, beforeAll } from "vite-plus/test";
import { createSSRApp } from "vue";
import { renderToString } from "vue/server-renderer";

const distFile = resolve(process.cwd(), "dist/veprogress.js"); // `vp test` runs from the package root

describe("built package without a DOM", () => {
  beforeAll(() => {
    if (!existsSync(distFile)) throw new Error("dist/veprogress.js is missing, run `pnpm build` first");
  });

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

  // Node resolves the package name through `exports` (self-reference), like a user's project would.
  const inNode = (code) =>
    execFileSync(process.execPath, ["--input-type=module", "-e", code], {
      cwd: process.cwd(),
      encoding: "utf8",
      stdio: "pipe",
    });

  it("resolves through the exports map when imported by package name", () => {
    const out = inNode('const m = await import("vue-ellipse-progress"); console.log(Object.keys(m).sort().join())');
    expect(out.trim()).toBe("VeProgress,default,install");
  });

  it("does not allow deep imports into the package", () => {
    expect(() => inNode('await import("vue-ellipse-progress/dist/veprogress.js")')).toThrow(
      /ERR_PACKAGE_PATH_NOT_EXPORTED/,
    );
  });
});
