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

const workRoot = fs.mkdtempSync(path.join(os.tmpdir(), "zealakit-skill-install-"));
after(() => fs.rmSync(workRoot, { recursive: true, force: true }));

function runCli(args: string[], cwd: string) {
  const home = path.join(workRoot, "home");
  return spawnSync(process.execPath, ["--import", TSX_LOADER, CLI_ENTRY, ...args], {
    cwd,
    encoding: "utf-8",
    env: noColorEnv({
      HOME: home,
      XDG_CONFIG_HOME: path.join(home, ".config"),
    }),
    timeout: 60_000,
  });
}

describe("zealakit skill install", () => {
  it("installs bundled consumer skill files and refuses overwrite without --force", () => {
    const projectDir = fs.mkdtempSync(path.join(workRoot, "proj-"));

    const first = runCli(["skill", "install", "--json"], projectDir);
    assert.equal(first.status, 0, first.stderr);
    assert.equal(first.stderr, "");
    const payload = JSON.parse(first.stdout) as {
      ok: boolean;
      skillDir: string;
      files: string[];
      cursorLinked: boolean;
    };
    assert.equal(payload.ok, true);
    assert.equal(payload.skillDir, ".agents/skills/zealakit");
    assert.deepEqual(payload.files, [
      ".agents/skills/zealakit/SKILL.md",
      ".agents/skills/zealakit/reference.md",
      ".agents/skills/zealakit/manifest.json",
    ]);
    assert.ok(fs.existsSync(path.join(projectDir, ".agents/skills/zealakit/SKILL.md")));
    assert.ok(fs.existsSync(path.join(projectDir, ".agents/skills/zealakit/reference.md")));
    if (payload.cursorLinked) {
      assert.ok(fs.lstatSync(path.join(projectDir, ".cursor")).isSymbolicLink());
    }

    // Re-running without --force must refuse cleanly with validation error envelope.
    const second = runCli(["skill", "install", "--json"], projectDir);
    assert.equal(second.status, 3);
    assert.equal(second.stderr, "");
    const errPayload = JSON.parse(second.stdout) as {
      ok: false;
      error: { code: string; messages: string[] };
    };
    assert.equal(errPayload.ok, false);
    assert.equal(errPayload.error.code, "validation");
    assert.match(errPayload.error.messages[0] ?? "", /already exist/i);

    // Passing --force overwrites successfully.
    fs.writeFileSync(path.join(projectDir, ".agents/skills/zealakit/SKILL.md"), "modified");
    const forced = runCli(["skill", "install", "--force", "--json"], projectDir);
    assert.equal(forced.status, 0, forced.stderr);
    assert.equal(forced.stderr, "");
    assert.equal(JSON.parse(forced.stdout).ok, true);
    assert.match(
      fs.readFileSync(path.join(projectDir, ".agents/skills/zealakit/SKILL.md"), "utf-8"),
      /name:\s*zealakit/,
    );
  });

  it("supports --dir and human output", () => {
    const callerDir = fs.mkdtempSync(path.join(workRoot, "caller-"));
    const targetDir = path.join(workRoot, "explicit-target");

    const res = runCli(["skill", "install", "--dir", targetDir], callerDir);
    assert.equal(res.status, 0, res.stderr);
    assert.match(res.stdout, /Installed Zealakit consumer skill/);
    assert.ok(fs.existsSync(path.join(targetDir, ".agents/skills/zealakit/SKILL.md")));
  });

  it("ships Step 0 pre-flight version check, dist-tag awareness, and skill refresh rules", () => {
    const projectDir = fs.mkdtempSync(path.join(workRoot, "step0-"));
    const res = runCli(["skill", "install", "--json"], projectDir);
    assert.equal(res.status, 0, res.stderr);

    const skillMd = fs.readFileSync(
      path.join(projectDir, ".agents/skills/zealakit/reference.md"),
      "utf-8",
    );
    const referenceMd = fs.readFileSync(
      path.join(projectDir, ".agents/skills/zealakit/reference.md"),
      "utf-8",
    );

    assert.match(skillMd, /## 0\. Mandatory Pre-Flight Version Check & Upgrade/);
    assert.match(skillMd, /zealakit --version/);
    assert.match(skillMd, /dist-tags --json/);
    assert.match(skillMd, /npm view zealakit version/);
    assert.match(skillMd, /offline/i);
    assert.match(skillMd, /same major/i);
    assert.match(skillMd, /zealakit skill install --force/);
    assert.match(skillMd, /major version/i);
    assert.match(skillMd, /Once per Session/);

    assert.match(referenceMd, /## Pre-Flight Version Check & Upgrade/);
    assert.match(referenceMd, /dist-tags --json/);
    assert.match(referenceMd, /MANIFEST_KIT_VERSION_AHEAD/);
  });
});
