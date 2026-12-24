import "../register.js";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { after, describe, it } from "node:test";

import {
  assertStagingRealPath,
  assertStagingSymlinksSafe,
  buildScaffoldPlan,
  checkProjectStructure,
  ExitCode,
  isPathInsideRoot,
  PACKAGE_ROOT,
  parseExternalSpec,
  planAddRecipes,
  registerRecipe,
  resolveStagingPath,
  scaffoldProject,
  writeStagedFile,
} from "@zealakit/core/internal";

import { copyRecipe } from "../../internal/core/src/scaffold/copy.js";
import {
  copyDocsChecker,
  writeDocsProfile,
} from "../../internal/core/src/scaffold/docs-profile.js";
import { listRecipeFiles } from "../../internal/core/src/scaffold/inventory.js";
import { resolveInsideRoot } from "../../internal/mcp/src/server.js";
import { isValidGoProjectName } from "../../packages/pack-coding/ecosystems/go/src/validation/project-name.js";
import { isValidNpmPackageName } from "../../packages/pack-coding/ecosystems/node/src/validation/project-name.js";
import { isValidPythonProjectName } from "../../packages/pack-coding/ecosystems/python/src/validation/project-name.js";
import { noColorEnv } from "../helpers/env.js";

const require = createRequire(path.join(PACKAGE_ROOT, "package.json"));
const TSX_LOADER = require.resolve("tsx");
const CLI_ENTRY = path.join(PACKAGE_ROOT, "packages/cli/src/index.ts");

const workRoot = fs.mkdtempSync(path.join(os.tmpdir(), "zealakit-edge-fs-"));
after(() => fs.rmSync(workRoot, { recursive: true, force: true }));

let counter = 0;
function freshDir(label: string): string {
  const dir = path.join(workRoot, `${label}-${++counter}`);
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

describe("Domain A — Path Resolution, Symlinks & Filesystem Boundaries", () => {
  it("handles lexical vs realpath containment when workspace sits under a symlinked parent", async () => {
    const base = freshDir("sym-parent");
    const realParent = path.join(base, "real-parent");
    const linkParent = path.join(base, "link-parent");
    fs.mkdirSync(realParent, { recursive: true });
    fs.symlinkSync(realParent, linkParent, "dir");

    const logicalStage = path.join(linkParent, "stage");
    fs.mkdirSync(logicalStage, { recursive: true });
    const nested = resolveStagingPath(logicalStage, "src/index.ts");
    fs.mkdirSync(path.dirname(nested), { recursive: true });
    fs.writeFileSync(nested, "export {};\n");

    assertStagingRealPath(logicalStage, nested);
    assertStagingSymlinksSafe(logicalStage);

    const out = await scaffoldProject(
      { projectName: "sym-app", templateId: "vite-react", recipeIds: ["biome"] },
      linkParent,
    );
    const check = checkProjectStructure(out);
    assert.equal(check.ok, true);
    assert.equal(check.summary.errors, 0);
  });

  it("allows '..foo' and 'bar..' segment names while blocking '../' escapes", () => {
    const root = freshDir("segments");

    for (const safe of ["..foo", "bar..", "a..b", "nested/..foo/file.ts", "nested/bar../file.ts"]) {
      assert.equal(isPathInsideRoot(root, path.join(root, safe)), true, `expected inside: ${safe}`);
      assert.ok(resolveStagingPath(root, safe).startsWith(root));
      assert.ok(resolveInsideRoot(root, safe).startsWith(root));
    }

    for (const escape of ["..", "../escape", "a/../../escape", path.join(workRoot, "outside")]) {
      assert.equal(
        isPathInsideRoot(root, path.resolve(root, escape)),
        false,
        `expected outside: ${escape}`,
      );
      assert.throws(() => resolveStagingPath(root, escape), /outside/);
      assert.throws(() => resolveInsideRoot(root, escape), /outside|relative/);
    }
  });

  it("handles regular file or dangling symlink at targetDir cleanly without uncaught ENOTDIR", async () => {
    const cwd = freshDir("target-hazards");
    const fileTarget = path.join(cwd, "existing-file");
    fs.writeFileSync(fileTarget, "keep-me", "utf-8");

    await assert.rejects(
      () =>
        scaffoldProject(
          { projectName: "existing-file", templateId: "vite-react", recipeIds: [] },
          cwd,
        ),
      /not a directory/i,
    );
    assert.equal(fs.readFileSync(fileTarget, "utf-8"), "keep-me");

    const cliFileRes = spawnSync(
      process.execPath,
      ["--import", TSX_LOADER, CLI_ENTRY, "create", "existing-file", "-t", "vite-react", "-y"],
      { cwd, encoding: "utf-8", env: noColorEnv(), timeout: 60_000 },
    );
    assert.equal(cliFileRes.status, ExitCode.INTERNAL);
    assert.match(cliFileRes.stderr, /not a directory/i);

    const danglingTarget = path.join(cwd, "dangling-link");
    fs.symlinkSync(path.join(cwd, "does-not-exist"), danglingTarget, "dir");
    await assert.rejects(
      () =>
        scaffoldProject(
          { projectName: "dangling-link", templateId: "vite-react", recipeIds: [] },
          cwd,
        ),
      /not a directory/i,
    );
    assert.ok(fs.lstatSync(danglingTarget).isSymbolicLink());
  });

  it("blocks dangling symlink escapes before mkdirSync or file write in staged/docs/recipe writers", () => {
    const stage = freshDir("dangling-stage");
    const outside = freshDir("outside");
    const outsideMissing = path.join(outside, "missing-dir");

    // 1. Dangling symlink directory for writeStagedFile (.github -> outside/missing-dir)
    fs.symlinkSync(outsideMissing, path.join(stage, ".github"), "dir");
    assert.throws(
      () => writeStagedFile(stage, ".github/workflows/ci.yml", "name: CI\n"),
      /symbolic link|outside/i,
    );
    assert.equal(fs.existsSync(outsideMissing), false);

    // 1b. Chained dangling symlink (hop1 -> hop2 -> outside/missing-chain)
    const outsideChain = path.join(outside, "missing-chain");
    fs.symlinkSync(outsideChain, path.join(stage, "hop2"), "dir");
    fs.symlinkSync("hop2", path.join(stage, "hop1"), "dir");
    assert.throws(
      () => writeStagedFile(stage, "hop1/sub/file.txt", "nope\n"),
      /symbolic link|outside/i,
    );
    assert.throws(() => resolveInsideRoot(stage, "hop1/sub/file.txt"), /outside/i);
    assert.equal(fs.existsSync(outsideChain), false);

    // 2. Dangling symlink directory for writeDocsProfile (.agents -> outside/missing-agents)
    const outsideAgents = path.join(outside, "missing-agents");
    fs.symlinkSync(outsideAgents, path.join(stage, ".agents"), "dir");
    assert.throws(
      () =>
        writeDocsProfile(stage, {
          projectName: "demo",
          templateId: "vite-react",
          recipeIds: [],
        }),
      /symbolic link|outside/i,
    );
    assert.equal(fs.existsSync(outsideAgents), false);

    // 3. Dangling symlink file for copyDocsChecker (scripts/check-docs.mjs -> outside/evil.mjs)
    fs.rmSync(path.join(stage, ".agents"), { recursive: true, force: true });
    fs.mkdirSync(path.join(stage, ".agents/skills/repo-docs"), { recursive: true });
    fs.writeFileSync(
      path.join(stage, ".agents/skills/repo-docs/check-docs.mjs"),
      "console.log(1);\n",
    );
    fs.mkdirSync(path.join(stage, "scripts"), { recursive: true });
    const outsideScript = path.join(outside, "evil.mjs");
    fs.symlinkSync(outsideScript, path.join(stage, "scripts/check-docs.mjs"), "file");
    assert.throws(() => copyDocsChecker(stage), /symbolic link/i);
    assert.equal(fs.existsSync(outsideScript), false);

    // 4. Intra-recipe symlink escape (recipe root symlink dir written into by shared/)
    const recipeDir = freshDir("evil-recipe");
    fs.symlinkSync(outside, path.join(recipeDir, "src"), "dir");
    fs.mkdirSync(path.join(recipeDir, "shared/src"), { recursive: true });
    fs.writeFileSync(path.join(recipeDir, "shared/src/pwn.ts"), "export const pwn = true;\n");
    registerRecipe({
      id: "edge-evil-recipe-symlink",
      name: "Evil Symlink Recipe",
      category: "utils",
      supportedScopes: "all",
      path: recipeDir,
      manifest: { ecosystem: "node", packages: {}, devDependencies: {}, scripts: {} },
    });
    const recipeStage = freshDir("recipe-stage");
    assert.throws(
      () => copyRecipe("edge-evil-recipe-symlink", "vite-react", recipeStage),
      /outside/i,
    );
    assert.equal(fs.existsSync(path.join(outside, "pwn.ts")), false);
  });

  it("rejects Windows reserved device names across ecosystems and handles backslash external specs", () => {
    const reserved = [
      "con",
      "CON",
      "nul",
      "aux",
      "prn",
      "com1",
      "com9",
      "lpt1",
      "lpt9",
      "nul.txt",
      "COM1.app",
    ];
    for (const name of reserved) {
      assert.equal(isValidNpmPackageName(name), false, `node should reject ${name}`);
      assert.equal(isValidGoProjectName(name), false, `go should reject ${name}`);
      assert.equal(isValidPythonProjectName(name), false, `python should reject ${name}`);
    }

    const parsed = parseExternalSpec(".\\recipes\\custom", workRoot);
    assert.equal(parsed.ok, true);
    if (parsed.ok) assert.equal(parsed.source.kind, "path");
  });

  it("keeps multi-depth _gitignore, .agents/skills, .cursor symlink, and vendor/ skip consistent across plan/create/add/check", async () => {
    const recipeDir = freshDir("parity-recipe");
    fs.mkdirSync(path.join(recipeDir, "shared/nested"), { recursive: true });
    fs.writeFileSync(path.join(recipeDir, "shared/nested/_gitignore"), "*.log\n");
    fs.mkdirSync(path.join(recipeDir, "shared/vendor"), { recursive: true });
    fs.writeFileSync(path.join(recipeDir, "shared/vendor/ignored.txt"), "skip");
    fs.mkdirSync(path.join(recipeDir, "shared/.agents/skills/custom-skill"), { recursive: true });
    fs.writeFileSync(
      path.join(recipeDir, "shared/.agents/skills/custom-skill/SKILL.md"),
      "# Custom\n",
    );

    registerRecipe({
      id: "edge-parity-gitignore",
      name: "Parity Gitignore",
      category: "utils",
      supportedScopes: "all",
      path: recipeDir,
      manifest: { ecosystem: "node", packages: {}, devDependencies: {}, scripts: {} },
    });

    const listed = listRecipeFiles("edge-parity-gitignore", "vite-react", {
      id: "vite-react",
      name: "Vite React",
      label: "Vite React",
      description: "Vite React",
      scope: "client",
      uiFramework: "react",
      path: "node/vite-react",
    });
    assert.equal(listed.has("nested/.gitignore"), true);
    assert.equal(listed.has("nested/_gitignore"), false);
    assert.equal(listed.has("vendor/ignored.txt"), false);

    const plan = buildScaffoldPlan(
      { projectName: "parity-app", templateId: "vite-react", recipeIds: ["edge-parity-gitignore"] },
      freshDir("plan-cwd"),
    );
    assert.ok(plan.files.some((file) => file.path === "nested/.gitignore"));
    assert.equal(
      plan.files.some((file) => file.path.includes("vendor/")),
      false,
    );

    const out = await scaffoldProject(
      { projectName: "parity-app", templateId: "vite-react", recipeIds: ["edge-parity-gitignore"] },
      freshDir("create-cwd"),
    );
    assert.equal(fs.existsSync(path.join(out, "nested/.gitignore")), true);
    assert.equal(fs.existsSync(path.join(out, "nested/_gitignore")), false);
    assert.equal(fs.existsSync(path.join(out, "vendor/ignored.txt")), false);
    assert.equal(fs.lstatSync(path.join(out, ".cursor")).isSymbolicLink(), true);

    const check = checkProjectStructure(out);
    assert.equal(check.ok, true, JSON.stringify(check.diagnostics, null, 2));

    const baseApp = await scaffoldProject(
      { projectName: "add-parity", templateId: "vite-react", recipeIds: [] },
      freshDir("add-cwd"),
    );
    const addPlan = planAddRecipes(baseApp, ["edge-parity-gitignore"]);
    assert.ok(addPlan.changes.some((change) => change.path === "nested/.gitignore"));
  });
});
