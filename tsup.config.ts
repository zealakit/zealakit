import { defineConfig } from "tsup";

const shared = {
  format: ["esm"] as const,
  target: "node22",
  platform: "node" as const,
  sourcemap: true,
  // Bundle private internal workspace packages into dist/, keeping @zealakit/zlk-sdk
  // and @zealakit/zlk-pack-* satellite packages external to prevent split-brain.
  external: ["@zealakit/zlk-sdk", /^@zealakit\/zlk-sdk\//, /^@zealakit\/zlk-pack-/],
  noExternal: [
    "@zealakit/cli",
    "@zealakit/core",
    "@zealakit/discipline-product",
    "@zealakit/ecosystem-go",
    "@zealakit/ecosystem-godot",
    "@zealakit/ecosystem-node",
    "@zealakit/ecosystem-python",
    "@zealakit/ecosystem-rust",
  ],
};

export default defineConfig([
  {
    ...shared,
    format: [...shared.format],
    entry: { index: "packages/cli/src/index.ts" },
    clean: true,
    banner: { js: "#!/usr/bin/env node" },
  },
  {
    // `zealakit/api`: no shebang. Types come from `tsc -p internal/api/tsconfig.build.json`
    // (tsup's dts bundler needs the TypeScript 6 compiler API, which this repo does not use).
    ...shared,
    format: [...shared.format],
    entry: { api: "internal/api/src/index.ts" },
  },
]);
