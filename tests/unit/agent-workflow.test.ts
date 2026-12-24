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

const workRoot = fs.mkdtempSync(path.join(os.tmpdir(), "zealakit-agent-workflow-"));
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
  return {
    isError: response.result.isError === true,
    text,
    json: () => JSON.parse(text) as Record<string, unknown>,
  };
}

describe("AI-agent workflow end-to-end", () => {
  it("completes MCP list -> plan -> create -> check -> add -> break -> fix -> re-check loop", async () => {
    const root = fs.mkdtempSync(path.join(workRoot, "mcp-"));
    const server = createMcpServer({ root, version: "0.0.0-test" });

    const templates = await callMcp(server, "list_templates", { ecosystem: "node" });
    assert.equal(templates.isError, false);
    assert.ok(Array.isArray(templates.json()) || Array.isArray(templates.json().templates));

    const recipes = await callMcp(server, "list_recipes", { templateId: "vite-react" });
    assert.equal(recipes.isError, false);

    const planned = await callMcp(server, "plan", {
      projectName: "agent-app",
      templateId: "vite-react",
      recipeIds: ["biome"],
    });
    assert.equal(planned.isError, false, planned.text);
    const plannedData = planned.json().data as Record<string, unknown>;
    assert.deepEqual(plannedData.blockers, []);

    const created = await callMcp(server, "create", {
      projectName: "agent-app",
      templateId: "vite-react",
      recipeIds: ["biome"],
      confirm: true,
      planToken: plannedData.planToken,
    });
    assert.equal(created.isError, false, created.text);
    assert.equal(created.json().outputDirectory, "agent-app");

    const initialCheck = await callMcp(server, "check", { projectDir: "agent-app" });
    assert.equal(initialCheck.isError, false, initialCheck.text);
    const initialCheckData = initialCheck.json().data as Record<string, unknown>;
    assert.equal(initialCheckData.ok, true);
    assert.equal((initialCheckData.summary as { errors: number }).errors, 0);

    const addPreview = await callMcp(server, "add", {
      projectDir: "agent-app",
      recipeIds: ["zustand", "vitest"],
      dryRun: true,
    });
    assert.equal(addPreview.isError, false, addPreview.text);
    const addPreviewData = addPreview.json().data as Record<string, unknown>;

    const added = await callMcp(server, "add", {
      projectDir: "agent-app",
      recipeIds: ["zustand", "vitest"],
      dryRun: false,
      planToken: addPreviewData.planToken,
    });
    assert.equal(added.isError, false, added.text);
    assert.equal((added.json().data as Record<string, unknown>).applied, true);

    // Introduce drift: remove a recipe's entry from AGENTS.md and break .cursor symlink, then heal with fix: true.
    const agentsMdPath = path.join(root, "agent-app", "AGENTS.md");
    const originalAgentsMd = fs.readFileSync(agentsMdPath, "utf-8");
    const mutatedAgentsMd = originalAgentsMd.replace(/^.*vitest.*$\n?/im, "");
    assert.notEqual(
      mutatedAgentsMd,
      originalAgentsMd,
      "expected vitest entry to exist in AGENTS.md",
    );
    fs.writeFileSync(agentsMdPath, mutatedAgentsMd);
    const cursorPath = path.join(root, "agent-app", ".cursor");
    if (fs.existsSync(cursorPath)) fs.rmSync(cursorPath, { recursive: true, force: true });

    const drifted = await callMcp(server, "check", { projectDir: "agent-app", strict: true });
    const driftedData = drifted.json().data as Record<string, unknown>;
    assert.equal(driftedData.ok, false);
    assert.ok((driftedData.summary as { autoFixable: number }).autoFixable > 0);

    const fixed = await callMcp(server, "check", {
      projectDir: "agent-app",
      strict: true,
      fix: true,
      planToken: driftedData.planToken,
    });
    assert.equal(fixed.isError, false, fixed.text);
    const fixedData = fixed.json().data as Record<string, unknown>;
    assert.equal(fixedData.ok, true, fixed.text);
    assert.ok((fixedData.appliedFixes as unknown[]).length > 0);
    assert.ok(fs.lstatSync(cursorPath).isSymbolicLink());
    assert.match(fs.readFileSync(agentsMdPath, "utf-8"), /vitest/i);

    const finalCheck = await callMcp(server, "check", { projectDir: "agent-app" });
    const finalCheckData = finalCheck.json().data as Record<string, unknown>;
    assert.equal(finalCheckData.ok, true, finalCheck.text);
    assert.equal((finalCheckData.summary as { errors: number }).errors, 0);
  });

  it("completes CLI --json loop including stack create/check and clean JSON error envelopes", () => {
    const cwd = fs.mkdtempSync(path.join(workRoot, "cli-"));

    const created = runCli(
      ["create", "demo", "-t", "vite-react", "-w", "biome", "-y", "--json"],
      cwd,
    );
    assert.equal(created.status, 0, created.stdout || created.stderr);
    assert.equal(created.stderr, "");
    assert.equal(JSON.parse(created.stdout).ok, true);

    const appDir = path.join(cwd, "demo");
    const check1 = runCli(["check", "--json"], appDir);
    assert.equal(check1.status, 0, check1.stdout || check1.stderr);
    assert.equal(check1.stderr, "");
    assert.equal(JSON.parse(check1.stdout).summary.errors, 0);

    const added = runCli(["add", "zustand", "-y", "--json"], appDir);
    assert.equal(added.status, 0, added.stdout || added.stderr);
    assert.equal(added.stderr, "");
    assert.equal(JSON.parse(added.stdout).applied, true);

    const outdated = runCli(["outdated", "--json"], appDir);
    assert.equal(outdated.status, 0, outdated.stdout || outdated.stderr);
    assert.equal(outdated.stderr, "");
    assert.deepEqual(JSON.parse(outdated.stdout).blockers, []);

    const stackCreated = runCli(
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
      cwd,
    );
    assert.equal(stackCreated.status, 0, stackCreated.stdout || stackCreated.stderr);
    assert.equal(stackCreated.stderr, "");
    assert.equal(JSON.parse(stackCreated.stdout).ok, true);

    const stackCheck = runCli(["check", "--json"], path.join(cwd, "my-stack"));
    assert.equal(stackCheck.status, 0, stackCheck.stdout || stackCheck.stderr);
    assert.equal(stackCheck.stderr, "");
    assert.equal(JSON.parse(stackCheck.stdout).ok, true);

    // Stack creation in --json mode without -y must still succeed non-interactively.
    const stackNoY = runCli(
      ["create", "my-stack-noy", "--stack", "web=vite-react,api=hono", "--json"],
      cwd,
    );
    assert.equal(stackNoY.status, 0, stackNoY.stdout || stackNoY.stderr);
    assert.equal(stackNoY.stderr, "");
    assert.equal(JSON.parse(stackNoY.stdout).ok, true);

    // Structured check failure outside a project emits ProjectCheckReport on stdout with empty stderr.
    const checkMissing = runCli(["check", "--json"], cwd);
    assert.equal(checkMissing.status, 3);
    assert.equal(checkMissing.stderr, "");
    const checkMissingJson = JSON.parse(checkMissing.stdout) as {
      ok: boolean;
      diagnostics: Array<{ code: string }>;
    };
    assert.equal(checkMissingJson.ok, false);
    assert.equal(checkMissingJson.diagnostics[0]?.code, "MANIFEST_MISSING");

    // Every CLI error in --json mode must write valid ErrorEnvelope to stdout with empty stderr.
    const errorCases: Array<{ args: string[]; code: "usage" | "validation"; dir?: string }> = [
      { args: ["create", "--json"], code: "usage" },
      { args: ["create", "bad-tpl", "-t", "missing-template", "-y", "--json"], code: "validation" },
      {
        args: ["create", "bad-pm", "-t", "vite-react", "--pm", "pip", "-y", "--json"],
        code: "usage",
      },
      {
        args: ["create", "bad-stack", "--stack", "web=vite-react", "-t", "hono", "-y", "--json"],
        code: "usage",
      },
      { args: ["add", "zustand", "--pm", "bogus", "-y", "--json"], code: "usage", dir: appDir },
      {
        args: ["check", "--app", "nope", "--json"],
        code: "usage",
        dir: path.join(cwd, "my-stack"),
      },
      { args: ["outdated", "--json"], code: "validation" },
      { args: ["info", "--json", "--scope", "desktop"], code: "usage" },
      { args: ["recipe", "validate", "./does-not-exist", "--json"], code: "validation" },
    ];

    for (const tc of errorCases) {
      const res = runCli(tc.args, tc.dir ?? cwd);
      assert.notEqual(res.status, 0, `expected failure for ${tc.args.join(" ")}`);
      assert.equal(res.stderr, "", `expected empty stderr for ${tc.args.join(" ")}`);
      const parsed = JSON.parse(res.stdout) as {
        ok: boolean;
        error: { code: string; messages: string[] };
      };
      assert.equal(parsed.ok, false, tc.args.join(" "));
      assert.equal(parsed.error.code, tc.code, tc.args.join(" "));
      assert.ok(Array.isArray(parsed.error.messages) && parsed.error.messages.length > 0);
    }
  });
});
