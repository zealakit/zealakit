import "../register.js";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, describe, it } from "node:test";

import {
  applyAddPlan,
  checkProjectStructure,
  insertAgentEntry,
  planAddRecipes,
  registerRecipe,
  resolveRecipeDependencies,
  scaffoldProject,
  validateRecipeConflicts,
  validateScaffoldConfig,
  withDefaultRecipes,
} from "@zealakit/core/internal";
import { goEcosystem } from "@zealakit/ecosystem-go";
import { nodeEcosystem } from "@zealakit/ecosystem-node";
import { pythonEcosystem } from "@zealakit/ecosystem-python";

import { createZealakit } from "../../internal/api/src/index.js";
import {
  type CommitFileSystem,
  commitStagedDirectory,
  defaultCommitFileSystem,
  ScaffoldCommitError,
} from "../../internal/core/src/scaffold/commit.js";
import { stringifyJsonDocument } from "../../internal/core/src/scaffold/transforms.js";

const workRoot = fs.mkdtempSync(path.join(os.tmpdir(), "zealakit-edge-recipes-"));
after(() => fs.rmSync(workRoot, { recursive: true, force: true }));

let counter = 0;
function freshDir(label: string): string {
  const dir = path.join(workRoot, `${label}-${++counter}`);
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

describe("Domain B — Recipe Overlays, add Diffing & File Transforms", () => {
  it("preserves user edits on add by default, emits diffs, and only overwrites with overwriteFiles: true", async () => {
    const dir = await scaffoldProject(
      { projectName: "user-edits", templateId: "vite-react", recipeIds: [] },
      freshDir("edit-keep"),
    );
    const mainFile = path.join(dir, "src/main.tsx");
    const customContent = `${fs.readFileSync(mainFile, "utf-8")}\n// custom agent edit\n`;
    fs.writeFileSync(mainFile, customContent);

    const plan = planAddRecipes(dir, ["mui"]);
    const conflict = plan.changes.find((change) => change.path === "src/main.tsx");
    assert.equal(conflict?.kind, "conflict");
    assert.ok(conflict?.diff && conflict.diff.length > 0);

    const kept = applyAddPlan(plan);
    assert.deepEqual(kept.skippedConflicts, ["src/main.tsx"]);
    assert.equal(fs.readFileSync(mainFile, "utf-8"), customContent);

    const replaced = applyAddPlan(plan, { overwriteFiles: true });
    assert.deepEqual(replaced.overwritten, ["src/main.tsx"]);
    assert.notEqual(fs.readFileSync(mainFile, "utf-8"), customContent);
  });

  it("handles $-replacement metacharacters and CRLF endings in insertAgentEntry and heals drift", async () => {
    const entryWithDollars = "- **Cash:** $& $$ $1 $' $` — special tokens";
    const baseCrlf =
      "# Agent instructions\r\n\r\n## Always follow\r\n\r\n- **Structure:** [.agents/skills/project-structure/SKILL.md](.agents/skills/project-structure/SKILL.md)\r\n";

    const injected = insertAgentEntry(baseCrlf, entryWithDollars);
    assert.equal(injected.includes(entryWithDollars), true);
    assert.equal(injected.includes("\r\n"), true);
    assert.equal(injected.replace(/\r\n/g, "").includes("\n"), false);
    assert.equal(insertAgentEntry(injected, entryWithDollars), injected);

    // Double add is idempotent; deleting CLAUDE.md entry or .cursor is detected & healed.
    const dir = await scaffoldProject(
      { projectName: "agent-drift", templateId: "vite-react", recipeIds: ["vitest"] },
      freshDir("drift"),
    );
    const secondAdd = planAddRecipes(dir, ["vitest"]);
    assert.deepEqual(secondAdd.alreadyApplied, ["vitest"]);
    assert.deepEqual(secondAdd.changes, []);

    const claudeMd = path.join(dir, "CLAUDE.md");
    fs.writeFileSync(claudeMd, "# Agent instructions\n\n## Always follow\n\n");
    fs.rmSync(path.join(dir, ".cursor"), { recursive: true, force: true });

    const broken = checkProjectStructure(dir, { strict: true });
    assert.equal(broken.ok, false);
    assert.ok(broken.diagnostics.some((d) => d.code === "AGENT_ENTRY_MISSING"));
    assert.ok(broken.diagnostics.some((d) => d.code === "AGENT_CURSOR_SYMLINK_INVALID"));

    const healed = checkProjectStructure(dir, { fix: true });
    assert.equal(healed.ok, true, JSON.stringify(healed.diagnostics, null, 2));
    assert.ok(fs.lstatSync(path.join(dir, ".cursor")).isSymbolicLink());
  });

  it("serializes undefined object keys by omission and undefined array items as null in stringifyJsonDocument", () => {
    const serialized = stringifyJsonDocument({
      keep: 1,
      drop: undefined,
      nested: { ok: true, omitted: undefined },
      scalarArr: [1, undefined, "a"],
      nestedArr: [{ a: 1, b: undefined }, undefined],
    });
    const parsed = JSON.parse(serialized) as Record<string, unknown>;
    assert.equal(Object.hasOwn(parsed, "drop"), false);
    assert.deepEqual(parsed.nested, { ok: true });
    assert.deepEqual(parsed.scalarArr, [1, null, "a"]);
    assert.deepEqual(parsed.nestedArr, [{ a: 1 }, null]);
  });

  it("resolves transitive dependsOn, requiresAnyOf, conflicts, and isolates createZealakit instances", () => {
    registerRecipe({
      id: "edge-dep-base",
      name: "Base",
      category: "orm",
      ecosystem: "go",
      supportedScopes: ["server"],
      manifest: { ecosystem: "go", goModules: {} },
    });
    registerRecipe({
      id: "edge-dep-mid",
      name: "Mid",
      category: "utils",
      ecosystem: "go",
      supportedScopes: ["server"],
      dependsOn: ["edge-dep-base"],
      manifest: { ecosystem: "go", goModules: {} },
    });
    registerRecipe({
      id: "edge-dep-top",
      name: "Top",
      category: "auth",
      ecosystem: "go",
      supportedScopes: ["server"],
      dependsOn: ["edge-dep-mid"],
      requiresAnyOf: ["edge-dep-base"],
      manifest: { ecosystem: "go", goModules: {} },
    });

    const ok = resolveRecipeDependencies(["edge-dep-top"]);
    assert.equal(ok.ok, true);
    if (ok.ok) {
      assert.deepEqual(ok.recipeIds, ["edge-dep-base", "edge-dep-mid", "edge-dep-top"]);
    }

    registerRecipe({
      id: "edge-needs-any",
      name: "Needs Any",
      category: "utils",
      ecosystem: "go",
      supportedScopes: ["server"],
      requiresAnyOf: ["edge-dep-base", "non-existent-alt"],
      manifest: { ecosystem: "go", goModules: {} },
    });
    const missingAny = validateScaffoldConfig({
      projectName: "needs-any-fail",
      templateId: "stdlib-api",
      recipeIds: ["edge-needs-any"],
    });
    assert.equal(missingAny.valid, false);
    const hasAny = validateScaffoldConfig({
      projectName: "needs-any-ok",
      templateId: "stdlib-api",
      recipeIds: ["edge-dep-base", "edge-needs-any"],
    });
    assert.equal(hasAny.valid, true);

    const conflict = validateRecipeConflicts(["biome", "eslint"]);
    assert.equal(conflict.valid, false);

    // Isolated createZealakit instances do not leak ecosystems or defaults.
    const goOnly = createZealakit({ ecosystems: [goEcosystem] });
    const pyOnly = createZealakit({ ecosystems: [pythonEcosystem] });
    const nodeOnly = createZealakit({ ecosystems: [nodeEcosystem] });

    assert.equal(
      goOnly.metadata.getTemplates().every((t) => t.ecosystem === "go"),
      true,
    );
    assert.equal(
      pyOnly.metadata.getTemplates().every((t) => t.ecosystem === "python"),
      true,
    );
    assert.equal(
      nodeOnly.metadata.getTemplates().every((t) => t.ecosystem === "node"),
      true,
    );
    assert.deepEqual(withDefaultRecipes("server", ["postgres"], "go"), ["postgres"]);
    assert.deepEqual(withDefaultRecipes("server", ["sqlalchemy"], "python"), ["sqlalchemy"]);
  });

  it("rolls back cleanly on commitStagedDirectory and applyAddPlan mid-flight failures", async () => {
    // 1. commitStagedDirectory rollback (and secondary rollback error reporting)
    const parent = freshDir("commit-rb");
    const target = path.join(parent, "app");
    fs.mkdirSync(target, { recursive: true });
    fs.writeFileSync(path.join(target, "keep.txt"), "original", "utf-8");

    const stage = fs.mkdtempSync(path.join(workRoot, "stage-rb-"));
    fs.writeFileSync(path.join(stage, "new.txt"), "replacement", "utf-8");

    const ops: CommitFileSystem = {
      ...defaultCommitFileSystem,
      renameSync: (src, dst) => {
        if (src.includes(".zealakit-commit-") && dst === target) {
          throw new Error("simulated commit rename failure");
        }
        defaultCommitFileSystem.renameSync(src, dst);
      },
    };
    assert.throws(() => commitStagedDirectory(stage, target, ops), ScaffoldCommitError);
    assert.equal(fs.readFileSync(path.join(target, "keep.txt"), "utf-8"), "original");
    assert.equal(fs.existsSync(path.join(target, "new.txt")), false);

    // 2. applyAddPlan mid-flight failure (readonly destination file midway through writes)
    const proj = await scaffoldProject(
      { projectName: "add-rb", templateId: "vite-react", recipeIds: [] },
      freshDir("add-rb-cwd"),
    );
    const plan = planAddRecipes(proj, ["vitest"]);
    const manifestBefore = fs.readFileSync(path.join(proj, "zealakit.json"), "utf-8");
    const pkgBefore = fs.readFileSync(path.join(proj, "package.json"), "utf-8");

    // Make zealakit.json read-only (0o444) so manifest write fails after file writes!
    const manifestPath = path.join(proj, "zealakit.json");
    if (process.getuid?.() !== 0) {
      fs.chmodSync(manifestPath, 0o444);
      try {
        assert.throws(() => applyAddPlan(plan));
        assert.equal(fs.readFileSync(manifestPath, "utf-8"), manifestBefore);
        assert.equal(fs.readFileSync(path.join(proj, "package.json"), "utf-8"), pkgBefore);
        assert.equal(fs.existsSync(path.join(proj, "vitest.config.ts")), false);
      } finally {
        fs.chmodSync(manifestPath, 0o644);
      }
    }
  });
});
