import "../register.js";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { after, describe, it } from "node:test";

import { inspect3dModelingSupport, PACKAGE_ROOT } from "@zealakit/core/internal";

import { noColorEnv } from "../helpers/env.js";

const require = createRequire(path.join(PACKAGE_ROOT, "package.json"));
const TSX_LOADER = require.resolve("tsx");
const CLI_ENTRY = path.join(PACKAGE_ROOT, "packages/cli/src/index.ts");

const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "zealakit-modeling-support-"));
after(() => fs.rmSync(tmpRoot, { recursive: true, force: true }));

describe("3D modeling support check", () => {
  it("suggests Sculta when no 3D plugin, skill, or tool is present", () => {
    const projectDir = path.join(tmpRoot, "empty-project");
    const homeDir = path.join(tmpRoot, "empty-home");
    fs.mkdirSync(projectDir, { recursive: true });
    fs.mkdirSync(homeDir, { recursive: true });

    const report = inspect3dModelingSupport(projectDir, { homeDir, pathEnv: "" });
    assert.equal(report.present, false);
    assert.equal(report.action, "suggest-sculta");
    assert.equal(report.guideCommand, "zealakit tools guide sculta");
    assert.deepEqual(report.matches, []);
  });

  it("uses an existing 3D skill or plugin and does not suggest Sculta", () => {
    const projectDir = path.join(tmpRoot, "skill-project");
    const homeDir = path.join(tmpRoot, "skill-home");
    fs.mkdirSync(path.join(projectDir, ".agents/skills/blender"), { recursive: true });
    fs.mkdirSync(path.join(homeDir, ".claude/plugins/sculta"), { recursive: true });

    const report = inspect3dModelingSupport(projectDir, { homeDir, pathEnv: "" });
    assert.equal(report.present, true);
    assert.equal(report.action, "use-existing");
    assert.equal(report.guideCommand, null);
    assert.ok(report.matches.some((match) => match.id === "blender" && match.kind === "skill"));
    assert.ok(report.matches.some((match) => match.id === "sculta" && match.kind === "plugin"));
  });

  it("detects a 3D tool already on PATH", () => {
    const projectDir = path.join(tmpRoot, "path-project");
    const homeDir = path.join(tmpRoot, "path-home");
    const binDir = path.join(tmpRoot, "path-bin");
    fs.mkdirSync(projectDir, { recursive: true });
    fs.mkdirSync(homeDir, { recursive: true });
    fs.mkdirSync(binDir, { recursive: true });
    const blender = path.join(binDir, "blender");
    fs.writeFileSync(blender, "#!/bin/sh\n");
    fs.chmodSync(blender, 0o755);

    const report = inspect3dModelingSupport(projectDir, { homeDir, pathEnv: binDir });
    assert.equal(report.action, "use-existing");
    assert.ok(report.matches.some((match) => match.id === "blender" && match.kind === "tool"));
  });

  it("prints the check from zealakit tools check-3d --json", () => {
    const projectDir = path.join(tmpRoot, "cli-project");
    const homeDir = path.join(tmpRoot, "cli-home");
    fs.mkdirSync(projectDir, { recursive: true });
    fs.mkdirSync(homeDir, { recursive: true });

    const result = spawnSync(
      process.execPath,
      ["--import", TSX_LOADER, CLI_ENTRY, "tools", "check-3d", "--json", "--dir", projectDir],
      {
        cwd: projectDir,
        env: { ...noColorEnv(), HOME: homeDir, PATH: "" },
        encoding: "utf-8",
      },
    );
    assert.equal(result.status, 0, result.stderr);
    const json = JSON.parse(result.stdout) as {
      ok: boolean;
      action: string;
      guideCommand: string | null;
    };
    assert.equal(json.ok, true);
    assert.equal(json.action, "suggest-sculta");
    assert.equal(json.guideCommand, "zealakit tools guide sculta");
  });
});
