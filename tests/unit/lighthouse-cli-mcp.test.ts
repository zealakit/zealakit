import "../register.js";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { after, describe, it } from "node:test";

import { PACKAGE_ROOT } from "@zealakit/core/internal";

import { createMcpServer } from "../../internal/mcp/src/server.js";
import { noColorEnv } from "../helpers/env.js";

const require = createRequire(path.join(PACKAGE_ROOT, "package.json"));
const TSX_LOADER = require.resolve("tsx");
const CLI_ENTRY = path.join(PACKAGE_ROOT, "packages/cli/src/index.ts");

const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "zealakit-lh-cli-mcp-"));
after(() => fs.rmSync(tmpRoot, { recursive: true, force: true }));

function runCli(args: string[], cwd: string, envExtra: Record<string, string> = {}) {
  const res = spawnSync(process.execPath, ["--import", TSX_LOADER, CLI_ENTRY, ...args], {
    cwd,
    env: { ...noColorEnv(), ...envExtra },
    encoding: "utf-8",
  });
  return {
    status: res.status ?? 1,
    stdout: res.stdout ?? "",
    stderr: res.stderr ?? "",
  };
}

async function callMcp(
  server: ReturnType<typeof createMcpServer>,
  name: string,
  args: object = {},
) {
  const response = (await server.handle({
    jsonrpc: "2.0",
    id: 1,
    method: "tools/call",
    params: { name, arguments: args },
  })) as { result: { isError?: boolean; content: Array<{ text: string }> } };
  const text = response.result.content[0]?.text ?? "";
  return { isError: response.result.isError === true, text, json: () => JSON.parse(text) };
}

describe("Lighthouse CLI --json & MCP integration", () => {
  it("serves tools list, tools guide, tools upgrade --offline, and skill list/add/upgrade", () => {
    const workDir = path.join(tmpRoot, "cli-proj");
    const cfgDir = path.join(tmpRoot, "cli-cfg");
    fs.mkdirSync(workDir, { recursive: true });

    const listRes = runCli(["tools", "list", "--json"], workDir, { ZEALAKIT_CONFIG_DIR: cfgDir });
    assert.equal(listRes.status, 0);
    const listJson = JSON.parse(listRes.stdout) as { ok: boolean; tools: Array<{ id: string }> };
    assert.equal(listJson.ok, true);
    assert.equal(listJson.tools.length, 4);
    assert.ok(listJson.tools.some((tool) => tool.id === "sculta"));

    const guideRes = runCli(["tools", "guide", "archify", "--json"], workDir, {
      ZEALAKIT_CONFIG_DIR: cfgDir,
    });
    assert.equal(guideRes.status, 0);
    const guideJson = JSON.parse(guideRes.stdout) as {
      ok: boolean;
      tool: { id: string; category: string; repoUrl: string };
    };
    assert.equal(guideJson.tool.id, "archify");
    assert.equal(guideJson.tool.category, "architecture");
    assert.equal(guideJson.tool.repoUrl, "https://github.com/tt-a1i/archify");

    const upgradeRes = runCli(["tools", "upgrade", "--offline", "--ttl", "7", "--json"], workDir, {
      ZEALAKIT_CONFIG_DIR: cfgDir,
    });
    assert.equal(upgradeRes.status, 0);
    const upgradeJson = JSON.parse(upgradeRes.stdout) as {
      ok: boolean;
      offlineFallback: boolean;
      policy: { ttlDays: number };
    };
    assert.equal(upgradeJson.ok, true);
    assert.equal(upgradeJson.offlineFallback, true);
    assert.equal(upgradeJson.policy.ttlDays, 7);

    const skillAddRes = runCli(
      ["skill", "add", "system-design", "--dir", workDir, "--json"],
      workDir,
    );
    assert.equal(skillAddRes.status, 0);
    const skillAddJson = JSON.parse(skillAddRes.stdout) as { ok: boolean; id: string };
    assert.equal(skillAddJson.id, "system-design");
    assert.ok(fs.existsSync(path.join(workDir, ".agents/skills/system-design/SKILL.md")));
    assert.ok(fs.existsSync(path.join(workDir, ".agents/skills/system-design/reference.md")));

    const dpAddRes = runCli(
      ["skill", "add", "design-patterns", "--dir", workDir, "--json"],
      workDir,
    );
    assert.equal(dpAddRes.status, 0);
    const dpAddJson = JSON.parse(dpAddRes.stdout) as { ok: boolean; id: string; files: string[] };
    assert.equal(dpAddJson.id, "design-patterns");
    assert.deepEqual(dpAddJson.files, [
      ".agents/skills/design-patterns/SKILL.md",
      ".agents/skills/design-patterns/reference.md",
    ]);
    assert.ok(fs.existsSync(path.join(workDir, ".agents/skills/design-patterns/SKILL.md")));
    assert.ok(fs.existsSync(path.join(workDir, ".agents/skills/design-patterns/reference.md")));

    const dpUpgradeRes = runCli(
      ["skill", "upgrade", "design-patterns", "--dir", workDir, "--json"],
      workDir,
    );
    assert.equal(dpUpgradeRes.status, 0);
    const dpUpgradeJson = JSON.parse(dpUpgradeRes.stdout) as {
      ok: boolean;
      items: Array<{ id: string; status: string }>;
    };
    assert.equal(dpUpgradeJson.ok, true);
    assert.equal(dpUpgradeJson.items[0]?.id, "design-patterns");
    assert.equal(dpUpgradeJson.items[0]?.status, "up-to-date");

    const skillListRes = runCli(["skill", "list", "--dir", workDir, "--json"], workDir);
    assert.equal(skillListRes.status, 0);
    const skillListJson = JSON.parse(skillListRes.stdout) as {
      ok: boolean;
      skills: Array<{ id: string; installed: boolean }>;
    };
    assert.equal(skillListJson.skills.find((s) => s.id === "system-design")?.installed, true);
  });

  it("exposes Lighthouse tools via MCP with dryRun default and root confinement", async () => {
    const mcpRoot = path.join(tmpRoot, "mcp-root");
    fs.mkdirSync(mcpRoot, { recursive: true });
    const server = createMcpServer({ root: mcpRoot, version: "0.0.0-test" });

    const toolsRes = await callMcp(server, "list_tools", { category: "architecture" });
    assert.equal(toolsRes.isError, false);
    const tools = toolsRes.json() as Array<{ id: string }>;
    assert.deepEqual(
      tools.map((t) => t.id),
      ["archify"],
    );

    const guideRes = await callMcp(server, "tool_guide", { id: "graphify" });
    assert.equal(guideRes.isError, false);
    assert.equal((guideRes.json() as { id: string }).id, "graphify");

    const upgradeToolsRes = await callMcp(server, "upgrade_tools", {
      offline: true,
      ttlDays: 30,
    });
    assert.equal(upgradeToolsRes.isError, false);
    const upgradeEnvelope = upgradeToolsRes.json() as {
      untrustedDataNotice: string;
      data: { offlineFallback: boolean };
    };
    assert.equal(upgradeEnvelope.data.offlineFallback, true);

    // dryRun defaults to true -> does not write SKILL.md yet.
    const dryAdd = await callMcp(server, "add_skill", { id: "design-patterns" });
    assert.equal(dryAdd.isError, false);
    const dryAddJson = dryAdd.json() as { dryRun: boolean; planToken: string };
    assert.equal(dryAddJson.dryRun, true);
    assert.ok(dryAddJson.planToken);
    assert.equal(
      fs.existsSync(path.join(mcpRoot, ".agents/skills/design-patterns/SKILL.md")),
      false,
    );

    // dryRun: false -> requires planToken, installs into .agents/skills/design-patterns/ and never leaks absolute root.
    const realAdd = await callMcp(server, "add_skill", {
      id: "design-patterns",
      dryRun: false,
      planToken: dryAddJson.planToken,
    });
    assert.equal(realAdd.isError, false);
    const realAddJson = realAdd.json() as { dryRun: boolean; dir: string };
    assert.equal(realAddJson.dryRun, false);
    assert.equal(realAddJson.dir, ".");
    assert.equal(realAdd.text.includes(mcpRoot), false);
    assert.equal(
      fs.existsSync(path.join(mcpRoot, ".agents/skills/design-patterns/SKILL.md")),
      true,
    );

    // Path traversal is rejected.
    const escaped = await callMcp(server, "add_skill", {
      id: "design-patterns",
      projectDir: "../outside",
    });
    assert.equal(escaped.isError, true);
  });
});
