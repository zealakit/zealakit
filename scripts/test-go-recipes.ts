import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { scaffoldProject, validateScaffoldConfig } from "@zealakit/core/internal";
import { registerGoEcosystem } from "@zealakit/ecosystem-go";
import { registerNodeEcosystem } from "@zealakit/ecosystem-node";

/**
 * Validate generated Go projects with the real toolchain.
 *
 * Network is required for `go mod tidy` the first time. Set `GOSUMDB=off` only
 * when the environment cannot reach the checksum database.
 */

const templates = ["stdlib-api", "gin-api", "stdlib-worker"] as const;
type GoTemplate = (typeof templates)[number];
const recipeSets: ReadonlyArray<{
  label: string;
  recipes: string[];
  only?: readonly GoTemplate[];
}> = [
  { label: "postgres", recipes: ["postgres"] },
  { label: "mysql", recipes: ["mysql"] },
  { label: "mongodb", recipes: ["mongodb"] },
  { label: "redis", recipes: ["redis"] },
  { label: "sqlc", recipes: ["postgres", "sqlc"] },
  { label: "goose", recipes: ["postgres", "goose"] },
  { label: "go-auth", recipes: ["go-auth"], only: ["stdlib-api", "gin-api"] },
  { label: "eventbus-go", recipes: ["eventbus-go"], only: ["gin-api", "stdlib-worker"] },
  {
    label: "eventbus-redis-go",
    recipes: ["eventbus-redis-go"],
    only: ["gin-api", "stdlib-worker"],
  },
  { label: "grpc-go", recipes: ["grpc-go"], only: ["gin-api"] },
  { label: "realtime-go", recipes: ["realtime-go"], only: ["gin-api"] },
  { label: "docker-go", recipes: ["docker-go"] },
  { label: "docs-go", recipes: ["docs-go"] },
  { label: "github-actions-go", recipes: ["github-actions-go"] },
];
const workRoot = fs.mkdtempSync(path.join(os.tmpdir(), "zealakit-go-recipes-"));

function goAvailable(): boolean {
  const result = spawnSync("go", ["version"], { encoding: "utf-8" });
  return result.status === 0;
}

function runGo(args: string[], cwd: string, env: NodeJS.ProcessEnv): void {
  execFileSync("go", args, { cwd, env, stdio: "inherit" });
}

function makeWritable(target: string): void {
  if (!fs.existsSync(target)) return;
  if (!fs.lstatSync(target).isDirectory()) return;
  fs.chmodSync(target, 0o700);
  for (const entry of fs.readdirSync(target, { withFileTypes: true })) {
    const child = path.join(target, entry.name);
    if (entry.isDirectory()) {
      makeWritable(child);
    } else if (!entry.isSymbolicLink()) {
      fs.chmodSync(child, 0o600);
    }
  }
}

const requireToolchain = process.argv.includes("--require-toolchain");

try {
  if (!goAvailable()) {
    if (requireToolchain) {
      console.error("✖ Go toolchain not found (--require-toolchain specified).");
      process.exit(1);
    }
    console.log("⚠ Go toolchain not found; skipping generated Go validation.");
    process.exit(0);
  }

  registerNodeEcosystem();
  registerGoEcosystem();

  const env: NodeJS.ProcessEnv = {
    ...process.env,
    GOCACHE: path.join(workRoot, "go-cache"),
    GOMODCACHE: path.join(workRoot, "go-mod-cache"),
    GOTOOLCHAIN: "local",
  };

  for (const templateId of templates) {
    for (const { label, recipes, only } of recipeSets) {
      if (only && !only.includes(templateId)) continue;
      const config = {
        projectName: `go-${templateId}-${label}`,
        templateId,
        recipeIds: recipes,
      };
      const validation = validateScaffoldConfig(config);
      if (!validation.valid) {
        throw new Error(`${templateId} + ${label}: ${validation.errors.join("\n")}`);
      }

      console.log(`\n→ ${templateId} + ${label}`);
      const dir = await scaffoldProject(config, path.join(workRoot, "apps"));
      runGo(["mod", "tidy"], dir, env);
      runGo(["test", "./..."], dir, env);
      runGo(["vet", "./..."], dir, env);
      console.log(`✔ ${templateId} + ${label}`);
    }
  }

  console.log("\n✔ All generated Go projects passed tidy/test/vet.");
} finally {
  try {
    makeWritable(workRoot);
    fs.rmSync(workRoot, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  } catch (error) {
    console.warn(
      `⚠ Could not remove temporary Go validation directory: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}
