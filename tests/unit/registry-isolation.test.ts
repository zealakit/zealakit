import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, describe, it } from "node:test";

import {
  createZealakit,
  goEcosystem,
  nodeEcosystem,
  pythonEcosystem,
} from "../../internal/api/src/index.js";
import { registerRecipe, withDefaultRecipes } from "../../internal/core/src/internal.js";
import { Registry, runWithRegistry } from "../../internal/core/src/registry/index.js";
import { insertAgentEntry } from "../../internal/core/src/scaffold/agent-docs.js";
import { commitStagedDirectory } from "../../internal/core/src/scaffold/commit.js";
import {
  stringifyJsonDocument,
  transformSource,
} from "../../internal/core/src/scaffold/transforms.js";
import { directoryHasFiles } from "../../internal/core/src/validation/target-dir.js";

const tempDirs: string[] = [];
after(() => {
  for (const dir of tempDirs) fs.rmSync(dir, { recursive: true, force: true });
});

function withTempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "zealakit-isolation-"));
  tempDirs.push(dir);
  return dir;
}

describe("per-registry isolation", () => {
  it("isolates templates, recipes, and ManifestAdapters per createZealakit() client", () => {
    const goClient = createZealakit({ ecosystems: [goEcosystem] });
    const nodeClient = createZealakit({ ecosystems: [nodeEcosystem] });

    assert.equal(goClient.metadata.getTemplates({ ecosystem: "node" }).length, 0);
    assert.ok(goClient.metadata.getTemplates({ ecosystem: "go" }).length > 0);
    assert.equal(nodeClient.metadata.getTemplates({ ecosystem: "go" }).length, 0);

    // Unknown template in a Go-only client must report a validation blocker instead of
    // throwing "No manifest adapter registered for ecosystem 'node'".
    const plan = goClient.scaffold.plan({
      projectName: "demo",
      templateId: "nonexistent-template",
      recipeIds: [],
    });
    assert.ok(plan.blockers.some((b) => /unknown template/i.test(b)));
  });

  it("filters default recipes by ecosystem when ecosystem is specified", () => {
    const registry = new Registry();
    runWithRegistry(registry, () => {
      registerRecipe({
        id: "node-default-srv",
        name: "Node Default",
        category: "utils",
        supportedScopes: ["server"],
        default: true,
        ecosystem: "node",
        manifest: { ecosystem: "node", packages: {}, devDependencies: {}, scripts: {} },
      });
      registerRecipe({
        id: "go-default-srv",
        name: "Go Default",
        category: "utils",
        supportedScopes: ["server"],
        default: true,
        ecosystem: "go",
        manifest: { ecosystem: "go", goModules: {} },
      });

      assert.deepEqual(withDefaultRecipes("server", ["custom"], "go"), [
        "go-default-srv",
        "custom",
      ]);
      assert.deepEqual(withDefaultRecipes("server", ["custom"], "node"), [
        "node-default-srv",
        "custom",
      ]);
      assert.deepEqual(withDefaultRecipes("server", [], "python"), []);
    });
  });

  it("returns resolved recipeIds (including defaults/dependsOn) from scaffold.create", async () => {
    const root = withTempDir();
    const client = createZealakit({ ecosystems: [nodeEcosystem, goEcosystem, pythonEcosystem] });
    const result = await client.scaffold
      .create(
        { projectName: "app", templateId: "vite-react", recipeIds: ["alembic"] },
        { cwd: root },
      )
      .catch((err: unknown) => err);
    assert.ok(result instanceof Error);

    const created = await client.scaffold.create(
      { projectName: "ok-app", templateId: "vite-react", recipeIds: [] },
      { cwd: root },
    );
    assert.ok(created.recipeIds.includes("client-shared-pieces"));

    const pyCreated = await client.scaffold.create(
      { projectName: "py-app", templateId: "fastapi-api", recipeIds: ["alembic"] },
      { cwd: root },
    );
    assert.ok(pyCreated.recipeIds.includes("sqlalchemy"));
    assert.ok(pyCreated.recipeIds.includes("alembic"));
  });
});

describe("core correctness and safety fixes", () => {
  it("preserves CRLF and literal $ tokens in insertAgentEntry", () => {
    const raw = "# AGENTS\r\n\r\n- **Structure:** src/\r\n- **Other:** x\r\n";
    const entry = "- **Pricing:** $100 $$ $& $1\r\n";
    const updated = insertAgentEntry(raw, entry);
    assert.ok(updated.includes("$100 $$ $& $1"));
    assert.equal(updated.includes("\r\n"), true);
    assert.equal(updated.replace(/\r\n/g, "").includes("\n"), false);
  });

  it("handles undefined in stringifyJsonDocument and CRLF / empty marker in transformSource", () => {
    const rendered = stringifyJsonDocument({
      keep: 1,
      drop: undefined,
      arr: ["a", undefined],
      nested: [{ ok: true, skip: undefined }, undefined],
    });
    const parsed = JSON.parse(rendered) as Record<string, unknown>;
    assert.equal("drop" in parsed, false);
    assert.deepEqual(parsed.arr, ["a", null]);
    assert.deepEqual(parsed.nested, [{ ok: true }, null]);

    assert.throws(
      () => transformSource("r", { file: "a.ts", marker: "", insert: "x" }, "hello\r\n"),
      /invalid/i,
    );

    const crlf = transformSource(
      "r",
      { file: "a.ts", marker: "// HOOK", insert: "line1\nline2" },
      "top\r\n  // HOOK\r\nbottom\r\n",
    );
    assert.equal(crlf, "top\r\n  // HOOK\r\n  line1\r\n  line2\r\nbottom\r\n");
  });

  it("rejects dangling symlinks in commitStagedDirectory and handles regular file targetDir", () => {
    const dir = withTempDir();
    const stageDir = path.join(dir, "stage");
    fs.mkdirSync(stageDir);
    fs.writeFileSync(path.join(stageDir, "hello.txt"), "hi");

    const dangling = path.join(dir, "dangling");
    fs.symlinkSync(path.join(dir, "missing-target"), dangling);
    assert.throws(() => commitStagedDirectory(stageDir, dangling), /not a directory/i);

    const regularFile = path.join(dir, "regular.txt");
    fs.writeFileSync(regularFile, "occupied");
    assert.equal(directoryHasFiles(regularFile), false);
    assert.throws(() => commitStagedDirectory(stageDir, regularFile), /not a directory/i);
  });
});
