import "../register.js";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { PassThrough } from "node:stream";
import { after, describe, it } from "node:test";

import { PACKAGE_ROOT } from "@zealakit/core/internal";

import { createMcpServer, resolveInsideRoot, serveMcp } from "../../apps/mcp/src/server.js";
import { noColorEnv } from "../helpers/env.js";

const require = createRequire(path.join(PACKAGE_ROOT, "package.json"));
const TSX_LOADER = require.resolve("tsx");
const CLI_ENTRY = path.join(PACKAGE_ROOT, "apps/cli/src/index.ts");

const workRoot = fs.mkdtempSync(path.join(os.tmpdir(), "zealakit-mcp-"));
after(() => fs.rmSync(workRoot, { recursive: true, force: true }));
let counter = 0;
const newRoot = () => fs.mkdtempSync(path.join(workRoot, `root-${++counter}-`));

async function call(server: ReturnType<typeof createMcpServer>, name: string, args: object = {}) {
  const response = (await server.handle({
    jsonrpc: "2.0",
    id: 1,
    method: "tools/call",
    params: { name, arguments: args },
  })) as { result: { isError?: boolean; content: Array<{ text: string }> } };
  const text = response.result.content[0]?.text ?? "";
  return { isError: response.result.isError === true, text, json: () => JSON.parse(text) };
}

describe("MCP protocol", () => {
  const server = createMcpServer({ root: newRoot(), version: "0.0.0-test" });

  it("initializes, lists tools and answers ping", async () => {
    const init = (await server.handle({
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: { protocolVersion: "2025-03-26" },
    })) as { result: { serverInfo: { name: string }; capabilities: object; instructions: string } };
    assert.equal(init.result.serverInfo.name, "zealakit");
    assert.ok("tools" in init.result.capabilities);
    assert.equal(init.result.instructions.includes(server.root), false);

    const list = (await server.handle({ jsonrpc: "2.0", id: 2, method: "tools/list" })) as {
      result: { tools: Array<{ name: string; annotations: { readOnlyHint: boolean } }> };
    };
    const names = list.result.tools.map((tool) => tool.name);
    assert.deepEqual(names, [
      "list_templates",
      "list_recipes",
      "plan",
      "create",
      "plan_stack",
      "create_stack",
      "add",
      "check",
      "doctor",
      "outdated",
      "list_tools",
      "tool_guide",
      "upgrade_tools",
      "list_skills",
      "add_skill",
      "upgrade_skills",
    ]);
    assert.equal(
      list.result.tools.find((tool) => tool.name === "plan")?.annotations.readOnlyHint,
      true,
    );
    assert.equal(
      list.result.tools.find((tool) => tool.name === "create")?.annotations.readOnlyHint,
      false,
    );

    assert.deepEqual(await server.handle({ jsonrpc: "2.0", id: 3, method: "ping" }), {
      jsonrpc: "2.0",
      id: 3,
      result: {},
    });
  });

  it("ignores notifications and reports unknown methods and bad requests", async () => {
    assert.equal(
      await server.handle({ jsonrpc: "2.0", method: "notifications/initialized" }),
      undefined,
    );
    const unknown = (await server.handle({ jsonrpc: "2.0", id: 9, method: "nope" })) as {
      error: { code: number };
    };
    assert.equal(unknown.error.code, -32601);
    const invalid = (await server.handle([])) as { error: { code: number } };
    assert.equal(invalid.error.code, -32600);
    const badVersion = (await server.handle({ jsonrpc: "1.0", id: 10, method: "ping" })) as {
      error: { code: number };
    };
    assert.equal(badVersion.error.code, -32600);
    const badId = (await server.handle({ jsonrpc: "2.0", id: { bad: true }, method: "ping" })) as {
      error: { code: number };
    };
    assert.equal(badId.error.code, -32600);
  });
});

describe("MCP tools", () => {
  it("lists metadata and plans without writing", async () => {
    const root = newRoot();
    const server = createMcpServer({ root, version: "t" });
    const templates = (await call(server, "list_templates", { ecosystem: "go" })).json() as Array<{
      id: string;
    }>;
    assert.ok(templates.some((template) => template.id === "stdlib-api"));
    const recipes = (await call(server, "list_recipes", { templateId: "nest" })).json() as Array<{
      id: string;
    }>;
    assert.ok(recipes.length > 0);

    const plan = (
      await call(server, "plan", {
        projectName: "p",
        templateId: "vite-react",
        recipeIds: ["biome"],
      })
    ).json();
    assert.deepEqual(plan.blockers, []);
    assert.deepEqual(fs.readdirSync(root), []);
  });

  it("create needs confirm: true, refuses non-empty targets, and stays inside the root", async () => {
    const root = newRoot();
    const server = createMcpServer({ root, version: "t" });
    const args = { projectName: "app", templateId: "vite-react", recipeIds: ["biome"] };

    const unconfirmed = await call(server, "create", args);
    assert.equal(unconfirmed.isError, true);
    assert.match(unconfirmed.text, /confirm: true/);
    assert.equal(fs.existsSync(path.join(root, "app")), false);

    const created = await call(server, "create", { ...args, confirm: true });
    assert.equal(created.isError, false, created.text);
    assert.equal(created.json().outputDirectory, "app");
    assert.ok(fs.existsSync(path.join(root, "app/zealakit.json")));

    assert.equal((await call(server, "create", { ...args, confirm: true })).isError, true);
    assert.match(
      (await call(server, "create", { ...args, projectName: "../escape", confirm: true })).text,
      /outside the allowed root/,
    );
    assert.equal(fs.existsSync(path.join(root, "..", "escape")), false);
  });

  it("add is a dry run by default and applies only with dryRun: false", async () => {
    const root = newRoot();
    const server = createMcpServer({ root, version: "t" });
    await call(server, "create", { projectName: "app", templateId: "vite-react", confirm: true });

    const dry = (await call(server, "add", { projectDir: "app", recipeIds: ["zustand"] })).json();
    assert.equal(dry.applied, false);
    assert.ok(
      dry.changes.some(
        (change: { path: string }) => change.path === "src/stores/something.store.ts",
      ),
    );
    assert.equal(fs.existsSync(path.join(root, "app/src/stores")), false);

    const applied = (
      await call(server, "add", { projectDir: "app", recipeIds: ["zustand"], dryRun: false })
    ).json();
    assert.equal(applied.applied, true);
    assert.ok(fs.existsSync(path.join(root, "app/src/stores/something.store.ts")));

    const report = (await call(server, "doctor", { projectDir: "app" })).json();
    assert.equal(report.isZealakitProject, true);
    assert.deepEqual((await call(server, "outdated", { projectDir: "app" })).json().blockers, []);
  });

  it("rejects unknown tools, absolute paths and symlinks that leave the root", async () => {
    const root = newRoot();
    const server = createMcpServer({ root, version: "t" });
    assert.equal((await call(server, "nope")).isError, true);
    assert.equal((await call(server, "doctor", { projectDir: "/etc" })).isError, true);

    const planEscape = await call(server, "plan", {
      projectName: "../../etc",
      templateId: "vite-react",
    });
    assert.equal(planEscape.isError, true);
    assert.match(planEscape.text, /outside the allowed root/);

    assert.equal(resolveInsideRoot(root, "..foo"), path.join(root, "..foo"));
    const dotDotFooPlan = await call(server, "plan", {
      projectName: "..foo",
      templateId: "vite-react",
    });
    assert.equal(dotDotFooPlan.isError, false);

    assert.throws(
      () => resolveInsideRoot(path.join(workRoot, "nonexistent-root"), "app"),
      /does not exist/,
    );

    const stripped = await call(server, "list_templates", {
      ecosystem: "go",
      injectedExtraKey: "must-be-stripped",
    });
    assert.equal(stripped.isError, false);

    const outside = newRoot();
    fs.symlinkSync(outside, path.join(root, "link"));
    assert.throws(() => resolveInsideRoot(root, "link/app"), /resolves outside/);
  });

  it("recovers stream queue after write failures and handles input errors", async () => {
    const root = newRoot();
    const input = new PassThrough();
    const output = new PassThrough();
    const written: string[] = [];
    let writes = 0;
    const origWrite = output.write.bind(output);
    output.write = ((chunk: unknown, ...rest: unknown[]) => {
      writes += 1;
      if (writes === 1) throw new Error("Simulated EPIPE");
      written.push(String(chunk));
      return (origWrite as (...args: unknown[]) => boolean)(chunk, ...rest);
    }) as typeof output.write;

    const serving = serveMcp({ root, version: "t", input, output });
    input.write(`${JSON.stringify({ jsonrpc: "2.0", id: 1, method: "ping" })}\n`);
    input.write(`${JSON.stringify({ jsonrpc: "2.0", id: 2, method: "ping" })}\n`);
    input.end();
    await serving;

    const responses = written
      .join("")
      .trim()
      .split("\n")
      .filter(Boolean)
      .map((line) => JSON.parse(line));
    assert.equal(responses.length, 1);
    assert.equal(responses[0]?.id, 2);

    const badInput = new PassThrough();
    const badOutput = new PassThrough();
    const failing = serveMcp({ root, version: "t", input: badInput, output: badOutput });
    badInput.emit("error", new Error("stream read error"));
    await failing;
  });

  it("check verifies compliance read-only and repairs safe drift with fix: true", async () => {
    const root = newRoot();
    const server = createMcpServer({ root, version: "t" });
    await call(server, "create", {
      projectName: "app",
      templateId: "vite-react",
      recipeIds: ["zustand"],
      confirm: true,
    });

    fs.rmSync(path.join(root, "app", ".cursor"), { recursive: true, force: true });
    const strictCheck = (await call(server, "check", { projectDir: "app", strict: true })).json();
    assert.equal(strictCheck.schemaVersion, 1);
    assert.equal(strictCheck.ok, false);
    assert.ok(
      strictCheck.diagnostics.some(
        (d: { code: string }) => d.code === "AGENT_CURSOR_SYMLINK_INVALID",
      ),
    );

    const fixed = (await call(server, "check", { projectDir: "app", fix: true })).json();
    assert.equal(fixed.ok, true);
    assert.ok(Array.isArray(fixed.appliedFixes));
    assert.ok(fs.lstatSync(path.join(root, "app", ".cursor")).isSymbolicLink());
  });

  it("plans and creates cross-ecosystem polyrepo stacks via plan_stack and create_stack", async () => {
    const root = newRoot();
    const server = createMcpServer({ root, version: "0.0.0-test" });

    const planned = await call(server, "plan_stack", {
      projectName: "shop",
      mode: "polyrepo",
      members: [
        { name: "web", templateId: "vite-react", recipeIds: ["zustand"] },
        { name: "api", templateId: "gin-api", recipeIds: ["postgres"] },
      ],
    });
    assert.equal(planned.isError, false, planned.text);
    const planJson = planned.json();
    assert.equal(planJson.ok, true);
    assert.equal(planJson.mode, "polyrepo");
    assert.equal(fs.existsSync(path.join(root, "shop-web")), false);

    const escaped = await call(server, "plan_stack", {
      projectName: "../outside",
      mode: "polyrepo",
      members: [
        { name: "web", templateId: "vite-react" },
        { name: "api", templateId: "gin-api" },
      ],
    });
    assert.equal(escaped.isError, true);

    const unconfirmed = await call(server, "create_stack", {
      projectName: "shop",
      mode: "polyrepo",
      members: [
        { name: "web", templateId: "vite-react" },
        { name: "api", templateId: "gin-api" },
      ],
      confirm: false,
    });
    assert.equal(unconfirmed.isError, true);

    const created = await call(server, "create_stack", {
      projectName: "shop",
      mode: "polyrepo",
      members: [
        { name: "web", templateId: "vite-react", recipeIds: ["zustand"] },
        { name: "api", templateId: "gin-api", recipeIds: ["postgres"] },
      ],
      confirm: true,
    });
    assert.equal(created.isError, false, created.text);
    assert.ok(fs.existsSync(path.join(root, "shop-web/contracts/README.md")));
    assert.ok(fs.existsSync(path.join(root, "shop-api/contracts/openapi.yaml")));
  });
});

describe("zealakit mcp over stdio", () => {
  it("speaks newline-delimited JSON-RPC and keeps stdout clean", async () => {
    const root = newRoot();
    const child = spawn(
      process.execPath,
      ["--import", TSX_LOADER, CLI_ENTRY, "mcp", "--root", root],
      {
        env: noColorEnv(),
        stdio: ["pipe", "pipe", "pipe"],
      },
    );
    const lines: string[] = [];
    let stdout = "";
    child.stdout.on("data", (chunk) => {
      stdout += String(chunk);
      const parts = stdout.split("\n");
      stdout = parts.pop() ?? "";
      lines.push(...parts.filter(Boolean));
    });
    child.stdin.write(
      `${JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: {} })}\n`,
    );
    child.stdin.write(
      `${JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" })}\n`,
    );
    child.stdin.write("not json\n");
    child.stdin.write(`${JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list" })}\n`);
    child.stdin.end();
    await new Promise<void>((resolve) => child.on("close", () => resolve()));

    const messages = lines.map((line) => JSON.parse(line));
    assert.equal(messages.length, 3);
    assert.equal(messages.find((m) => m.id === 1)?.result.serverInfo.name, "zealakit");
    assert.equal(messages.find((m) => m.id === null)?.error.code, -32700);
    assert.equal(messages.find((m) => m.id === 2)?.result.tools.length, 16);
  });
});
