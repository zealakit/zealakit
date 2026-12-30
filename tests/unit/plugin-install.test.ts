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

const workRoot = fs.mkdtempSync(path.join(os.tmpdir(), "zealakit-plugin-install-"));
after(() => fs.rmSync(workRoot, { recursive: true, force: true }));

function runCli(args: string[], home: string) {
  return spawnSync(process.execPath, ["--import", TSX_LOADER, CLI_ENTRY, ...args], {
    cwd: workRoot,
    encoding: "utf-8",
    env: noColorEnv({
      HOME: home,
      XDG_DATA_HOME: path.join(home, ".local", "share"),
      DSH_HOME: path.join(home, ".dsh"),
      CODEX_HOME: path.join(home, ".codex"),
    }),
    timeout: 120_000,
  });
}

describe("zealakit plugin install", () => {
  it("lists supported hosts and rejects an unknown host", () => {
    const home = fs.mkdtempSync(path.join(workRoot, "home-"));
    const listed = runCli(["plugin", "list", "--json"], home);
    assert.equal(listed.status, 0, listed.stderr);
    const payload = JSON.parse(listed.stdout) as { ok: boolean; hosts: Array<{ host: string }> };
    assert.equal(payload.ok, true);
    assert.deepEqual(
      payload.hosts.map((entry) => entry.host),
      ["claude", "codex", "dsh", "antigravity", "grok"],
    );

    const unknown = runCli(["plugin", "install", "notepad", "--json"], home);
    assert.equal(unknown.status, 2, unknown.stderr);
    const error = JSON.parse(unknown.stdout) as { ok: boolean; error: { code: string } };
    assert.equal(error.ok, false);
    assert.equal(error.error.code, "usage");
  });

  it("stages Codex command skills and short aliases without touching the real profile", () => {
    const home = fs.mkdtempSync(path.join(workRoot, "home-codex-"));
    const bin = path.join(home, "bin");
    fs.mkdirSync(bin, { recursive: true });
    fs.mkdirSync(path.join(home, ".codex"), { recursive: true });
    const codex = path.join(bin, "codex");
    fs.writeFileSync(codex, "#!/bin/sh\nexit 0\n");
    fs.chmodSync(codex, 0o755);

    const installed = spawnSync(
      process.execPath,
      ["--import", TSX_LOADER, CLI_ENTRY, "plugin", "install", "codex", "--json"],
      {
        cwd: workRoot,
        encoding: "utf-8",
        env: noColorEnv({
          HOME: home,
          XDG_DATA_HOME: path.join(home, ".local", "share"),
          CODEX_HOME: path.join(home, ".codex"),
          PATH: `${bin}${path.delimiter}${process.env.PATH ?? ""}`,
        }),
        timeout: 120_000,
      },
    );
    assert.equal(installed.status, 0, installed.stderr || installed.stdout);

    const skillsDir = path.join(
      home,
      ".local",
      "share",
      "zealakit",
      "plugins",
      "codex",
      "plugins",
      "zealakit",
      "skills",
    );
    const original = fs.readFileSync(path.join(skillsDir, "zlk-analyze", "SKILL.md"), "utf-8");
    const alias = fs.readFileSync(path.join(skillsDir, "analyze", "SKILL.md"), "utf-8");
    assert.match(original, /^name: zlk-analyze$/m);
    assert.match(alias, /^name: analyze$/m);
    assert.equal(alias, original.replace("name: zlk-analyze", "name: analyze"));
    assert.equal(fs.existsSync(path.join(skillsDir, "3d", "SKILL.md")), true);
    assert.equal(fs.existsSync(path.join(skillsDir, "zlk-3d", "SKILL.md")), true);
  });

  it("plans a Claude install without writing the host plugin", () => {
    const home = fs.mkdtempSync(path.join(workRoot, "home-"));
    fs.mkdirSync(path.join(home, ".claude"), { recursive: true });
    const planned = runCli(["plugin", "install", "claude", "--dry-run", "--json"], home);
    assert.equal(planned.status, 0, planned.stderr || planned.stdout);
    const payload = JSON.parse(planned.stdout) as {
      ok: boolean;
      dryRun: boolean;
      results: Array<{ host: string; status: string }>;
    };
    assert.equal(payload.ok, true);
    assert.equal(payload.dryRun, true);
    assert.equal(payload.results[0]?.status, "planned");
    assert.equal(fs.existsSync(path.join(home, ".local", "share", "zealakit", "plugins")), false);
  });
});
