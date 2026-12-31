import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";

import { auditSkillDirectory } from "@zealakit/core/internal";

const REPO_ROOT = path.resolve(import.meta.dirname, "../..");
const CLI_ENTRY = path.join(REPO_ROOT, "packages/cli/src/index.ts");
const TSX_BIN = path.join(REPO_ROOT, "node_modules/.bin/tsx");

describe("Plan 06: Decoupled Thin Agent Plugins & Auditable install.sh", () => {
  it("ships zero-duplication thin plugins passing external security audit", () => {
    const claudePlugin = JSON.parse(
      fs.readFileSync(
        path.join(REPO_ROOT, "plugins/claude-code/.claude-plugin/plugin.json"),
        "utf-8",
      ),
    ) as { version: string; updatePolicy: string; commands: string[] };
    assert.equal(claudePlugin.version, "1.0.0");
    assert.equal(claudePlugin.updatePolicy, "notify");
    assert.equal(claudePlugin.commands.length, 20);
    for (const cmdPath of claudePlugin.commands) {
      assert.ok(cmdPath.startsWith("./commands/"), `Expected local plugin command: ${cmdPath}`);
      assert.ok(
        fs.existsSync(path.join(REPO_ROOT, "plugins/claude-code", cmdPath)),
        `Missing plugin command file: ${cmdPath}`,
      );
    }
    for (const cmdPath of claudePlugin.commands) {
      const file = path.basename(cmdPath);
      if (!file.startsWith("zlk-")) continue;
      const alias = file.slice("zlk-".length);
      const original = fs.readFileSync(
        path.join(REPO_ROOT, "plugins/claude-code", cmdPath),
        "utf-8",
      );
      const aliased = fs.readFileSync(
        path.join(REPO_ROOT, "plugins/claude-code/commands", alias),
        "utf-8",
      );
      assert.equal(
        aliased,
        original.replace(`name: ${file.slice(0, -3)}`, `name: ${alias.slice(0, -3)}`),
        `Claude alias ${alias} must match ${file} except for the command name`,
      );
    }

    for (const host of ["claude-code", "gemini", "grok", "deepseek"]) {
      const hostDir = path.join(REPO_ROOT, "plugins", host);
      assert.equal(fs.existsSync(path.join(hostDir, "templates")), false);
      assert.equal(fs.existsSync(path.join(hostDir, "recipes")), false);
      const audit = auditSkillDirectory(hostDir);
      assert.equal(audit.verdict, "pass", `Audit failed for plugins/${host}`);
      assert.equal(audit.findings.length, 0, JSON.stringify(audit.findings));
    }
    assert.equal(fs.existsSync(path.join(REPO_ROOT, "plugins/cursor")), false);
    assert.equal(fs.existsSync(path.join(REPO_ROOT, "plugins/zed")), false);

    for (const host of ["gemini", "grok", "deepseek"]) {
      const manifest = JSON.parse(
        fs.readFileSync(path.join(REPO_ROOT, "plugins", host, "plugin.json"), "utf-8"),
      ) as {
        harness: string;
        version: string;
        protocolCheck: string;
        commands: string[];
      };
      assert.equal(manifest.harness, host);
      assert.equal(manifest.version, "1.0.0");
      assert.equal(manifest.protocolCheck, "zealakit info --protocol --json");
      assert.equal(manifest.commands.length, 10);
    }

    const claudeReadme = fs.readFileSync(
      path.join(REPO_ROOT, "plugins/claude-code/README.md"),
      "utf-8",
    );
    assert.match(claudeReadme, /\/reload-plugins/);
  });

  it("validates scripts/install.sh syntax, --dry-run, --help, and zero curl|sh in skills", () => {
    const installSh = path.join(REPO_ROOT, "scripts/install.sh");
    const syntax = spawnSync("sh", ["-n", installSh], { encoding: "utf-8" });
    assert.equal(syntax.status, 0, syntax.stderr);

    const scriptBody = fs.readFileSync(installSh, "utf-8");
    assert.match(scriptBody, /main "\$@"/);
    assert.equal(/curl\s[^|\n]*\|\s*(?:sh|bash)/i.test(scriptBody), false);

    const help = spawnSync("sh", [installSh, "--help"], { encoding: "utf-8" });
    assert.equal(help.status, 0, help.stderr);
    for (const flag of [
      "--dry-run",
      "--yes",
      "--with-coding",
      "--with-uxui",
      "--with-multimedia",
      "--with-3d",
      "--with-plugin",
    ]) {
      assert.ok(help.stdout.includes(flag), `Missing flag ${flag} in --help`);
    }

    const fakeHome = fs.mkdtempSync(path.join(os.tmpdir(), "zealakit-harness-home-"));
    try {
      for (const dir of [".claude", ".gemini", ".grok", ".dsh"]) {
        fs.mkdirSync(path.join(fakeHome, dir), { recursive: true });
      }
      const dry = spawnSync("sh", [installSh, "--dry-run", "--with-coding"], {
        encoding: "utf-8",
        env: { ...process.env, HOME: fakeHome },
      });
      assert.equal(dry.status, 0, dry.stderr);
      assert.match(dry.stdout, /\[dry-run\]/);
      assert.match(dry.stdout, /@zealakit\/zlk-pack-coding/);
      for (const harness of ["claude-code", "gemini", "grok", "deepseek"]) {
        assert.ok(dry.stdout.includes(harness), `Missing harness ${harness} in ${dry.stdout}`);
      }
    } finally {
      fs.rmSync(fakeHome, { recursive: true, force: true });
    }

    const nonTty = spawnSync("sh", [installSh], { input: "", encoding: "utf-8" });
    assert.equal(
      nonTty.status,
      2,
      `Expected non-TTY install without --yes to exit 2: ${nonTty.stderr}`,
    );

    const psNote = fs.readFileSync(path.join(REPO_ROOT, "scripts/install.ps1.md"), "utf-8");
    assert.match(psNote, /Get-FileHash/);
    assert.equal(/irm\s[^|\n]*\|\s*iex/i.test(psNote), false);
  });

  it("runs cross-platform zealakit setup --dry-run --json without mutations", () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "zealakit-setup-test-"));
    try {
      const res = spawnSync(TSX_BIN, [CLI_ENTRY, "setup", "--dry-run", "--json"], {
        cwd: tmp,
        encoding: "utf-8",
        env: { ...process.env, HOME: tmp, XDG_CONFIG_HOME: path.join(tmp, ".cfg") },
      });
      assert.equal(res.status, 0, res.stderr);
      const parsed = JSON.parse(res.stdout) as {
        ok: boolean;
        dryRun: boolean;
        satellites: unknown[];
      };
      assert.equal(parsed.ok, true);
      assert.equal(parsed.dryRun, true);
      assert.equal(parsed.satellites.length, 4);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});
