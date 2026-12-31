import "../register.js";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, describe, it } from "node:test";

import { getManifestAdapter, registerRecipe, scaffoldProject } from "@zealakit/core/internal";

import {
  goManifestAdapter,
  modulePathForProject,
} from "../../packages/pack-coding/ecosystems/go/src/manifest/adapter.js";
import { validateGoOutput } from "../../packages/pack-coding/ecosystems/go/src/validation/output.js";
import { isValidGoProjectName } from "../../packages/pack-coding/ecosystems/go/src/validation/project-name.js";
import {
  extractGoVersionLabel,
  parseGoVersion,
} from "../../packages/pack-coding/ecosystems/go/src/version.js";
import { detectNodeEnvironment } from "../../packages/pack-coding/ecosystems/node/src/detect.js";
import { planPackageMerges } from "../../packages/pack-coding/ecosystems/node/src/manifest/package-plan.js";
import { isValidNpmPackageName } from "../../packages/pack-coding/ecosystems/node/src/validation/project-name.js";
import { detectPythonEnvironment } from "../../packages/pack-coding/ecosystems/python/src/detect.js";
import { isValidPythonProjectName } from "../../packages/pack-coding/ecosystems/python/src/validation/project-name.js";

const tempDirs: string[] = [];
after(() => {
  for (const dir of tempDirs) fs.rmSync(dir, { recursive: true, force: true });
});

function withTempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "zealakit-parity-"));
  tempDirs.push(dir);
  return dir;
}

describe("Go ecosystem parity", () => {
  it("parses prereleases cleanly and rejects garbage prefixes/suffixes", () => {
    assert.deepEqual(parseGoVersion("go1.24rc1"), { major: 1, minor: 24, patch: 0 });
    assert.deepEqual(parseGoVersion("go1.24beta1"), { major: 1, minor: 24, patch: 0 });
    assert.equal(parseGoVersion("g1.22.0"), undefined);
    assert.equal(parseGoVersion("1.22.0garbage"), undefined);
    assert.equal(extractGoVersionLabel("go version go1.24rc1 darwin/arm64"), "go1.24rc1");
  });

  it("checks only the first segment for dots in modulePathForProject", () => {
    assert.equal(modulePathForProject("foo/bar.baz"), "example.com/foo/bar.baz");
    assert.equal(modulePathForProject("github.com/acme/app"), "github.com/acme/app");
  });

  it("plans Go module merges and catches module version conflicts", () => {
    const basePlan = getManifestAdapter("go").planMerges({
      projectName: "demo",
      templateId: "stdlib-api",
      recipeIds: ["postgres"],
    });
    assert.ok(basePlan.addedDependencies.includes("github.com/jackc/pgx/v5"));
    assert.equal(basePlan.conflicts.length, 0);

    registerRecipe({
      id: "test-go-conflict-left",
      name: "Left",
      category: "orm",
      supportedScopes: ["server"],
      ecosystem: "go",
      manifest: { ecosystem: "go", goModules: { "example.com/mod": "v1.0.0" } },
    });
    registerRecipe({
      id: "test-go-conflict-right",
      name: "Right",
      category: "utils",
      supportedScopes: ["server"],
      ecosystem: "go",
      manifest: { ecosystem: "go", goModules: { "example.com/mod": "v2.0.0" } },
    });

    const conflictPlan = goManifestAdapter.planMerges({
      projectName: "demo",
      templateId: "stdlib-api",
      recipeIds: ["test-go-conflict-left", "test-go-conflict-right"],
    });
    assert.equal(conflictPlan.conflicts.length, 1);
    assert.equal(conflictPlan.conflicts[0]?.key, "example.com/mod");
  });

  it("parses tabbed/quoted/commented go.mod module lines strictly in validateGoOutput", () => {
    const dir = withTempDir();
    fs.writeFileSync(
      path.join(dir, "go.mod"),
      'module\t"example.com/demo-extra" // comment\n\ngo 1.24\n',
    );
    const mismatch = validateGoOutput(dir, {
      projectName: "demo",
      templateId: "stdlib-api",
      recipeIds: [],
    });
    assert.ok(mismatch.some((msg) => msg.includes("expected 'example.com/demo'")));

    fs.writeFileSync(
      path.join(dir, "go.mod"),
      'module\t"example.com/demo" // comment\n\ngo 1.24\n',
    );
    const missingMod = validateGoOutput(dir, {
      projectName: "demo",
      templateId: "stdlib-api",
      recipeIds: ["postgres"],
    });
    assert.ok(missingMod.some((msg) => msg.includes("github.com/jackc/pgx/v5")));
  });
});

describe("Python and Node toolchain detectors", () => {
  it("reports missing, timeout, and incompatible Python toolchains asynchronously", async () => {
    const missing = await detectPythonEnvironment({
      resolveExecutable: () => undefined,
    });
    assert.equal(missing.status, "missing");

    const timedOut = await detectPythonEnvironment({
      resolveExecutable: (name) => `/usr/bin/${name}`,
      runCommand: async () => ({ exitCode: 1, stdout: "", stderr: "", timedOut: true }),
    });
    assert.equal(timedOut.status, "error");
    assert.match(timedOut.message, /timed out/i);

    const incompatible = await detectPythonEnvironment({
      minimumVersion: "3.13.0",
      resolveExecutable: (name) => `/usr/bin/${name}`,
      runCommand: async (file) => ({
        exitCode: 0,
        stdout: file.endsWith("uv") ? "uv 0.5.0\n" : "Python 3.12.1\n",
        stderr: "",
        timedOut: false,
      }),
    });
    assert.equal(incompatible.status, "incompatible");
  });

  it("validates Node major.minor.patch against engines.node", () => {
    assert.equal(
      detectNodeEnvironment({ currentVersion: "v22.12.0", minimumVersion: ">=22.12.0" }).status,
      "ready",
    );
    assert.equal(
      detectNodeEnvironment({ currentVersion: "v22.11.9", minimumVersion: ">=22.12.0" }).status,
      "incompatible",
    );
  });
});

describe("Node cross-field conflicts and cross-ecosystem name rules", () => {
  it("detects cross-field dependencies vs devDependencies conflicts", () => {
    registerRecipe({
      id: "test-node-dep",
      name: "Dep",
      category: "utils",
      supportedScopes: "all",
      manifest: {
        ecosystem: "node",
        packages: { zod: "^3.23.0" },
        devDependencies: {},
        scripts: {},
      },
    });
    registerRecipe({
      id: "test-node-devdep",
      name: "DevDep",
      category: "linter",
      supportedScopes: "all",
      manifest: {
        ecosystem: "node",
        packages: {},
        devDependencies: { zod: "^4.0.0" },
        scripts: {},
      },
    });

    const plan = planPackageMerges({
      projectName: "demo",
      templateId: "vite-react",
      recipeIds: ["test-node-dep", "test-node-devdep"],
    });
    assert.equal(plan.conflicts.length, 1);
    assert.equal(plan.conflicts[0]?.key, "zod");
  });

  it("rejects Windows reserved names and invalid segments across all 3 ecosystems", () => {
    for (const bad of ["con", "nul", "com1", "lpt9", "aux.txt"]) {
      assert.equal(isValidNpmPackageName(bad), false, `node should reject ${bad}`);
      assert.equal(isValidGoProjectName(bad), false, `go should reject ${bad}`);
      assert.equal(isValidPythonProjectName(bad), false, `python should reject ${bad}`);
    }

    assert.equal(isValidNpmPackageName("@my*scope/app"), false);
    assert.equal(isValidNpmPackageName("my-app."), false);
    assert.equal(isValidGoProjectName("foo/vendor"), false);
    assert.equal(isValidGoProjectName("foo/testdata"), false);
    assert.equal(isValidGoProjectName("foo/con"), false);
    assert.equal(isValidPythonProjectName("tests"), false);
    assert.equal(isValidPythonProjectName("pip"), false);
    assert.equal(isValidPythonProjectName("my_api"), true);
  });

  it("wires Hono ORM container without duplicating the return statement", async () => {
    const dir = withTempDir();
    const out = await scaffoldProject(
      { projectName: "hono-drizzle", templateId: "hono", recipeIds: ["drizzle-orm"] },
      dir,
    );
    const container = fs.readFileSync(path.join(out, "src/bootstrap/container.ts"), "utf-8");
    const returnMatches = container.match(/\n {2}return \{/g) ?? [];
    assert.equal(returnMatches.length, 1, `expected single return {, got:\n${container}`);
  });
});
