import { fileURLToPath, URL } from "node:url";
import { defineConfig } from "vite-plus";
import vue from "@vitejs/plugin-vue";
import vueRolldown from "unplugin-vue/rolldown";
import { inlineStyles } from "./build/inline-styles";

const alias = { "@": fileURLToPath(new URL("./src", import.meta.url)) };

export default defineConfig({
  // Formatter (Oxfmt). Matches the style of v2: Prettier 2 with the 120 columns of .editorconfig.
  fmt: {
    printWidth: 120,
    trailingComma: "es5",
    sortPackageJson: false,
    ignorePatterns: [
      "dist/**",
      "pnpm-lock.yaml",
      "**/*.md", // hand-written prose; Oxfmt pads every table row to the widest cell, which makes edits noisy
      "changelog-template.hbs",
      ".agents/**", // agent skills mirror their upstream
      ".claude/**",
      "src/App.vue", // playground, never formatted or linted in v2
    ],
  },
  // Linter (Oxlint). Carries over eslint:recommended and the script rules of vue3-essential from the v2 ESLint
  // config as far as Oxlint has them (the vue plugin's script rules are part of its correctness category).
  // Not carried over: `no-unused-vars` in .vue files, and the vue/* rules listed in docs/ROADMAP.md. Vue templates are not linted,
  // see docs/adr/0005-oxlint-and-oxfmt.md.
  lint: {
    plugins: ["oxc", "vue", "vitest", "import"],
    categories: { correctness: "error" },
    // tests/unit is the ported v2 suite with Chai-style assertions (`expect(x).to.be.true`); it was not linted in v2
    ignorePatterns: ["dist/**", "src/App.vue", "tests/unit/**"],
    env: { browser: true, es2021: true, node: true },
    // compiler macros of <script setup> (phase 3 and later)
    globals: {
      defineProps: "readonly",
      defineEmits: "readonly",
      defineExpose: "readonly",
      defineOptions: "readonly",
      defineSlots: "readonly",
      defineModel: "readonly",
      withDefaults: "readonly",
    },
    rules: {
      "no-console": "warn",
      "no-debugger": "error",
      "constructor-super": "error",
      "for-direction": "error",
      "getter-return": "error",
      "no-async-promise-executor": "error",
      "no-class-assign": "error",
      "no-compare-neg-zero": "error",
      "no-cond-assign": "error",
      "no-const-assign": "error",
      "no-constant-condition": "error",
      "no-control-regex": "error",
      "no-delete-var": "error",
      "no-dupe-class-members": "error",
      "no-dupe-else-if": "error",
      "no-dupe-keys": "error",
      "no-duplicate-case": "error",
      "no-empty": "error",
      "no-empty-character-class": "error",
      "no-empty-pattern": "error",
      "no-ex-assign": "error",
      "no-extra-boolean-cast": "error",
      "no-fallthrough": "error",
      "no-func-assign": "error",
      "no-global-assign": "error",
      "no-import-assign": "error",
      "no-inner-declarations": "error",
      "no-invalid-regexp": "error",
      "no-irregular-whitespace": "error",
      "no-misleading-character-class": "error",
      "no-new-native-nonconstructor": "error",
      "no-obj-calls": "error",
      "no-prototype-builtins": "error",
      "no-redeclare": "error",
      "no-regex-spaces": "error",
      "no-self-assign": "error",
      "no-setter-return": "error",
      "no-shadow-restricted-names": "error",
      "no-sparse-arrays": "error",
      "no-this-before-super": "error",
      "no-undef": "error",
      "no-unreachable": "error",
      "no-unsafe-finally": "error",
      "no-unsafe-negation": "error",
      "no-unused-labels": "error",
      "no-unused-vars": "error",
      "no-useless-catch": "error",
      "no-useless-escape": "error",
      "no-with": "error",
      "require-yield": "error",
      "use-isnan": "error",
      "valid-typeof": "error",
    },
  },
  // Before each commit (.vite-hooks/pre-commit runs `vp staged`)
  staged: {
    "*": "vp check --fix",
  },
  plugins: [vue()],
  resolve: { alias },
  test: {
    // Two projects: `unit` tests the sources, `dist` tests the built package (run `pnpm build` first).
    projects: [
      {
        extends: true,
        test: {
          name: "unit",
          environment: "happy-dom",
          include: ["tests/unit/**/*.spec.js"],
        },
      },
      {
        extends: true,
        test: {
          name: "dist",
          environment: "happy-dom",
          include: ["tests/dist/**/*.spec.js"],
        },
      },
    ],
  },
  pack: {
    entry: { veprogress: "src/plugin.js" },
    format: "esm",
    platform: "neutral",
    target: "es2016",
    alias,
    clean: true,
    css: { minify: true },
    plugins: [vueRolldown({ isProduction: true }), inlineStyles()],
  },
});
