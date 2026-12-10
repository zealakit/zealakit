import "../register.js";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, describe, it } from "node:test";

import {
  buildProjectManifest,
  PACKAGE_ROOT,
  parseProjectManifest,
  readProjectManifest,
  resolveLocalSchemaPath,
} from "@zealakit/core/internal";

const workRoot = fs.mkdtempSync(path.join(os.tmpdir(), "zealakit-manifest-test-"));
after(() => fs.rmSync(workRoot, { recursive: true, force: true }));

const sample = buildProjectManifest({
  ecosystem: "node",
  template: "next",
  recipes: ["biome", "mui"],
  requestedRecipes: ["mui"],
  kitVersion: "1.0.0-beta.4",
  createdAt: "2026-12-01T10:00:00.000Z",
});

describe("project manifest", () => {
  it("round-trips through parse and falls back to version-pinned $schema when zealakit is absent from node_modules", () => {
    const parsed = parseProjectManifest(JSON.parse(JSON.stringify(sample)));
    assert.ok(parsed.ok);
    assert.deepEqual(parsed.manifest, sample);
    assert.equal(
      sample.$schema,
      "https://unpkg.com/zealakit@1.0.0-beta.4/schema/zealakit.schema.json",
    );
  });

  it("emits relative local $schema when zealakit exists in node_modules and version-pinned URL when absent", () => {
    const sandbox = fs.mkdtempSync(path.join(workRoot, "schema-lookup-"));
    const appDir = path.join(sandbox, "apps", "web");
    fs.mkdirSync(appDir, { recursive: true });

    // Absent from node_modules -> version-pinned fallback matching kitVersion
    assert.equal(resolveLocalSchemaPath(appDir, "zealakit.schema.json"), undefined);
    const withoutNm = buildProjectManifest({
      ecosystem: "node",
      template: "vite-react",
      recipes: ["oxc"],
      requestedRecipes: ["oxc"],
      kitVersion: "1.0.0-beta.7",
      targetDir: appDir,
    });
    assert.equal(
      withoutNm.$schema,
      "https://unpkg.com/zealakit@1.0.0-beta.7/schema/zealakit.schema.json",
    );

    // Installed in ancestor monorepo node_modules -> relative path emitted
    const rootSchemaDir = path.join(sandbox, "node_modules", "zealakit", "schema");
    fs.mkdirSync(rootSchemaDir, { recursive: true });
    fs.writeFileSync(path.join(rootSchemaDir, "zealakit.schema.json"), "{}");
    fs.writeFileSync(path.join(rootSchemaDir, "zealakit-stack.schema.json"), "{}");

    const fromRoot = buildProjectManifest({
      ecosystem: "node",
      template: "vite-react",
      recipes: ["oxc"],
      requestedRecipes: ["oxc"],
      targetDir: sandbox,
    });
    assert.equal(fromRoot.$schema, "./node_modules/zealakit/schema/zealakit.schema.json");

    const fromNested = buildProjectManifest({
      ecosystem: "node",
      template: "vite-react",
      recipes: ["oxc"],
      requestedRecipes: ["oxc"],
      targetDir: appDir,
    });
    assert.equal(fromNested.$schema, "../../node_modules/zealakit/schema/zealakit.schema.json");
  });

  it("rejects malformed documents without throwing", () => {
    for (const bad of [
      null,
      [],
      { ...sample, schemaVersion: 2 },
      { ...sample, recipes: "x" },
      { ...sample, ecosystem: "unknown-lang" },
    ]) {
      const parsed = parseProjectManifest(bad);
      assert.equal(parsed.ok, false);
    }
  });

  it("reads from disk, reports invalid JSON, and returns undefined when absent", () => {
    assert.equal(readProjectManifest(workRoot), undefined);
    fs.writeFileSync(path.join(workRoot, "zealakit.json"), "{ nope");
    const broken = readProjectManifest(workRoot);
    assert.equal(broken?.ok, false);
    fs.writeFileSync(path.join(workRoot, "zealakit.json"), JSON.stringify(sample));
    assert.equal(readProjectManifest(workRoot)?.ok, true);
  });

  it("ships a JSON schema whose required fields match the manifest", () => {
    const schema = JSON.parse(
      fs.readFileSync(path.join(PACKAGE_ROOT, "schema/zealakit.schema.json"), "utf-8"),
    ) as { required: string[]; properties: Record<string, unknown> };
    for (const key of Object.keys(sample)) {
      assert.ok(key in schema.properties, `schema is missing '${key}'`);
    }
    for (const key of schema.required) {
      assert.ok(key in sample, `manifest is missing required '${key}'`);
    }
    const pkgJson = JSON.parse(
      fs.readFileSync(path.join(PACKAGE_ROOT, "package.json"), "utf-8"),
    ) as { files: string[]; exports: Record<string, unknown> };
    assert.ok(pkgJson.files.includes("schema"));
    assert.equal(pkgJson.exports["./schema/zealakit.schema.json"], "./schema/zealakit.schema.json");
  });

  it("round-trips optional polyrepo topology metadata and validates against schema", () => {
    const withTopology = buildProjectManifest({
      ecosystem: "node",
      template: "next",
      recipes: ["oxc"],
      requestedRecipes: ["oxc"],
      kitVersion: "1.0.0-beta.6",
      createdAt: "2026-12-08T12:00:00.000Z",
      topology: {
        mode: "polyrepo",
        group: "shop",
        member: "web",
        contractStrategy: "openapi-json-schema",
        siblings: [{ name: "api", repo: "shop-api", template: "gin-api", ecosystem: "go" }],
      },
    });
    const parsed = parseProjectManifest(JSON.parse(JSON.stringify(withTopology)));
    assert.ok(parsed.ok);
    assert.deepEqual(parsed.manifest, withTopology);
  });
});
