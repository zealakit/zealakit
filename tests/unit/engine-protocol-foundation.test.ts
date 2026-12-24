import "../register.js";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";

import {
  normalizeEcosystemRecipeAliases,
  parseProjectManifest,
  resolveEcosystemRecipeAlias,
} from "@zealakit/core/internal";

import { addGoRequires } from "../../packages/pack-coding/ecosystems/go/src/registry/recipes/shared.js";
import { mergeCargoCrateFeatures } from "../../packages/pack-coding/ecosystems/rust/src/cargo-toml.js";

describe("Plan 16 engine protocol foundation", () => {
  it("merges Cargo crate features onto existing string and inline-table dependencies", () => {
    const base = [
      "[package]",
      'name = "demo"',
      'version = "0.1.0"',
      "",
      "[dependencies]",
      'axum = "0.8"',
      'tokio = { version = "1", features = ["macros", "rt-multi-thread"] }',
      "",
    ].join("\n");

    const merged = mergeCargoCrateFeatures(base, "dependencies", {
      axum: '{ version = "0.8", features = ["ws"] }',
      tokio: '{ version = "1", features = ["sync", "time", "macros"] }',
      tonic: "0.12",
    });

    assert.ok(merged.includes('axum = { version = "0.8", features = ["ws"] }'));
    assert.ok(
      merged.includes(
        'tokio = { version = "1", features = ["macros", "rt-multi-thread", "sync", "time"] }',
      ),
    );
    assert.ok(merged.includes('tonic = "0.12"'));
  });

  it("promotes existing // indirect Go modules cleanly in addGoRequires", () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "zk-go-indirect-"));
    try {
      fs.writeFileSync(
        path.join(tmp, "go.mod"),
        [
          "module example.com/app",
          "go 1.22",
          "",
          "require (",
          "\tgoogle.golang.org/protobuf v1.34.1 // indirect",
          ")",
          "",
        ].join("\n"),
      );
      addGoRequires(
        tmp,
        { "google.golang.org/protobuf": "v1.36.0", "google.golang.org/grpc": "v1.70.0" },
        "grpc-go",
      );
      const next = fs.readFileSync(path.join(tmp, "go.mod"), "utf-8");
      assert.ok(!next.includes("// indirect"));
      assert.ok(next.includes("google.golang.org/protobuf v1.36.0"));
      assert.ok(next.includes("google.golang.org/grpc v1.70.0"));
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it("resolves ecosystem recipe aliases for docker and protocol recipes", () => {
    assert.equal(resolveEcosystemRecipeAlias("docker", "rust"), "docker-rust");
    assert.equal(resolveEcosystemRecipeAlias("docker", "node"), "docker");
    assert.deepEqual(normalizeEcosystemRecipeAliases(["docker", "docker"], "go"), ["docker-go"]);
  });

  it("parses both legacy v1 contractStrategy and multi-protocol contractStrategies in zealakit.json", () => {
    const parsed = parseProjectManifest({
      schemaVersion: 1,
      kitVersion: "1.0.0-beta.6",
      ecosystem: "rust",
      template: "rust-axum-api",
      recipes: ["grpc-rust", "eventbus-rust"],
      requestedRecipes: ["grpc-rust", "eventbus-rust"],
      createdAt: "2026-12-15T00:00:00.000Z",
      topology: {
        mode: "polyrepo",
        group: "platform",
        member: "orders",
        contractStrategy: "protobuf-grpc",
        contractStrategies: ["openapi-json-schema", "protobuf-grpc", "asyncapi-events"],
        siblings: [{ name: "gateway", repo: "../gateway", template: "nest", ecosystem: "node" }],
      },
    });
    assert.equal(parsed.ok, true);
    if (parsed.ok) {
      assert.deepEqual(parsed.manifest.topology?.contractStrategies, [
        "openapi-json-schema",
        "protobuf-grpc",
        "asyncapi-events",
      ]);
    }
  });
});
