import "../register.js";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, describe, it } from "node:test";

import {
  buildScaffoldPlan,
  checkProjectStructure,
  isPackageManager,
  planAddRecipes,
  scaffoldProject,
} from "@zealakit/core/internal";

import { goManifestAdapter } from "../../packages/pack-coding/ecosystems/go/src/manifest/adapter.js";
import { parseGoVersion } from "../../packages/pack-coding/ecosystems/go/src/version.js";
import { nodeManifestAdapter } from "../../packages/pack-coding/ecosystems/node/src/manifest/adapter.js";
import { mergePackageJson } from "../../packages/pack-coding/ecosystems/node/src/manifest/package-json.js";
import { validateNpmOutput } from "../../packages/pack-coding/ecosystems/node/src/validation/output.js";
import { pythonManifestAdapter } from "../../packages/pack-coding/ecosystems/python/src/manifest/adapter.js";
import {
  DEPENDENCIES,
  mergeRequirements,
  parseRequirement,
  readStringArray,
  writeStringArray,
} from "../../packages/pack-coding/ecosystems/python/src/toml.js";

const workRoot = fs.mkdtempSync(path.join(os.tmpdir(), "zealakit-edge-eco-"));
after(() => fs.rmSync(workRoot, { recursive: true, force: true }));

let counter = 0;
function freshDir(label: string): string {
  const dir = path.join(workRoot, `${label}-${++counter}`);
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

describe("Domain C — Ecosystem-Specific Edge Cases (Node, Go & Python)", () => {
  it("preserves subsequent keys on inline closing brackets, ignores commented deps, and normalizes PEP 503 + extras", async () => {
    const input = [
      "[project] # inline comment on header",
      'name = "custom_py_app"',
      "dependencies = [",
      '  # "old-pkg>=1.0",',
      '  "fastapi>=0.115"] # closing bracket on last entry line',
      'requires-python = ">=3.12"',
      'readme = "README.md"',
      "",
    ].join("\n");

    const parsed = readStringArray(input, DEPENDENCIES.header, DEPENDENCIES.key);
    assert.deepEqual(parsed, ["fastapi>=0.115"]);
    assert.equal(
      parsed.some((item) => item.includes("old-pkg")),
      false,
    );

    const merged = mergeRequirements(parsed, [
      "Py_Yaml>=6.0",
      "py-yaml>=6.0.1",
      "psycopg[binary]>=3.2",
      "psycopg[pool]>=3.2.1",
    ]);
    assert.ok(merged.includes("py-yaml>=6.0.1"));
    assert.equal(merged.filter((item) => item.toLowerCase().startsWith("py-")).length, 1);
    assert.ok(merged.includes("psycopg[pool]>=3.2.1"));
    assert.equal(merged.filter((item) => item.toLowerCase().startsWith("psycopg")).length, 1);
    assert.deepEqual(parseRequirement("psycopg[pool, binary]>=3.2").extras, ["binary", "pool"]);

    const updated = writeStringArray(input, DEPENDENCIES.header, DEPENDENCIES.key, merged);
    assert.match(updated, /requires-python = ">=3\.12"/);
    assert.match(updated, /readme = "README\.md"/);
    assert.doesNotMatch(updated, /"old-pkg/);

    // Python inferProjectName reads [project] name from pyproject.toml during planAddRecipes.
    const pyDir = await scaffoldProject(
      { projectName: "my_py_service", templateId: "fastapi-api", recipeIds: [] },
      freshDir("py-add"),
    );
    const pyAddPlan = planAddRecipes(pyDir, ["sqlalchemy"]);
    assert.equal(pyAddPlan.config.projectName, "my_py_service");
    assert.equal(pyAddPlan.blockers.length, 0);
    assert.equal(
      pythonManifestAdapter.readDependencies?.(pyDir).some((dep) => dep.package === "fastapi"),
      true,
    );
  });

  it("handles Go dotted module segments, version strings, and goManifestAdapter.planMerges()", () => {
    const mod = goManifestAdapter.validateProjectName("github.com/org/repo.v2");
    assert.equal(mod.valid, true);
    const localDot = goManifestAdapter.validateProjectName("foo/bar.baz");
    assert.equal(localDot.valid, true);

    assert.deepEqual(parseGoVersion("go1.24rc1"), { major: 1, minor: 24, patch: 0 });
    assert.deepEqual(parseGoVersion("go1.22.0"), { major: 1, minor: 22, patch: 0 });
    assert.equal(parseGoVersion("g1.22.0"), undefined);
    assert.equal(parseGoVersion("1.22.0garbage"), undefined);

    const plan = buildScaffoldPlan(
      {
        projectName: "go-plan",
        templateId: "stdlib-api",
        recipeIds: ["postgres", "sqlc", "goose"],
      },
      freshDir("go-plan"),
    );
    assert.equal(plan.blockers.length, 0);
    assert.ok(plan.packages.addedDependencies.includes("github.com/jackc/pgx/v5"));
  });

  it("rejects invalid packageManager values and handles malformed package.json with structured errors", async () => {
    assert.equal(isPackageManager("pip"), false);
    assert.equal(isPackageManager("cargo"), false);

    const badPmRes = await nodeManifestAdapter.postGenerate?.(
      freshDir("bad-pm"),
      { projectName: "demo", templateId: "vite-react", recipeIds: [] },
      { packageManager: "pip" as never, install: false },
    );
    assert.equal(badPmRes?.install, "failed");
    assert.match(badPmRes?.message ?? "", /Unsupported package manager/);

    const badJsonDir = freshDir("bad-pkg");
    fs.writeFileSync(path.join(badJsonDir, "package.json"), "{broken json");
    assert.throws(
      () =>
        mergePackageJson(badJsonDir, {
          projectName: "demo",
          templateId: "vite-react",
          recipeIds: [],
        }),
      /Invalid package\.json/i,
    );
    const outErrors = validateNpmOutput(badJsonDir, {
      projectName: "demo",
      templateId: "vite-react",
      recipeIds: [],
    });
    assert.ok(outErrors.some((msg) => /valid JSON/i.test(msg)));

    const proj = await scaffoldProject(
      { projectName: "broken-pkg-check", templateId: "vite-react", recipeIds: ["biome"] },
      freshDir("check-bad-pkg"),
    );
    fs.writeFileSync(path.join(proj, "package.json"), "[]");
    const check = checkProjectStructure(proj);
    assert.equal(check.ok, false);
    assert.ok(check.diagnostics.some((d) => d.code === "DEP_MANIFEST_INVALID"));
    assert.equal(
      check.diagnostics.some((d) => d.code === "DEP_PACKAGE_MISSING"),
      false,
    );
    assert.deepEqual(nodeManifestAdapter.readDependencies?.(proj), []);
  });
});
