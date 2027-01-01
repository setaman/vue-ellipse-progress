// Tests of the built package (`dist/veprogress.js`). Run `pnpm build` first, then `pnpm test:dist`.
// They check what users get from npm: the exports, the automatic style insertion and the package metadata.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it, expect, beforeAll } from "vite-plus/test";
import { createApp, h } from "vue";
import { mount } from "@vue/test-utils";

const root = process.cwd(); // `vp test` runs from the package root
const distFile = resolve(root, "dist/veprogress.js");
const declarationFile = resolve(root, "dist/veprogress.d.ts");
const pkg = JSON.parse(readFileSync(resolve(root, "package.json"), "utf8"));
const STYLE_SELECTOR = "style[data-vep-css]";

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
      const style = document.head.querySelector(STYLE_SELECTOR);
      expect(style).not.toBeNull();
      expect(style.textContent).toContain(".ep-svg-container");
      expect(style.textContent).toContain("@keyframes");
    });

    it("inserts styles whose scope id matches the components", async () => {
      const { VeProgress } = await loadBuilt();
      const style = document.head.querySelector(STYLE_SELECTOR);
      expect(VeProgress.__scopeId).toMatch(/^data-v-/);
      expect(style.textContent).toContain(`[${VeProgress.__scopeId}]`);
    });

    it("inserts the styles of another build next to them (versions side by side)", async () => {
      await loadBuilt();
      const other = document.createElement("style");
      other.setAttribute("data-vep-css", "another-version");
      document.head.appendChild(other);
      await loadBuiltAgain();
      // the copy of this build finds its own hash and adds nothing, the foreign element stays
      expect(document.querySelectorAll(STYLE_SELECTOR)).toHaveLength(2);
      other.remove();
    });

    it("inserts the styles exactly once, also when the module is evaluated again", async () => {
      await loadBuilt();
      await loadBuiltAgain();
      await loadBuiltAgain();
      expect(document.querySelectorAll(STYLE_SELECTOR)).toHaveLength(1);
    });

    it("does not insert more styles when more apps mount the component", async () => {
      const { default: install } = await loadBuilt();
      for (let i = 0; i < 3; i++) {
        mount({ template: '<ve-progress :progress="10" />' }, { global: { plugins: [install] } });
      }
      expect(document.querySelectorAll(STYLE_SELECTOR)).toHaveLength(1);
    });
  });

  describe("declaration file", () => {
    const declaration = () => readFileSync(declarationFile, "utf8");
    const typeNames = [
      "VeProgressAnimation",
      "VeProgressCircleAttrs",
      "VeProgressCounterTick",
      "VeProgressData",
      "VeProgressDot",
      "VeProgressGradient",
      "VeProgressLineMode",
      "VeProgressLinePosition",
      "VeProgressLoader",
      "VeProgressProps",
      "VeProgressSlots",
    ];

    it("exists next to the built file", () => {
      expect(existsSync(declarationFile)).toBe(true);
    });

    it("is the only other file in dist (no source map, no extra chunks)", () => {
      expect(readdirSync(resolve(root, "dist")).sort()).toEqual(["veprogress.d.ts", "veprogress.js"]);
    });

    it("imports from vue only the names that exist in every Vue 3 version, and from nothing else", () => {
      // without the comments: the documentation of a prop may use the word "import"
      const code = declaration()
        .replace(/\/\*[\s\S]*?\*\//g, "")
        .replace(/^\s*\/\/.*$/gm, "");
      const imports = [...code.matchAll(/\bimport\s*(?:type\s*)?\{([^}]*)\}\s*from\s*["']([^"']+)["']/g)];
      // no other form of import (default, namespace, side effect, `import("...")` types) and no `export ... from`
      expect(code.match(/\bimport\b/g) ?? []).toHaveLength(imports.length);
      expect(code).not.toMatch(/\bexport\b[^;]*\bfrom\b/);
      expect(imports.map((m) => m[2])).toEqual(["vue"]);
      const names = imports.flatMap((m) => m[1].split(",").map((name) => name.trim().replace(/^type\s+/, "")));
      const allowed = ["App", "AllowedComponentProps", "ComponentCustomProps", "VNodeProps", "CSSProperties"];
      expect(names.length).toBeGreaterThan(0);
      for (const name of names) expect(allowed).toContain(name);
    });

    it("exports exactly VeProgress, install, default and the eleven type names", () => {
      const code = declaration();
      const exported = [...code.matchAll(/^export (?:declare )?(?:const|function|class|interface|type) (\w+)/gm)].map(
        (m) => m[1],
      );
      for (const list of code.matchAll(/^export \{([^}]*)\};?$/gm)) {
        for (const item of list[1].split(",")) {
          const name = item.trim().replace(/^type\s+/, "");
          if (name) exported.push(name.includes(" as ") ? name.split(" as ")[1].trim() : name);
        }
      }
      expect(exported.sort()).toEqual(["VeProgress", "default", "install", ...typeNames].sort());
      expect(code).not.toMatch(/\bexport (?:default|\*)/);
    });

    it("augments GlobalComponents of vue with VeProgress", () => {
      expect(declaration()).toMatch(
        /declare module "vue" \{\s*interface GlobalComponents \{\s*VeProgress: typeof VeProgress;\s*\}\s*\}/,
      );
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

    it("points the types and the types condition to the built declaration", () => {
      expect(pkg.types).toBe("./dist/veprogress.d.ts");
      expect(pkg.exports["."].types).toBe("./dist/veprogress.d.ts");
      // `types` has to come first, TypeScript takes the first condition that matches
      expect(Object.keys(pkg.exports["."])[0]).toBe("types");
      expect(existsSync(rel(pkg.types))).toBe(true);
    });

    it("marks the entry as having side effects because it inserts the styles", () => {
      expect(pkg.sideEffects).toEqual(["./dist/veprogress.js"]);
    });

    it("has no runtime dependencies and only vue as a peer", () => {
      expect(pkg.dependencies).toBeUndefined();
      expect(Object.keys(pkg.peerDependencies)).toEqual(["vue"]);
    });

    it("requires Vue 3.2 or newer, the first version with the helpers the templates import", () => {
      expect(pkg.peerDependencies.vue).toBe("^3.2.0");
    });

    it("imports only vue at runtime", () => {
      const code = readFileSync(distFile, "utf8");
      // static imports (also side-effect and multi-line ones), re-exports and dynamic imports
      const specifiers = [
        ...code.matchAll(/\b(?:import|export)\b[^"'`;]*?\bfrom\s*["']([^"']+)["']/g),
        ...code.matchAll(/\bimport\s*["']([^"']+)["']/g),
        ...code.matchAll(/\bimport\s*\(\s*["'`]([^"'`]+)["'`]/g),
      ].map((m) => m[1]);
      expect([...new Set(specifiers)]).toEqual(["vue"]);
    });
  });
});
