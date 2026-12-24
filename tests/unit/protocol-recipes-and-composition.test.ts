import "../register.js";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, describe, it } from "node:test";

import { goEcosystem } from "@zealakit/ecosystem-go";
import { nodeEcosystem } from "@zealakit/ecosystem-node";
import { pythonEcosystem } from "@zealakit/ecosystem-python";
import { rustEcosystem } from "@zealakit/ecosystem-rust";

import { createZealakit } from "../../internal/api/src/index.js";
import { scanDirectory } from "../../internal/core/src/security/scanner.js";

const tmpRoots: string[] = [];

function makeTempDir(prefix: string): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  tmpRoots.push(dir);
  return dir;
}

after(() => {
  for (const dir of tmpRoots) {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe("Protocol & messaging recipes (Plans 17–20)", () => {
  const kit = createZealakit({
    ecosystems: [nodeEcosystem, goEcosystem, pythonEcosystem, rustEcosystem],
  });

  it("scaffolds eventbus + eventbus-redis across all target templates via bare aliases", async () => {
    const targets = [
      { templateId: "nest", expectedFile: "src/domain/events/event-bus.port.ts" },
      { templateId: "gin-api", expectedFile: "internal/domain/events/event_bus.go" },
      { templateId: "stdlib-worker", expectedFile: "internal/domain/events/event_bus.go" },
      { templateId: "fastapi-api", expectedFile: "src/app/infrastructure/messaging/__init__.py" },
      { templateId: "python-worker", expectedFile: "src/app/infrastructure/messaging/__init__.py" },
      { templateId: "rust-axum-api", expectedFile: "src/domain/events.rs" },
      { templateId: "rust-cli-worker", expectedFile: "src/event_bus.rs" },
    ] as const;

    for (const target of targets) {
      const parent = makeTempDir(`zk-eb-${target.templateId}-`);
      const outDir = path.join(parent, "app");
      await kit.scaffold.create(
        {
          projectName: "app",
          templateId: target.templateId,
          recipeIds: ["eventbus-redis"],
        },
        { cwd: parent },
      );
      assert.ok(
        fs.existsSync(path.join(outDir, target.expectedFile)),
        `missing ${target.expectedFile} in ${target.templateId}`,
      );
      const check = kit.project.check(outDir);
      assert.equal(check.summary.errors, 0, `check errors in ${target.templateId}`);
    }
  });

  it("scaffolds offline-safe gRPC across nest, gin-api, fastapi-api, and rust-axum-api", async () => {
    const targets = [
      { templateId: "nest", expectedFile: "proto/health.proto" },
      { templateId: "gin-api", expectedFile: "proto/health.proto" },
      { templateId: "fastapi-api", expectedFile: "proto/health.proto" },
      { templateId: "rust-axum-api", expectedFile: "proto/health.proto" },
    ] as const;

    for (const target of targets) {
      const parent = makeTempDir(`zk-grpc-${target.templateId}-`);
      const outDir = path.join(parent, "app");
      await kit.scaffold.create(
        {
          projectName: "app",
          templateId: target.templateId,
          recipeIds: ["grpc"],
        },
        { cwd: parent },
      );
      assert.ok(fs.existsSync(path.join(outDir, target.expectedFile)));
      const check = kit.project.check(outDir);
      assert.equal(check.summary.errors, 0, `grpc check errors in ${target.templateId}`);
    }
  });

  it("scaffolds realtime (WebSocket + SSE) across all 5 targets and merges Rust axum ws feature", async () => {
    const targets = [
      { templateId: "nest", expectedFile: "src/presentation/realtime/realtime.gateway.ts" },
      { templateId: "hono", expectedFile: "src/presentation/realtime/realtime.routes.ts" },
      { templateId: "gin-api", expectedFile: "internal/presentation/realtime/handler.go" },
      { templateId: "fastapi-api", expectedFile: "src/app/presentation/realtime/router.py" },
      { templateId: "rust-axum-api", expectedFile: "src/presentation/realtime/mod.rs" },
    ] as const;

    for (const target of targets) {
      const parent = makeTempDir(`zk-rt-${target.templateId}-`);
      const outDir = path.join(parent, "app");
      await kit.scaffold.create(
        {
          projectName: "app",
          templateId: target.templateId,
          recipeIds: ["realtime"],
        },
        { cwd: parent },
      );
      assert.ok(fs.existsSync(path.join(outDir, target.expectedFile)));
      if (target.templateId === "rust-axum-api") {
        const cargo = fs.readFileSync(path.join(outDir, "Cargo.toml"), "utf-8");
        assert.ok(cargo.includes('features = ["ws"]'), "axum ws feature should be merged");
      }
      const check = kit.project.check(outDir);
      assert.equal(check.summary.errors, 0, `realtime check errors in ${target.templateId}`);
    }
  });

  it("scaffolds GraphQL across nest, fastapi-api, and rust-axum-api", async () => {
    const targets = [
      { templateId: "nest", expectedFile: "src/presentation/graphql/graphql.controller.ts" },
      { templateId: "fastapi-api", expectedFile: "src/app/presentation/graphql/schema.py" },
      { templateId: "rust-axum-api", expectedFile: "src/presentation/graphql/mod.rs" },
    ] as const;

    for (const target of targets) {
      const parent = makeTempDir(`zk-gql-${target.templateId}-`);
      const outDir = path.join(parent, "app");
      await kit.scaffold.create(
        {
          projectName: "app",
          templateId: target.templateId,
          recipeIds: ["graphql"],
        },
        { cwd: parent },
      );
      assert.ok(fs.existsSync(path.join(outDir, target.expectedFile)));
      const check = kit.project.check(outDir);
      assert.equal(check.summary.errors, 0, `graphql check errors in ${target.templateId}`);
    }
  });

  it("composes all protocols together via create and add without conflicts or check errors", async () => {
    for (const templateId of ["nest", "fastapi-api", "rust-axum-api"] as const) {
      const parent = makeTempDir(`zk-full-${templateId}-`);
      const outDir = path.join(parent, "app");
      await kit.scaffold.create(
        {
          projectName: "app",
          templateId,
          recipeIds: ["eventbus-redis", "grpc", "realtime", "graphql"],
        },
        { cwd: parent },
      );
      const check = kit.project.check(outDir);
      assert.equal(check.summary.errors, 0, `full protocol check errors in ${templateId}`);
    }

    const addParent = makeTempDir("zk-add-protocols-");
    const nestDir = path.join(addParent, "nest-app");
    await kit.scaffold.create(
      {
        projectName: "nest-app",
        templateId: "nest",
        recipeIds: [],
      },
      { cwd: addParent },
    );
    const addPlan = kit.project.planAdd(nestDir, ["eventbus-redis", "grpc", "realtime", "graphql"]);
    assert.equal(addPlan.blockers.length, 0);
    await kit.project.applyAdd(addPlan);
    const checkAfterAdd = kit.project.check(nestDir);
    assert.equal(checkAfterAdd.summary.errors, 0);
  });

  it("auto-derives polyrepo contracts from active protocol recipes", async () => {
    const parent = makeTempDir("zk-polyrepo-contracts-");
    await kit.scaffold.createStack(
      {
        projectName: "demo-platform",
        mode: "polyrepo",
        members: [
          {
            name: "api",
            templateId: "rust-axum-api",
            recipeIds: ["eventbus-redis", "grpc", "graphql"],
          },
          {
            name: "web",
            templateId: "vite-react",
            recipeIds: [],
          },
        ],
      },
      { cwd: parent },
    );
    const apiContracts = path.join(parent, "demo-platform-api", "contracts");
    assert.ok(fs.existsSync(path.join(apiContracts, "openapi.yaml")));
    assert.ok(fs.existsSync(path.join(apiContracts, "proto", "health.proto")));
    assert.ok(fs.existsSync(path.join(apiContracts, "asyncapi.yaml")));
    assert.ok(fs.existsSync(path.join(apiContracts, "schema.graphql")));
  });

  it("passes first-party security scan on all protocol recipe skills", () => {
    const repoRoot = path.resolve(import.meta.dirname, "../..");
    const protocolSkillDirs = [
      "recipes/node/eventbus-node/.agents/skills",
      "recipes/node/eventbus-redis-node/.agents/skills",
      "recipes/node/grpc-node/.agents/skills",
      "recipes/node/realtime-node/.agents/skills",
      "recipes/node/graphql-node/.agents/skills",
      "recipes/go/eventbus-go/.agents/skills",
      "recipes/go/eventbus-redis-go/.agents/skills",
      "recipes/go/grpc-go/.agents/skills",
      "recipes/go/realtime-go/.agents/skills",
      "recipes/python/eventbus-python/.agents/skills",
      "recipes/python/eventbus-redis-python/.agents/skills",
      "recipes/python/grpc-python/.agents/skills",
      "recipes/python/realtime-python/.agents/skills",
      "recipes/python/graphql-python/.agents/skills",
      "recipes/rust/eventbus-rust/.agents/skills",
      "recipes/rust/eventbus-redis-rust/.agents/skills",
      "recipes/rust/grpc-rust/.agents/skills",
      "recipes/rust/realtime-rust/.agents/skills",
      "recipes/rust/graphql-rust/.agents/skills",
    ];
    for (const rel of protocolSkillDirs) {
      const scan = scanDirectory(path.join(repoRoot, rel), {
        trustTier: "first-party",
      });
      assert.equal(scan.verdict, "pass", `security scan failed for ${rel}`);
    }
  });
});
