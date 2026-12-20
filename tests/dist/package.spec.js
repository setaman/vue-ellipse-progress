// Tests of the built package (`dist/veprogress.js`). Run `pnpm build` first, then `pnpm test:dist`.
// They check what users get from npm: the exports, the automatic style insertion and the package metadata.
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it, expect, beforeAll } from "vite-plus/test";
import { createApp, h } from "vue";
import { mount } from "@vue/test-utils";

const root = process.cwd(); // `vp test` runs from the package root
const distFile = resolve(root, "dist/veprogress.js");
const pkg = JSON.parse(readFileSync(resolve(root, "package.json"), "utf8"));
const STYLE_ID = "vue-ellipse-progress-css";

const loadBuilt = () => import(/* @vite-ignore */ distFile);
// A query string makes the runtime evaluate the module again, like a second copy of the library on the page.
let copy = 0;
const loadBuiltAgain = () => import(/* @vite-ignore */ `${distFile}?copy=${++copy}`);

describe("built package", () => {
  beforeAll(() => {
    if (!existsSync(distFile)) throw new Error("dist/veprogress.js is missing, run `pnpm build` first");
  });

  describe("exports", () => {
    it("has a default export that installs the component as ve-progress", async () => {
      const { default: install } = await loadBuilt();
      expect(typeof install).toBe("function");
      const app = createApp({ render: () => h("div") });
      app.use(install);
      expect(app.component("ve-progress")).toBeDefined();
    });

    it("has the named exports VeProgress and install, and nothing else", async () => {
      const mod = await loadBuilt();
      expect(Object.keys(mod).sort()).toEqual(["VeProgress", "default", "install"]);
      expect(mod.install).toBe(mod.default);
      expect(mod.VeProgress.name).toBe("VueEllipseProgress");
    });

    it("registers the component under a custom name", async () => {
      const { install } = await loadBuilt();
      const app = createApp({ render: () => h("div") });
      app.use(install, "my-progress");
      expect(app.component("my-progress")).toBeDefined();
      expect(app.component("ve-progress")).toBeUndefined();
    });

    it("renders an SVG with the ep-* classes through the plugin", async () => {
      const { default: install } = await loadBuilt();
      const wrapper = mount({ template: '<ve-progress :progress="50" />' }, { global: { plugins: [install] } });
      expect(wrapper.find(".ep-container svg").exists()).toBe(true);
    });

    it("renders through the named VeProgress export", async () => {
      const { VeProgress } = await loadBuilt();
      const wrapper = mount(VeProgress, { props: { progress: 50 } });
      expect(wrapper.find(".ep-container svg").exists()).toBe(true);
    });
  });

  describe("styles", () => {
    it("inserts the styles into document.head without a CSS import", async () => {
      await loadBuilt();
      const style = document.head.querySelector(`style#${STYLE_ID}`);
      expect(style).not.toBeNull();
      expect(style.textContent).toContain(".ep-svg-container");
      expect(style.textContent).toContain("@keyframes");
    });

    it("inserts the styles exactly once, also when the module is evaluated again", async () => {
      await loadBuilt();
      await loadBuiltAgain();
      await loadBuiltAgain();
      expect(document.querySelectorAll(`style#${STYLE_ID}`)).toHaveLength(1);
    });

    it("does not insert more styles when more apps mount the component", async () => {
      const { default: install } = await loadBuilt();
      for (let i = 0; i < 3; i++) {
        mount({ template: '<ve-progress :progress="10" />' }, { global: { plugins: [install] } });
      }
      expect(document.querySelectorAll(`style#${STYLE_ID}`)).toHaveLength(1);
    });
  });

  describe("package metadata", () => {
    const rel = (path) => resolve(root, path);

    it("is ESM only: no UMD or CommonJS output", () => {
      expect(pkg.type).toBe("module");
      expect(existsSync(rel("dist/veprogress.umd.min.js"))).toBe(false);
      expect(JSON.stringify(pkg.exports)).not.toMatch(/require|umd|\.cjs/);
    });

    it("points every entry field to the built file", () => {
      for (const target of [pkg.main, pkg.module, pkg.unpkg, pkg.jsdelivr, pkg.exports["."].default]) {
        expect(target).toBe("./dist/veprogress.js");
        expect(existsSync(rel(target))).toBe(true);
      }
    });

    it("marks the entry as having side effects because it inserts the styles", () => {
      expect(pkg.sideEffects).toEqual(["./dist/veprogress.js"]);
    });

    it("has no runtime dependencies and only vue as a peer", () => {
      expect(pkg.dependencies).toBeUndefined();
      expect(Object.keys(pkg.peerDependencies)).toEqual(["vue"]);
    });

    it("imports only vue at runtime", () => {
      const code = readFileSync(distFile, "utf8");
      const imports = [...code.matchAll(/^import .* from "([^"]+)"/gm)].map((m) => m[1]);
      expect([...new Set(imports)]).toEqual(["vue"]);
    });
  });
});
