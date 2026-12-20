import { fileURLToPath, URL } from "node:url";
import { defineConfig } from "vite-plus";
import vue from "@vitejs/plugin-vue";
import vueRolldown from "unplugin-vue/rolldown";
import { inlineStyles } from "./build/inline-styles";

const alias = { "@": fileURLToPath(new URL("./src", import.meta.url)) };

export default defineConfig({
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
