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

import { createMcpServer, resolveInsideRoot, serveMcp } from "../../internal/mcp/src/server.js";
import { noColorEnv } from "../helpers/env.js";

const require = createRequire(path.join(PACKAGE_ROOT, "package.json"));
const TSX_LOADER = require.resolve("tsx");
const CLI_ENTRY = path.join(PACKAGE_ROOT, "packages/cli/src/index.ts");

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
      "audit_skills",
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

    const planEnv = (
      await call(server, "plan", {
        projectName: "p",
        templateId: "vite-react",
        recipeIds: ["biome"],
      })
    ).json();
    assert.deepEqual(planEnv.data.blockers, []);
    assert.deepEqual(fs.readdirSync(root), []);
  });

  it("create needs confirm: true and planToken, refuses non-empty targets, and stays inside the root", async () => {
    const root = newRoot();
    const server = createMcpServer({ root, version: "t" });
    const args = { projectName: "app", templateId: "vite-react", recipeIds: ["biome"] };

    const unconfirmed = await call(server, "create", args);
    assert.equal(unconfirmed.isError, true);
    assert.match(unconfirmed.text, /Missing required argument 'confirm'/);
    assert.equal(fs.existsSync(path.join(root, "app")), false);

    const planned = (await call(server, "plan", args)).json();
    const created = await call(server, "create", {
      ...args,
      confirm: true,
      planToken: planned.data.planToken,
    });
    assert.equal(created.isError, false, created.text);
    assert.equal(created.json().outputDirectory, "app");
    assert.ok(fs.existsSync(path.join(root, "app/zealakit.json")));

    assert.equal(
      (
        await call(server, "create", {
          ...args,
          confirm: true,
          planToken: planned.data.planToken,
        })
      ).isError,
      true,
    );
    assert.match(
      (
        await call(server, "create", {
          ...args,
          projectName: "../escape",
          confirm: true,
          planToken: planned.data.planToken,
        })
      ).text,
      /outside the allowed root/,
    );
    assert.equal(fs.existsSync(path.join(root, "..", "escape")), false);
  });

  it("add is a dry run by default and applies only with dryRun: false and planToken", async () => {
    const root = newRoot();
    const server = createMcpServer({ root, version: "t" });
    const planCreate = (
      await call(server, "plan", { projectName: "app", templateId: "vite-react" })
    ).json();
    await call(server, "create", {
      projectName: "app",
      templateId: "vite-react",
      confirm: true,
      planToken: planCreate.data.planToken,
    });

    const dryEnv = (
      await call(server, "add", { projectDir: "app", recipeIds: ["zustand"] })
    ).json();
    const dry = dryEnv.data;
    assert.equal(dry.applied, false);
    assert.ok(
      dry.changes.some(
        (change: { path: string }) => change.path === "src/stores/something.store.ts",
      ),
    );
    assert.equal(fs.existsSync(path.join(root, "app/src/stores")), false);

    const appliedEnv = (
      await call(server, "add", {
        projectDir: "app",
        recipeIds: ["zustand"],
        dryRun: false,
        planToken: dry.planToken,
      })
    ).json();
    assert.equal(appliedEnv.data.applied, true);
    assert.ok(fs.existsSync(path.join(root, "app/src/stores/something.store.ts")));

    const report = (await call(server, "doctor", { projectDir: "app" })).json().data;
    assert.equal(report.isZealakitProject, true);
    assert.deepEqual(
      (await call(server, "outdated", { projectDir: "app" })).json().data.blockers,
      [],
    );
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

    const rejected = await call(server, "list_templates", {
      ecosystem: "go",
      injectedExtraKey: "must-be-rejected",
    });
    assert.equal(rejected.isError, true);
    assert.match(rejected.text, /Unknown argument/);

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
    const createPlan = (
      await call(server, "plan", {
        projectName: "app",
        templateId: "vite-react",
        recipeIds: ["zustand"],
      })
    ).json();
    await call(server, "create", {
      projectName: "app",
      templateId: "vite-react",
      recipeIds: ["zustand"],
      confirm: true,
      planToken: createPlan.data.planToken,
    });

    fs.rmSync(path.join(root, "app", ".cursor"), { recursive: true, force: true });
    const strictCheck = (await call(server, "check", { projectDir: "app", strict: true })).json()
      .data;
    assert.equal(strictCheck.schemaVersion, 1);
    assert.equal(strictCheck.ok, false);
    assert.ok(
      strictCheck.diagnostics.some(
        (d: { code: string }) => d.code === "AGENT_CURSOR_SYMLINK_INVALID",
      ),
    );

    const fixed = (
      await call(server, "check", {
        projectDir: "app",
        strict: true,
        fix: true,
        planToken: strictCheck.planToken,
      })
    ).json().data;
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
    const planJson = planned.json().data;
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
      planToken: planJson.planToken,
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
      planToken: planJson.planToken,
    });
    assert.equal(created.isError, false, created.text);
    assert.ok(fs.existsSync(path.join(root, "shop-web/contracts/README.md")));
    assert.ok(fs.existsSync(path.join(root, "shop-api/contracts/openapi.yaml")));
  });

  it("creates monorepo inside <projectName>/ by default even when targetDir is '.' and supports inPlace: true", async () => {
    const root = newRoot();
    // Simulate an outer sandbox workspace containing an unrelated file.
    fs.writeFileSync(path.join(root, "README.sandbox.md"), "# sandbox\n");
    const server = createMcpServer({ root, version: "0.0.0-test" });

    const planned = await call(server, "plan_stack", {
      projectName: "team-todo-app",
      targetDir: ".",
      members: [
        { name: "web", templateId: "vite-react" },
        { name: "api", templateId: "hono" },
      ],
    });
    assert.equal(planned.isError, false, planned.text);
    const planJson = planned.json().data as {
      ok: boolean;
      members: Array<{ name: string; dir: string }>;
      blockers: string[];
      planToken: string;
    };
    assert.equal(planJson.ok, true);
    assert.deepEqual(planJson.blockers, []);
    assert.equal(planJson.members[0]?.dir, "apps/web");

    const created = await call(server, "create_stack", {
      projectName: "team-todo-app",
      targetDir: ".",
      members: [
        { name: "web", templateId: "vite-react" },
        { name: "api", templateId: "hono" },
      ],
      confirm: true,
      planToken: planJson.planToken,
    });
    assert.equal(created.isError, false, created.text);
    const createdJson = created.json() as { outputDirectory: string };
    assert.equal(createdJson.outputDirectory, "team-todo-app");

    // Outer root stays clean; monorepo files live inside <root>/team-todo-app/.
    assert.equal(fs.existsSync(path.join(root, "apps")), false);
    assert.equal(fs.existsSync(path.join(root, "packages")), false);
    assert.equal(fs.existsSync(path.join(root, "pnpm-workspace.yaml")), false);
    assert.equal(fs.existsSync(path.join(root, "zealakit.json")), false);

    const projectDir = path.join(root, "team-todo-app");
    assert.ok(fs.existsSync(path.join(projectDir, "apps/web/package.json")));
    assert.ok(fs.existsSync(path.join(projectDir, "apps/api/package.json")));
    assert.ok(fs.existsSync(path.join(projectDir, "packages/contracts/src/index.ts")));
    assert.ok(fs.existsSync(path.join(projectDir, "pnpm-workspace.yaml")));
    assert.ok(fs.existsSync(path.join(projectDir, "zealakit.json")));
    const rootPkg = JSON.parse(fs.readFileSync(path.join(projectDir, "package.json"), "utf-8")) as {
      scripts?: Record<string, string>;
    };
    assert.equal(rootPkg.scripts?.dev, "pnpm -r --parallel --if-present run dev");
    assert.equal(rootPkg.scripts?.typecheck, "pnpm -r --if-present run typecheck");

    // Explicit inPlace: true scaffolds directly into targetDir.
    const inPlaceDir = "in-place-workspace";
    fs.mkdirSync(path.join(root, inPlaceDir));
    const inPlacePlanned = (
      await call(server, "plan_stack", {
        projectName: "custom-monorepo",
        targetDir: inPlaceDir,
        inPlace: true,
        members: [
          { name: "web", templateId: "vite-react" },
          { name: "api", templateId: "hono" },
        ],
      })
    ).json().data as { planToken: string };
    const inPlaceCreated = await call(server, "create_stack", {
      projectName: "custom-monorepo",
      targetDir: inPlaceDir,
      inPlace: true,
      members: [
        { name: "web", templateId: "vite-react" },
        { name: "api", templateId: "hono" },
      ],
      confirm: true,
      planToken: inPlacePlanned.planToken,
    });
    assert.equal(inPlaceCreated.isError, false, inPlaceCreated.text);
    assert.ok(fs.existsSync(path.join(root, inPlaceDir, "pnpm-workspace.yaml")));
    assert.equal(fs.existsSync(path.join(root, inPlaceDir, "custom-monorepo")), false);

    // Opt-in turbo: true generates turbo.json
    const turboPlanned = await call(server, "plan_stack", {
      projectName: "turbo-app",
      turbo: true,
      members: [
        { name: "web", templateId: "vite-react" },
        { name: "api", templateId: "hono" },
      ],
    });
    assert.equal(turboPlanned.isError, false, turboPlanned.text);
    const turboPlanJson = turboPlanned.json().data as { rootFiles: string[]; planToken: string };
    assert.ok(turboPlanJson.rootFiles.includes("turbo.json"));

    const turboCreated = await call(server, "create_stack", {
      projectName: "turbo-app",
      turbo: true,
      members: [
        { name: "web", templateId: "vite-react" },
        { name: "api", templateId: "hono" },
      ],
      confirm: true,
      planToken: turboPlanJson.planToken,
    });
    assert.equal(turboCreated.isError, false, turboCreated.text);
    assert.ok(fs.existsSync(path.join(root, "turbo-app/turbo.json")));
  });

  it("blocks create_stack root self-replacement, audit_skills host path leak, and skill-ops symlink escapes on dryRun", async () => {
    const root = newRoot();
    const server = createMcpServer({ root, version: "t" });

    // create_stack when projectName matches path.basename(root) on targetDir: "." must be rejected.
    const baseName = path.basename(root);
    const selfPlan = await call(server, "plan_stack", {
      projectName: baseName,
      members: [
        { name: "web", templateId: "vite-react" },
        { name: "api", templateId: "hono" },
      ],
    });
    const selfToken = (selfPlan.json().data as { planToken: string }).planToken;
    const selfCreate = await call(server, "create_stack", {
      projectName: baseName,
      members: [
        { name: "web", templateId: "vite-react" },
        { name: "api", templateId: "hono" },
      ],
      confirm: true,
      planToken: selfToken,
    });
    assert.equal(selfCreate.isError, true);
    assert.match(selfCreate.text, /MCP root itself/);

    // audit_skills(mode: "directory") must return "." or relative path inside root without host leak.
    const skillSub = path.join(root, "skill-sub");
    fs.mkdirSync(skillSub, { recursive: true });
    fs.writeFileSync(path.join(skillSub, "SKILL.md"), "# Clean\n");
    const dirAudit = await call(server, "audit_skills", { dir: "skill-sub", mode: "directory" });
    assert.equal(dirAudit.isError, false, dirAudit.text);
    const dirAuditData = dirAudit.json().data as { targetPath: string };
    assert.equal(dirAuditData.targetPath, "skill-sub");

    // skill-ops dryRun must reject symlinked .agents/skills pointing outside root.
    const outside = newRoot();
    fs.mkdirSync(path.join(outside, "design-patterns"), { recursive: true });
    fs.writeFileSync(path.join(outside, "design-patterns", "secret.txt"), "secret\n");
    fs.mkdirSync(path.join(root, ".agents"), { recursive: true });
    fs.symlinkSync(outside, path.join(root, ".agents", "skills"));
    const drySkillAdd = await call(server, "add_skill", {
      id: "design-patterns",
      dryRun: true,
    });
    assert.equal(drySkillAdd.isError, true);
    assert.equal(drySkillAdd.text.includes("secret.txt"), false);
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
    assert.equal(messages.find((m) => m.id === 2)?.result.tools.length, 17);
  });
});
