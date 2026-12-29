// Static checks of the built file against the oldest Vue version of the peer range (ADR 0013 point 4).
//
// `fixtures/vue-3.2.0-exports.json` is the export list of the real package, generated outside the repository:
//   npm install vue@3.2.0, then in that folder, in an ES module
//   Object.keys(await import("vue")).filter((k) => k !== "default" && k !== "__esModule").sort()
// (the two left out are added by Node's import of a CommonJS module, a bundler's build of Vue has neither).
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it, expect, beforeAll } from "vite-plus/test";

const distFile = resolve(process.cwd(), "dist/veprogress.js");
const vueExports = JSON.parse(
  readFileSync(resolve(process.cwd(), "tests/dist/fixtures/vue-3.2.0-exports.json"), "utf8"),
);

// The build is unminified ESM, so statements start a line. A list may span several lines.
const namedImports = /^import\s*\{([^}]*)\}\s*from\s*["']vue["']/gm;
// every import or re-export from vue, whatever its form
const anyFromVue = /^(?:import|export)\b[^;"']*?["']vue["']/gm;

describe("built file and Vue 3.2.0", () => {
  let code;
  beforeAll(() => {
    if (!existsSync(distFile)) throw new Error("dist/veprogress.js is missing, run `pnpm build` first");
    code = readFileSync(distFile, "utf8");
  });

  it("imports from vue only names that vue 3.2.0 exports", () => {
    const statements = [...code.matchAll(namedImports)];
    expect(statements.length).toBeGreaterThan(0);
    // a default, namespace or side effect import would get past the check of the names
    expect(code.match(anyFromVue)).toHaveLength(statements.length);
    expect(code).not.toMatch(/\bimport\s*\(\s*["']vue["']/);

    // `a as b` imports the export `a`
    const names = statements
      .flatMap(([, list]) => list.split(","))
      .map((item) => item.trim().split(/\s+as\s+/)[0])
      .filter(Boolean);
    expect(names.length).toBeGreaterThan(0);
    expect(names.filter((name) => !vueExports.includes(name))).toEqual([]);
  });

  // the compiler emits `ref_key` for a named template ref in `<script setup>`; Vue before 3.2.25 does not know
  // it and renders it as an attribute
  it("contains no ref_key", () => {
    expect(code).not.toContain("ref_key");
  });

  // In `<script setup>` components (they have a `__name`) the template reads its bindings directly. A read through
  // `_ctx` would go through the instance proxy, which a global mixin of an application can shadow (ADR 0013).
  it("reads nothing but the slots through _ctx in the script setup components", () => {
    const components = [...code.matchAll(/__name: "(\w+)",[\s\S]*?(?=^\/\/ src\/|^\/\*\* |^export )/gm)];
    expect(components.map(([, name]) => name)).toEqual(
      expect.arrayContaining(["VueEllipseProgress", "CircleContainer"]),
    );
    for (const [component] of components) {
      expect(component.match(/\b_ctx\b(?!\.\$slots\b)(\.[\w$]+|\[)/g)).toBeNull();
    }
  });
});
