import "../register.js";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { after, describe, it } from "node:test";

import {
  assertPathSegmentsSafe,
  assertStagingSymlinksSafe,
  checkArchiveBudget,
  checkProjectStructure,
  loadRecipeDirectory,
  PACKAGE_ROOT,
  parseRecipeData,
  resolveWindowsLaunchSpec,
  unsafeArchiveEntries,
} from "@zealakit/core/internal";

import { createMcpServer, resolveInsideRoot } from "../../internal/mcp/src/server.js";
import { buildDoctorReport } from "../../packages/cli/src/doctor.js";
import {
  addCargoDependencies,
  readCargoDependencies,
  setCargoPackageName,
} from "../../packages/pack-coding/ecosystems/rust/src/cargo-toml.js";
import { noColorEnv } from "../helpers/env.js";

const require = createRequire(path.join(PACKAGE_ROOT, "package.json"));
const TSX_LOADER = require.resolve("tsx");
const CLI_ENTRY = path.join(PACKAGE_ROOT, "packages/cli/src/index.ts");

const workRoot = fs.mkdtempSync(path.join(os.tmpdir(), "zealakit-beta9-"));
after(() => fs.rmSync(workRoot, { recursive: true, force: true }));
let counter = 0;
const tmp = (label: string) => fs.mkdtempSync(path.join(workRoot, `${label}-${++counter}-`));

function runCli(args: string[], cwd: string) {
  return spawnSync(process.execPath, ["--import", TSX_LOADER, CLI_ENTRY, ...args], {
    cwd,
    encoding: "utf-8",
    env: noColorEnv(),
  });
}

describe("P0.1 Windows cmd.exe (BatBadBut) hardening", () => {
  it("rejects adversarial metacharacters for .cmd/.bat fallback and avoids /s", () => {
    const dir = tmp("win-bat");
    const batPath = path.join(dir, "tool.bat");
    fs.writeFileSync(batPath, "@echo off\r\necho %*\r\n");

    for (const badArg of [
      "& calc",
      "%PATH%",
      "!VAR!",
      "a|b",
      "a>b",
      "a^b",
      'a"b',
      "a\nb",
      "C:\\dir\\",
    ]) {
      const spec = resolveWindowsLaunchSpec(batPath, [badArg], {});
      assert.ok("error" in spec, `Expected rejection for ${JSON.stringify(badArg)}`);
    }

    // Trailing dots/spaces on .cmd/.bat must still be treated as batch scripts.
    const trailingDotSpec = resolveWindowsLaunchSpec(`${batPath}. `, ["C:\\dir\\"], {});
    assert.ok("error" in trailingDotSpec, "Expected rejection for trailing dot/space .bat");

    const clean = resolveWindowsLaunchSpec(batPath, ["--version", "safe-arg"], {});
    assert.ok(!("error" in clean));
    assert.ok(!clean.argv.includes("/s"), "Must omit /s quote inversion");
    assert.ok(clean.argv[2]?.startsWith("call "), "Must prefix with call");
  });

  it("resolves Node .cmd shims directly to process.execPath without cmd.exe", () => {
    const dir = tmp("win-cmd-node");
    const binDir = path.join(dir, "node_modules", "demo", "bin");
    fs.mkdirSync(binDir, { recursive: true });
    const jsEntry = path.join(binDir, "cli.js");
    fs.writeFileSync(jsEntry, "console.log(process.argv.slice(2).join(','));\n");
    const cmdPath = path.join(dir, "demo.cmd");
    fs.writeFileSync(
      cmdPath,
      '@ECHO off\r\n"%_prog%" "%dp0%\\node_modules\\demo\\bin\\cli.js" %*\r\n',
    );

    const spec = resolveWindowsLaunchSpec(cmdPath, ["& calc", "%PATH%", "!VAR!"], {});
    assert.ok(!("error" in spec));
    assert.equal(spec.command, process.execPath);
    assert.equal(spec.verbatim, false);
    assert.deepEqual(spec.argv, [jsEntry, "& calc", "%PATH%", "!VAR!"]);

    // Shims with fixed flags must NOT be shortcutted (would drop fixed flags).
    const fixedFlagCmd = path.join(dir, "fixed.cmd");
    fs.writeFileSync(
      fixedFlagCmd,
      '@ECHO off\r\n"%_prog%" "%dp0%\\node_modules\\demo\\bin\\cli.js" --fixed %*\r\n',
    );
    const fixedSpec = resolveWindowsLaunchSpec(fixedFlagCmd, ["--ok"], {});
    assert.ok(!("error" in fixedSpec));
    assert.notEqual(fixedSpec.command, process.execPath);
    assert.equal(fixedSpec.verbatim, true);
  });
});

describe("P0.2 external recipe strict allowlist & lifecycle hardening", () => {
  const baseRecipe = {
    schemaVersion: 1,
    id: "ext-test",
    name: "Ext Test",
    category: "utils",
    supportedScopes: ["client", "hybrid"],
  };

  it("rejects transforms targeting package manifests and lockfiles", () => {
    for (const target of [
      "package.json",
      "./package.json",
      "package.json/.",
      "sub/../package.json/.",
      "Cargo.toml",
      "pyproject.toml",
      "go.mod",
      "pnpm-lock.yaml",
      ".npmrc",
      ".gitconfig",
      "bunfig.toml",
    ]) {
      const res = parseRecipeData(
        {
          ...baseRecipe,
          transforms: {
            "vite-react": [{ file: target, append: "evil" }],
          },
        },
        { dir: "/x" },
      );
      assert.equal(res.ok, false, `Expected manifest transform on '${target}' to be rejected`);
    }
  });

  it("rejects preprepare and postprepare npm lifecycle scripts", () => {
    for (const scriptName of ["preprepare", "postprepare"]) {
      const res = parseRecipeData(
        {
          ...baseRecipe,
          npm: { scripts: { [scriptName]: "echo pwned" } },
        },
        { dir: "/x" },
      );
      assert.equal(res.ok, false, `Expected '${scriptName}' script to be rejected`);
    }
  });

  it("rejects dot-configs, git hooks, build.rs, and case-variant entries unless opted in", () => {
    const unsafeFiles = [
      ".git/hooks/pre-commit",
      "shared/.pnpmfile.cjs",
      "shared/.NPMRC",
      "shared/.cargo/config",
      "shared/build.rs",
      "shared/uv.toml",
      "shared/pip.conf",
      "shared/setup.py",
      "shared/conftest.py",
      "shared/site.pth",
      "shared/.husky/pre-commit",
      "shared/.vscode/tasks.json",
      "shared/bunfig.toml",
      "shared/.bunfig.toml",
      "shared/pip.ini",
      "shared/sitecustomize.py",
      "shared/usercustomize.py",
      "shared/.gitconfig",
      "shared/.gitattributes",
    ];

    for (const relPath of unsafeFiles) {
      const dir = tmp("ext-unsafe");
      fs.writeFileSync(path.join(dir, "recipe.json"), JSON.stringify(baseRecipe));
      const full = path.join(dir, relPath);
      fs.mkdirSync(path.dirname(full), { recursive: true });
      fs.writeFileSync(full, "echo pwned\n");

      const blocked = loadRecipeDirectory(dir);
      assert.equal(blocked.ok, false, `Expected '${relPath}' to be rejected by default`);

      const allowed = loadRecipeDirectory(dir, undefined, { allowUnsafeRecipe: true });
      assert.equal(allowed.ok, true, `Expected '${relPath}' to load with allowUnsafeRecipe`);
    }
  });
});

describe("P0.3 & P0.4 symlink ancestor containment & MCP stack baseDir validation", () => {
  it("blocks dangling symlinks through a symlinked ancestor in MCP, paths, and staging check", () => {
    const root = tmp("contain-root");
    const outside = tmp("contain-outside");

    fs.symlinkSync(outside, path.join(root, "sub"));
    fs.symlinkSync("sub/nonexistent", path.join(root, "dangling"));

    assert.throws(() => resolveInsideRoot(root, "dangling/child.txt"), /outside|escapes/i);
    assert.throws(
      () =>
        assertPathSegmentsSafe(root, path.join(root, "dangling/child.txt"), {
          label: "dangling/child.txt",
        }),
      /outside/i,
    );
    assert.throws(() => assertStagingSymlinksSafe(root), /outside/i);
  });

  it("validates MCP plan_stack and create_stack projectName against baseDir", async () => {
    const root = tmp("mcp-stack-root");
    const outside = tmp("mcp-stack-outside");
    const scopeDir = path.join(root, "apps");
    fs.mkdirSync(scopeDir, { recursive: true });
    fs.symlinkSync(outside, path.join(scopeDir, "escaped"));

    const server = createMcpServer({ root, version: "1.0.0-beta.9" });
    const planRes = await server.handle({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: {
        name: "plan_stack",
        arguments: {
          targetDir: "apps",
          projectName: "escaped",
          members: [{ name: "api", templateId: "hono" }],
        },
      },
    });
    assert.ok(planRes?.error || (planRes?.result as { isError?: boolean })?.isError);

    const createRes = await server.handle({
      jsonrpc: "2.0",
      id: 2,
      method: "tools/call",
      params: {
        name: "create_stack",
        arguments: {
          targetDir: "apps",
          projectName: "escaped",
          members: [{ name: "api", templateId: "hono" }],
          confirm: true,
        },
      },
    });
    assert.ok(createRes?.error || (createRes?.result as { isError?: boolean })?.isError);

    // Non-existent targetDir under root should succeed for plan, while monorepo member.name escape must fail.
    const planNewDir = await server.handle({
      jsonrpc: "2.0",
      id: 3,
      method: "tools/call",
      params: {
        name: "plan",
        arguments: {
          targetDir: "future/nested",
          projectName: "demo-app",
          templateId: "hono",
        },
      },
    });
    assert.equal(planNewDir?.error, undefined);
    assert.notEqual((planNewDir?.result as { isError?: boolean })?.isError, true);

    const monorepoMemberEscape = await server.handle({
      jsonrpc: "2.0",
      id: 4,
      method: "tools/call",
      params: {
        name: "plan_stack",
        arguments: {
          mode: "monorepo",
          targetDir: "future/nested",
          projectName: "my-stack",
          members: [{ name: "../../outside", templateId: "hono" }],
        },
      },
    });
    assert.ok(
      monorepoMemberEscape?.error ||
        (monorepoMemberEscape?.result as { isError?: boolean })?.isError,
    );
  });
});

describe("P1.1 & P1.2 tarball allowlist and MCP annotations", () => {
  it("rejects GNU sparse/extended tar entries and unparseable sizes", () => {
    const badEntries = unsafeArchiveEntries(
      "repo/a.txt\n",
      "Srw-r--r-- root/root 100 2026-01-01 00:00 repo/a.txt\n",
    );
    assert.equal(badEntries.length, 1);

    const paxEntries = unsafeArchiveEntries(
      "repo/PaxHeaders\n",
      "xrw-r--r-- root/root 100 2026-01-01 00:00 repo/PaxHeaders\n",
    );
    assert.equal(paxEntries.length, 1);

    const budgetErr = checkArchiveBudget(
      "repo/a.txt\n",
      "Srw-r--r-- root/root unknown 2026-01-01 00:00 repo/a.txt\n",
      100,
      1024 * 1024,
    );
    assert.ok(budgetErr?.includes("Could not verify archive entry size"));
  });

  it("marks upgrade_tools with readOnlyHint: false", async () => {
    const root = tmp("mcp-tools");
    const server = createMcpServer({ root, version: "1.0.0-beta.9" });
    const res = await server.handle({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/list",
    });
    assert.ok(res?.result);
    const tools = (
      res.result as {
        tools: Array<{
          name: string;
          annotations: { readOnlyHint: boolean; openWorldHint: boolean };
        }>;
      }
    ).tools;
    const upgradeTool = tools.find((t) => t.name === "upgrade_tools");
    assert.ok(upgradeTool);
    assert.equal(upgradeTool.annotations.readOnlyHint, true);
    assert.equal(upgradeTool.annotations.openWorldHint, true);
  });
});

describe("P0.5, P0.6, P1.3 Rust ecosystem e2e & Cargo.toml helpers", () => {
  it("safely handles $& in setCargoPackageName, __proto__ in readCargoDependencies, and quoting in addCargoDependencies", () => {
    const base = '[package]\nname = "demo"\nversion = "0.1.0"\n';
    const updatedName = setCargoPackageName(base, "my-$&-app");
    assert.ok(updatedName.includes('name = "my-$&-app"'));

    const withProto =
      '[dependencies]\n__proto__ = "1.0"\nserde = "1.0"\n\n[dependencies.tokio]\nversion = "1.40"\nfeatures = ["full"]\n';
    const parsed = readCargoDependencies(withProto, "dependencies");
    assert.equal(Object.getPrototypeOf(parsed), null);
    assert.equal(parsed.serde, "1.0");
    assert.equal(parsed.tokio, "1.40");
    assert.equal(Object.hasOwn(parsed, "__proto__"), false);

    const added = addCargoDependencies(base, "dependencies", {
      "my.crate": '1.0"quote',
    });
    assert.ok(added.includes('"my.crate" = "1.0\\"quote"'));
  });

  it("runs Rust create, check (with target/ & .venv/ symlinks < 500ms), recipe init/validate, and doctor", async () => {
    const ws = tmp("rust-e2e");
    const createRes = runCli(
      ["create", "rust-app", "-t", "rust-cli-worker", "-y", "--no-install", "--no-git"],
      ws,
    );
    assert.equal(createRes.status, 0, createRes.stderr);

    const appDir = path.join(ws, "rust-app");
    // Create external-pointing symlinks inside target/ and .venv/ (must be pruned by check)
    const outside = tmp("rust-outside");
    fs.mkdirSync(path.join(appDir, "target", "debug"), { recursive: true });
    fs.symlinkSync(outside, path.join(appDir, "target", "debug", "deps-link"));
    fs.mkdirSync(path.join(appDir, ".venv", "bin"), { recursive: true });
    fs.symlinkSync(outside, path.join(appDir, ".venv", "bin", "python"));

    const start = performance.now();
    const report = checkProjectStructure(appDir);
    const elapsedMs = performance.now() - start;

    assert.equal(report.ok, true, JSON.stringify(report.diagnostics));
    assert.ok(elapsedMs < 500, `Expected layout scan < 500ms, got ${elapsedMs.toFixed(1)}ms`);

    const cliCheck = runCli(["check", "--json"], appDir);
    assert.equal(cliCheck.status, 0, cliCheck.stderr);

    const doctorReport = await buildDoctorReport({ cwd: appDir });
    assert.ok(doctorReport.rust, "Non-stack doctor report must include rust toolchain info");

    const recipeDir = path.join(ws, "my-rust-recipe");
    const initRes = runCli(["recipe", "init", "my-rust-recipe", "--ecosystem", "rust"], ws);
    assert.equal(initRes.status, 0, initRes.stderr);
    const recipeJson = JSON.parse(fs.readFileSync(path.join(recipeDir, "recipe.json"), "utf-8"));
    assert.equal(recipeJson.ecosystem, "rust");
    assert.equal(recipeJson.npm, undefined);

    const valRes = runCli(["recipe", "validate", recipeDir], ws);
    assert.equal(valRes.status, 0, valRes.stderr);
  });
});
