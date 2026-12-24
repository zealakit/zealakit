import "../register.js";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, describe, it } from "node:test";

import {
  getRecipe,
  planAddRecipes,
  scaffoldProject,
  validateScaffoldConfig,
} from "@zealakit/core/internal";

import { composeFor } from "../../packages/pack-coding/ecosystems/go/src/registry/recipes/docker-go.js";
import { hasOrmRecipe } from "../../packages/pack-coding/ecosystems/node/src/registry/recipes/docker.js";

const workRoot = fs.mkdtempSync(path.join(os.tmpdir(), "zealakit-docker-test-"));
after(() => fs.rmSync(workRoot, { recursive: true, force: true }));

let counter = 0;
async function generate(templateId: string, recipeIds: string[]): Promise<string> {
  return scaffoldProject({ projectName: `docker-${++counter}`, templateId, recipeIds }, workRoot);
}

const read = (dir: string, file: string): string => fs.readFileSync(path.join(dir, file), "utf-8");

describe("docker (node)", () => {
  it("detects ORM recipes", () => {
    assert.equal(hasOrmRecipe(["biome", "prisma"]), true);
    assert.equal(hasOrmRecipe(["biome"]), false);
  });

  it("generates Dockerfile and .dockerignore without compose.yaml when no ORM is selected", async () => {
    const dir = await generate("hono", ["docker"]);
    assert.ok(fs.existsSync(path.join(dir, "Dockerfile")));
    assert.ok(fs.existsSync(path.join(dir, ".dockerignore")));
    assert.equal(fs.existsSync(path.join(dir, "compose.yaml")), false);
    assert.match(read(dir, "Dockerfile"), /pnpm install --frozen-lockfile/);
    assert.match(read(dir, "Dockerfile"), /USER node/);
    assert.match(read(dir, ".dockerignore"), /\.agents/);
    assert.match(read(dir, ".dockerignore"), /^\.dockerignore$/m);
    assert.match(read(dir, ".dockerignore"), /^compose\.yml$/m);
    assert.match(read(dir, ".dockerignore"), /^docker-compose\.yml$/m);
    assert.match(read(dir, ".dockerignore"), /^\*\.log$/m);
    assert.match(read(dir, ".dockerignore"), /^\.DS_Store$/m);
  });

  it("adds a healthy Postgres db service and DATABASE_URL when an ORM is selected", async () => {
    const dir = await generate("hono", ["docker", "drizzle-orm"]);
    const compose = read(dir, "compose.yaml");
    assert.match(compose, /image: postgres:/);
    assert.match(compose, /DATABASE_URL: postgres:\/\/postgres:postgres@db:5432\/app/);
    assert.match(compose, /condition: service_healthy/);
  });

  it("switches Next to standalone output and supports astro-react-hybrid", async () => {
    const nextDir = await generate("next", ["docker"]);
    assert.match(read(nextDir, "next.config.ts"), /output: "standalone"/);
    assert.match(read(nextDir, "Dockerfile"), /\.next\/standalone/);

    const astroDir = await generate("astro-react-hybrid", ["docker"]);
    assert.match(read(astroDir, "Dockerfile"), /dist\/server\/entry\.mjs/);
  });
});

describe("docker-go", () => {
  it("caches go.mod before src, omits compose.yaml without DB/Redis, and sets the right entrypoint", async () => {
    const api = await generate("stdlib-api", ["docker-go"]);
    assert.match(read(api, "Dockerfile"), /COPY go\.mod go\.su\[m\]/);
    assert.match(read(api, "Dockerfile"), /\.\/cmd\/api/);
    assert.equal(fs.existsSync(path.join(api, "compose.yaml")), false);

    const worker = await generate("stdlib-worker", ["docker-go"]);
    assert.match(read(worker, "Dockerfile"), /\.\/cmd\/worker/);
    assert.equal(fs.existsSync(path.join(worker, "compose.yaml")), false);
  });

  it("wires each database recipe", () => {
    assert.match(composeFor("stdlib-api", ["postgres"]), /image: postgres:/);
    assert.match(composeFor("gin-api", ["mysql"]), /image: mysql:8/);
    assert.match(composeFor("stdlib-api", ["mongodb"]), /MONGODB_URI: "mongodb:\/\/db:27017"/);
    assert.match(composeFor("stdlib-api", ["redis"]), /image: redis:7-alpine/);
    assert.match(composeFor("stdlib-api", ["redis"]), /REDIS_URL: "redis:\/\/redis:6379\/0"/);
    assert.match(composeFor("gin-api", []), /APP_PORT: "8080"/);
    assert.doesNotMatch(composeFor("gin-api", []), /db:/);
  });

  it("scaffolds compose.yaml only when a database or redis recipe is selected", async () => {
    const dir = await generate("stdlib-api", ["postgres", "docker-go"]);
    assert.match(read(dir, "compose.yaml"), /depends_on:/);
    assert.match(read(dir, "compose.yaml"), /db-data:\/var\/lib\/postgresql\/data/);
    assert.match(read(dir, "compose.yaml"), /^volumes:\n  db-data:/m);
  });
});

describe("docker-python", () => {
  it("supports fastapi-api and AI/analytics templates without compose.yaml unless postgres-python is selected", async () => {
    const ragDir = await generate("py-ai-rag", ["docker-python"]);
    assert.ok(fs.existsSync(path.join(ragDir, "Dockerfile")));
    assert.ok(fs.existsSync(path.join(ragDir, ".dockerignore")));
    assert.equal(fs.existsSync(path.join(ragDir, "compose.yaml")), false);
    assert.match(read(ragDir, "Dockerfile"), /USER nonroot/);
    assert.match(read(ragDir, ".dockerignore"), /models/);

    const mlDir = await generate("py-ml-inference", ["docker-python"]);
    assert.match(read(mlDir, "Dockerfile"), /uv sync/);

    const apiDbDir = await generate("fastapi-api", ["docker-python", "postgres-python"]);
    assert.match(read(apiDbDir, "compose.yaml"), /image: postgres:/);
    assert.match(read(apiDbDir, "compose.yaml"), /db-data:\/var\/lib\/postgresql\/data/);
    assert.match(read(apiDbDir, "compose.yaml"), /^volumes:\n  db-data:/m);
  });
});

describe("docker-rust & cross-ecosystem add", () => {
  it("generates multi-stage Cargo release Dockerfile for rust-axum-api, rust-cli-worker, and rust-tauri-app", async () => {
    const svcDir = await generate("rust-axum-api", ["docker-rust"]);
    assert.match(read(svcDir, "Dockerfile"), /cargo build --release/);
    assert.match(read(svcDir, "Dockerfile"), /USER nonroot/);
    assert.equal(fs.existsSync(path.join(svcDir, "compose.yaml")), false);

    const desktopDir = await generate("rust-tauri-app", ["docker-rust"]);
    assert.match(read(desktopDir, "Dockerfile"), /src-tauri\/Cargo\.toml/);
  });

  it("rejects docker-rust on rust-wasm-core, rust-gpui-app, and embedded/edge templates", () => {
    for (const templateId of [
      "rust-wasm-core",
      "rust-gpui-app",
      "rust-embedded-mcu",
      "rust-esp-app",
      "rust-edge-linux",
    ]) {
      const check = validateScaffoldConfig({
        projectName: "non-container-app",
        templateId,
        recipeIds: ["docker-rust"],
      });
      assert.equal(check.valid, false, `docker-rust should reject ${templateId}`);
    }
  });

  it("maps `zealakit add docker` to the project's ecosystem docker recipe", async () => {
    const goDir = await generate("stdlib-api", []);
    const goPlan = planAddRecipes(goDir, ["docker"]);
    assert.deepEqual(goPlan.added, ["docker-go"]);
    assert.equal(goPlan.blockers.length, 0);

    const rustDir = await generate("rust-axum-api", []);
    const rustPlan = planAddRecipes(rustDir, ["docker"]);
    assert.deepEqual(rustPlan.added, ["docker-rust"]);
    assert.equal(rustPlan.blockers.length, 0);
  });

  it("supports `--docker` on `zealakit create` across ecosystems and rejects rust-wasm-core", () => {
    const repoRoot = path.resolve(import.meta.dirname, "../..");
    const tsxBin = path.join(repoRoot, "node_modules/.bin/tsx");
    const cliEntry = path.join(repoRoot, "packages/cli/src/index.ts");
    const runCreate = (name: string, template: string) =>
      spawnSync(
        tsxBin,
        [cliEntry, "create", name, "-t", template, "--docker", "--dry-run", "--json"],
        {
          cwd: workRoot,
          env: { ...process.env, ZEALAKIT_CONFIG_DIR: workRoot },
          encoding: "utf-8",
        },
      );

    for (const [template, expectedRecipe] of [
      ["hono", "docker"],
      ["stdlib-api", "docker-go"],
      ["py-ai-rag", "docker-python"],
      ["rust-axum-api", "docker-rust"],
    ] as const) {
      const res = runCreate(`cli-docker-${template}`, template);
      assert.equal(res.status, 0, res.stderr || res.stdout);
      const parsed = JSON.parse(res.stdout) as { ok: boolean; config?: { recipeIds?: string[] } };
      assert.equal(parsed.ok, true);
      assert.ok(
        parsed.config?.recipeIds?.includes(expectedRecipe),
        `${template} -> ${expectedRecipe}`,
      );
    }

    const wasmRes = runCreate("cli-docker-wasm", "rust-wasm-core");
    assert.equal(wasmRes.status, 3);
  });

  it("does not register deprecated standalone github-actions recipes", () => {
    for (const id of ["github-actions", "github-actions-go", "github-actions-python"]) {
      assert.equal(getRecipe(id), undefined);
    }
  });
});
