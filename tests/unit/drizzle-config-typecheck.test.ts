import "../register.js";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, describe, it } from "node:test";

import { scaffoldProject } from "@zealakit/core/internal";

const workRoot = fs.mkdtempSync(path.join(os.tmpdir(), "zealakit-drizzle-tsc-"));
after(() => fs.rmSync(workRoot, { recursive: true, force: true }));

const DRIZZLE_KIT_DTS = `export type DrizzleConfig = {
  schema: string;
  out?: string;
  dialect: "sqlite" | "mysql" | "postgresql" | "turso" | "singlestore" | "gel";
  dbCredentials: { url: string };
};
export function defineConfig(config: DrizzleConfig): DrizzleConfig;
`;

const REPO_ROOT = path.resolve(import.meta.dirname, "../..");
const TSC_BIN = path.join(REPO_ROOT, "node_modules/.bin/tsc");
const NODE_TYPES_ROOT = path.join(REPO_ROOT, "node_modules/@types");

const DRIZZLE_TEMPLATES = ["hono", "nest", "next", "nuxt", "astro-react-hybrid"] as const;

describe("drizzle.config.ts typecheck", () => {
  for (const templateId of DRIZZLE_TEMPLATES) {
    it(`${templateId} drizzle.config.ts typechecks cleanly without ts(2322)`, async () => {
      const target = await scaffoldProject(
        {
          projectName: `drizzle-${templateId}`,
          templateId,
          recipeIds: ["drizzle-orm"],
        },
        path.join(workRoot, templateId),
      );

      const kitDir = path.join(target, "node_modules", "drizzle-kit");
      fs.mkdirSync(kitDir, { recursive: true });
      fs.writeFileSync(
        path.join(kitDir, "package.json"),
        JSON.stringify({ name: "drizzle-kit", version: "0.0.0", types: "./index.d.ts" }),
        "utf-8",
      );
      fs.writeFileSync(path.join(kitDir, "index.d.ts"), DRIZZLE_KIT_DTS, "utf-8");

      const tsconfigPath = path.join(target, "tsconfig.drizzle-check.json");
      fs.writeFileSync(
        tsconfigPath,
        JSON.stringify(
          {
            compilerOptions: {
              target: "ES2022",
              module: "NodeNext",
              moduleResolution: "NodeNext",
              strict: true,
              noEmit: true,
              skipLibCheck: true,
              typeRoots: [NODE_TYPES_ROOT],
              types: ["node"],
            },
            files: ["drizzle.config.ts"],
          },
          null,
          2,
        ),
        "utf-8",
      );

      const result = spawnSync(TSC_BIN, ["--noEmit", "-p", tsconfigPath], {
        cwd: target,
        encoding: "utf-8",
      });

      assert.equal(
        result.status,
        0,
        `Expected zero TypeScript errors in ${templateId}/drizzle.config.ts:\n${result.stdout}\n${result.stderr}`,
      );
    });
  }
});
