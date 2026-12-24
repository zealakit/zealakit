import "../register.js";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { after, describe, it } from "node:test";

import { PACKAGE_ROOT } from "@zealakit/core/internal";

import { noColorEnv } from "../helpers/env.js";
import { validateJsonSchema } from "../helpers/json-schema.js";

/**
 * Stability contract: every machine-readable output validates against the
 * JSON Schema shipped in `schema/`. A failure here is a contract change and
 * needs a CHANGELOG "Breaking" note (docs/stability.md).
 */

const require = createRequire(path.join(PACKAGE_ROOT, "package.json"));
const TSX_LOADER = require.resolve("tsx");
const CLI_ENTRY = path.join(PACKAGE_ROOT, "packages/cli/src/index.ts");

const workRoot = fs.mkdtempSync(path.join(os.tmpdir(), "zealakit-contract-"));
after(() => fs.rmSync(workRoot, { recursive: true, force: true }));
let counter = 0;

function schema(name: string) {
  return JSON.parse(
    fs.readFileSync(path.join(PACKAGE_ROOT, "schema", `${name}.schema.json`), "utf-8"),
  );
}

function run(args: string[], options: { cwd?: string; input?: string } = {}) {
  const cwd = options.cwd ?? fs.mkdtempSync(path.join(workRoot, `case-${++counter}-`));
  const result = spawnSync(process.execPath, ["--import", TSX_LOADER, CLI_ENTRY, ...args], {
    cwd,
    encoding: "utf-8",
    env: noColorEnv(),
    input: options.input,
    timeout: 60_000,
  });
  return { cwd, status: result.status, stdout: result.stdout ?? "", stderr: result.stderr ?? "" };
}

function expectValid(name: string, value: unknown): void {
  assert.deepEqual(validateJsonSchema(value, schema(name)), [], `${name} schema`);
}

describe("JSON output contracts", () => {
  it("info --json", () => {
    expectValid("info", JSON.parse(run(["info", "--json"]).stdout));
  });

  it("doctor --json (plain, Node, Go, Python, and stack workspace)", () => {
    expectValid("doctor", JSON.parse(run(["doctor", "--json"]).stdout));

    for (const [name, template, recipes] of [
      ["contract-node", "vite-react", "biome"],
      ["contract-go", "stdlib-api", "postgres"],
      ["contract-py", "fastapi-api", "sqlalchemy"],
    ] as const) {
      const created = run(["create", name, "-t", template, "-w", recipes, "-y"]);
      assert.equal(created.status, 0, created.stderr);
      const project = path.join(created.cwd, name);
      const inProject = JSON.parse(run(["doctor", "--json", "--cwd", project]).stdout);
      assert.ok(inProject.project, `expected project checks for ${template}`);
      expectValid("doctor", inProject);
    }

    const stackCreated = run([
      "create",
      "contract-stack",
      "--stack",
      "web=vite-react,api=hono",
      "-y",
    ]);
    assert.equal(stackCreated.status, 0, stackCreated.stderr);
    const stackRoot = path.join(stackCreated.cwd, "contract-stack");
    const inStack = JSON.parse(run(["doctor", "--json", "--cwd", stackRoot]).stdout);
    assert.ok(inStack.stack, "expected stack member checks");
    expectValid("doctor", inStack);
  });

  it("create --json success, failure and dry-run", () => {
    const ok = run(["create", "a", "-t", "vite-react", "-w", "biome", "-y", "--json"]);
    expectValid("create-result", JSON.parse(ok.stdout));
    const bad = run(["create", "a", "-t", "vite-react", "-w", "biome,eslint", "-y", "--json"]);
    assert.equal(bad.status, 3);
    expectValid("create-result", JSON.parse(bad.stdout));
    const dry = run(["create", "a", "-t", "vite-react", "--dry-run", "--json"]);
    expectValid("create-plan", JSON.parse(dry.stdout));
  });

  it("add --json (dry-run, applied, failure)", () => {
    const created = run(["create", "p", "-t", "vite-react", "-y"]);
    const project = path.join(created.cwd, "p");
    expectValid(
      "add-result",
      JSON.parse(run(["add", "zustand", "--dry-run", "--json"], { cwd: project }).stdout),
    );
    expectValid(
      "add-result",
      JSON.parse(run(["add", "zustand", "-y", "--force", "--json"], { cwd: project }).stdout),
    );
    const bad = run(["add", "nope", "-y", "--json"], { cwd: project });
    expectValid("add-result", JSON.parse(bad.stdout));
  });

  it("outdated --json", () => {
    const nodeCreated = run(["create", "o-node", "-t", "vite-react", "-w", "biome,zustand", "-y"]);
    const nodeProject = path.join(nodeCreated.cwd, "o-node");
    const pkgPath = path.join(nodeProject, "package.json");
    const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf-8")) as {
      dependencies: Record<string, string>;
      devDependencies: Record<string, string>;
    };
    pkg.dependencies.zustand = "^1.0.0";
    pkg.devDependencies["@biomejs/biome"] = "^1.0.0";
    fs.writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`);
    const nodeOutdated = JSON.parse(run(["outdated", "--json"], { cwd: nodeProject }).stdout);
    assert.ok(nodeOutdated.entries.length >= 2);
    expectValid("outdated", nodeOutdated);

    const goCreated = run(["create", "o-go", "-t", "stdlib-api", "-w", "postgres", "-y"]);
    const goProject = path.join(goCreated.cwd, "o-go");
    const goModPath = path.join(goProject, "go.mod");
    fs.writeFileSync(
      goModPath,
      fs.readFileSync(goModPath, "utf-8").replace(/v\d+\.\d+\.\d+/, "v0.0.1"),
    );
    const goOutdated = JSON.parse(run(["outdated", "--json"], { cwd: goProject }).stdout);
    assert.ok(goOutdated.entries.length >= 1);
    expectValid("outdated", goOutdated);

    const pyCreated = run([
      "create",
      "o-py",
      "-t",
      "fastapi-api",
      "-w",
      "sqlalchemy,alembic",
      "-y",
    ]);
    const pyProject = path.join(pyCreated.cwd, "o-py");
    const pyProjPath = path.join(pyProject, "pyproject.toml");
    fs.writeFileSync(
      pyProjPath,
      fs
        .readFileSync(pyProjPath, "utf-8")
        .replace(/sqlalchemy>=[^"]+/, "sqlalchemy>=0.1.0")
        .replace(/pytest>=[^"]+/, "pytest>=0.1.0"),
    );
    const pyOutdated = JSON.parse(run(["outdated", "--json"], { cwd: pyProject }).stdout);
    assert.ok(pyOutdated.entries.length >= 1);
    expectValid("outdated", pyOutdated);

    const missing = run(["outdated", "--json"]);
    assert.equal(missing.status, 3);
    expectValid("outdated", JSON.parse(missing.stdout));
  });

  it("zealakit, zealakit-stack, stack-result, and recipe schemas", () => {
    const created = run(["create", "node-app", "-t", "vite-react", "-y"]);
    assert.equal(created.status, 0, created.stderr);
    const projectManifest = JSON.parse(
      fs.readFileSync(path.join(created.cwd, "node-app", "zealakit.json"), "utf-8"),
    );
    expectValid("zealakit", projectManifest);

    const stackDir = fs.mkdtempSync(path.join(workRoot, "stack-"));
    const stackRes = run(
      [
        "create",
        "my-stack",
        "--stack",
        "web=vite-react,api=hono",
        "-w",
        "web:biome",
        "-y",
        "--json",
      ],
      { cwd: stackDir },
    );
    assert.equal(stackRes.status, 0, stackRes.stderr);
    expectValid("stack-result", JSON.parse(stackRes.stdout));
    const stackManifest = JSON.parse(
      fs.readFileSync(path.join(stackDir, "my-stack", "zealakit.json"), "utf-8"),
    );
    expectValid("zealakit-stack", stackManifest);

    const recipeDir = fs.mkdtempSync(path.join(workRoot, "recipe-"));
    const initRes = run(["recipe", "init", "acme-widget"], { cwd: recipeDir });
    assert.equal(initRes.status, 0, initRes.stderr);
    const recipeData = JSON.parse(
      fs.readFileSync(path.join(recipeDir, "acme-widget", "recipe.json"), "utf-8"),
    );
    expectValid("recipe", recipeData);

    const pyInitRes = run(["recipe", "init", "acme-py", "--ecosystem", "python"], {
      cwd: recipeDir,
    });
    assert.equal(pyInitRes.status, 0, pyInitRes.stderr);
    const pyRecipeData = JSON.parse(
      fs.readFileSync(path.join(recipeDir, "acme-py", "recipe.json"), "utf-8"),
    );
    expectValid("recipe", pyRecipeData);
  });

  it("check --json validates Node, Go, Python, stack workspaces, and error envelopes", () => {
    const nodeApp = run(["create", "chk-node", "-t", "vite-react", "-w", "biome", "-y"]);
    assert.equal(nodeApp.status, 0, nodeApp.stderr);
    const nodeCheck = run(["check", "--json"], { cwd: path.join(nodeApp.cwd, "chk-node") });
    assert.equal(nodeCheck.status, 0, nodeCheck.stderr);
    expectValid("check", JSON.parse(nodeCheck.stdout));

    for (const [dirName, tpl] of [
      ["chk-godot", "godot"],
      ["chk-bloom", "bloom"],
    ] as const) {
      const gameApp = run(["create", dirName, "-t", tpl, "-y"]);
      assert.equal(gameApp.status, 0, gameApp.stderr);
      const gameCheck = run(["check", "--json"], { cwd: path.join(gameApp.cwd, dirName) });
      assert.equal(gameCheck.status, 0, gameCheck.stderr);
      expectValid("check", JSON.parse(gameCheck.stdout));

      const l10nRel = tpl === "godot" ? "game/locales/l10n.json" : "locales/l10n.json";
      const l10nData = JSON.parse(
        fs.readFileSync(path.join(gameApp.cwd, dirName, l10nRel), "utf-8"),
      );
      expectValid("game-l10n", l10nData);
    }
    expectValid("check", JSON.parse(nodeCheck.stdout));

    const goApp = run(["create", "chk-go", "-t", "stdlib-api", "-y"]);
    assert.equal(goApp.status, 0, goApp.stderr);
    const goCheck = run(["check", "--json"], { cwd: path.join(goApp.cwd, "chk-go") });
    assert.equal(goCheck.status, 0, goCheck.stderr);
    expectValid("check", JSON.parse(goCheck.stdout));

    const pyApp = run(["create", "chk-py", "-t", "fastapi-api", "-y"]);
    assert.equal(pyApp.status, 0, pyApp.stderr);
    const pyCheck = run(["check", "--json"], { cwd: path.join(pyApp.cwd, "chk-py") });
    assert.equal(pyCheck.status, 0, pyCheck.stderr);
    expectValid("check", JSON.parse(pyCheck.stdout));

    const stackDir = fs.mkdtempSync(path.join(workRoot, "chk-stack-"));
    const stackCreate = run(["create", "s-app", "--stack", "web=vite-react,api=hono", "-y"], {
      cwd: stackDir,
    });
    assert.equal(stackCreate.status, 0, stackCreate.stderr);
    const stackCheck = run(["check", "--json"], { cwd: path.join(stackDir, "s-app") });
    assert.equal(stackCheck.status, 0, stackCheck.stderr);
    expectValid("check", JSON.parse(stackCheck.stdout));

    const badAppFlag = run(["check", "--app", "web", "--json"]);
    assert.equal(badAppFlag.status, 2);
    expectValid("check", JSON.parse(badAppFlag.stdout));

    const missingManifest = run(["check", "--json"]);
    assert.equal(missingManifest.status, 3);
    expectValid("check", JSON.parse(missingManifest.stdout));
  });
});
