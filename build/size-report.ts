// Bundle size report for CI (ADR 0003, point 6). Prints a Markdown table; CI appends it to the job summary.
//
//   node build/size-report.ts [--file dist/veprogress.js] [--base <file of the base branch build>]
//
// Rows: v2.2.0 (the compatibility baseline, measured once from the npm package), the build of the pull
// request's base branch (only when `--base` is given) and this build. It reports and never fails.
import { existsSync, readFileSync } from "node:fs";
import { brotliCompressSync, constants, gzipSync } from "node:zlib";
import { parseArgs } from "node:util";

type Size = { raw: number; gzip: number; brotli: number };

// dist/veprogress.umd.min.js of vue-ellipse-progress@2.2.0 from npm: the whole file, polyfills and CSS included.
// gzip level 9 as `gzipSync` computes it, brotli default quality.
const V2_2_0: Size = { raw: 128_922, gzip: 37_321, brotli: 33_265 };

const measure = (file: string): Size => {
  const content = readFileSync(file);
  return {
    raw: content.length,
    gzip: gzipSync(content, { level: 9 }).length,
    brotli: brotliCompressSync(content, {
      params: { [constants.BROTLI_PARAM_QUALITY]: constants.BROTLI_DEFAULT_QUALITY },
    }).length,
  };
};

const kb = (bytes: number) => `${(bytes / 1000).toFixed(2)} kB`;
const delta = (now: number, before: number) => {
  const percent = ((now - before) / before) * 100;
  return `${percent > 0 ? "+" : ""}${percent.toFixed(1)} %`;
};
const cells = (size: Size, ref?: Size) =>
  (["raw", "gzip", "brotli"] as const)
    .map((key) => `${kb(size[key])}${ref ? ` (${delta(size[key], ref[key])})` : ""}`)
    .join(" | ");

const { values } = parseArgs({
  options: { file: { type: "string", default: "dist/veprogress.js" }, base: { type: "string" } },
});

if (!existsSync(values.file)) {
  console.error(`${values.file} is missing, run \`pnpm build\` first`);
  process.exit(1);
}

const current = measure(values.file);
const base = values.base && existsSync(values.base) ? measure(values.base) : undefined;

const lines = [
  "### Bundle size",
  "",
  "Percentages compare with v2.2.0. The difference to the base branch, where one is shown, is given in bytes.",
  "",
  "| Build | Raw | Gzip | Brotli |",
  "| --- | --- | --- | --- |",
  `| v2.2.0 \`veprogress.umd.min.js\` | ${cells(V2_2_0)} |`,
];
if (base) lines.push(`| base branch \`${values.base}\` | ${cells(base, V2_2_0)} |`);
lines.push(`| this build \`${values.file}\` | ${cells(current, V2_2_0)} |`);
if (base) {
  lines.push(
    "",
    `Change against the base branch: ${(["raw", "gzip", "brotli"] as const)
      .map((key) => `${key} ${current[key] - base[key] >= 0 ? "+" : ""}${current[key] - base[key]} bytes`)
      .join(", ")}.`,
  );
}
console.log(lines.join("\n"));
