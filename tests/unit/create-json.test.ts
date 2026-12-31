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

const require = createRequire(path.join(PACKAGE_ROOT, "package.json"));
const TSX_LOADER = require.resolve("tsx");
const CLI_ENTRY = path.join(PACKAGE_ROOT, "packages/cli/src/index.ts");

const workRoot = fs.mkdtempSync(path.join(os.tmpdir(), "zealakit-create-json-test-"));
after(() => fs.rmSync(workRoot, { recursive: true, force: true }));

let counter = 0;

function caseDir(): string {
  const dir = path.join(workRoot, `case-${++counter}`);
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function parse(stdout: string): Record<string, unknown> {
  return JSON.parse(stdout) as Record<string, unknown>;
}

describe("zealakit create --json", () => {
  function run(args: string[], cwd: string = caseDir()) {
    const result = spawnSync(
      process.execPath,
      ["--import", TSX_LOADER, CLI_ENTRY, "create", ...args],
      { cwd, encoding: "utf-8", env: noColorEnv(), timeout: 60_000 },
    );
    return {
      cwd,
      status: result.status,
      stdout: result.stdout ?? "",
      stderr: result.stderr ?? "",
    };
  }

  it("requires a project name and non-interactive flags for --json on create", () => {
    const result = run(["--json"]);
    assert.equal(result.status, 2);
    assert.equal(result.stderr, "");
    const out = parse(result.stdout) as {
      ok: boolean;
      error: { code: string; messages: string[] };
    };
    assert.equal(out.ok, false);
    assert.equal(out.error.code, "usage");
    assert.match(out.error.messages[0] ?? "", /non-interactive/i);
  });

  it("prints one JSON result, writes zealakit.json, and keeps stdout clean", () => {
    const result = run(["demo", "-t", "vite-react", "-w", "biome", "-y", "--json"]);
    assert.equal(result.status, 0, result.stderr);
    const out = parse(result.stdout);
    assert.equal(out.ok, true);
    assert.equal(out.template, "vite-react");
    assert.deepEqual(out.requestedRecipes, ["biome"]);
    assert.ok(Number(out.files) > 0);
    assert.deepEqual((out.postGenerate as { install: string }).install, "skipped");
    assert.ok(fs.existsSync(path.join(result.cwd, "demo", "zealakit.json")));
  });

  it("honors --no-manifest and --git", () => {
    const result = run(["demo", "-y", "--no-manifest", "--git", "--json"]);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(fs.existsSync(path.join(result.cwd, "demo", "zealakit.json")), false);
    const git = (parse(result.stdout).postGenerate as { git: string }).git;
    if (git === "ok") {
      assert.ok(fs.existsSync(path.join(result.cwd, "demo", ".git")));
    }
  });

  it("reports validation failures as JSON with exit code 3", () => {
    const result = run(["demo", "-t", "vite-react", "-w", "biome,eslint", "-y", "--json"]);
    assert.equal(result.status, 3);
    const out = parse(result.stdout);
    assert.equal(out.ok, false);
    assert.equal((out.error as { code: string }).code, "validation");
  });

  it("prints the plan for --dry-run --json without writing", () => {
    const result = run(["demo", "-t", "vite-react", "--dry-run", "--json"]);
    assert.equal(result.status, 0, result.stderr);
    const out = parse(result.stdout);
    assert.equal(out.ok, true);
    assert.ok(Array.isArray(out.files));
    assert.equal(fs.existsSync(path.join(result.cwd, "demo")), false);
  });
});
