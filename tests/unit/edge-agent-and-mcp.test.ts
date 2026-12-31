import "../register.js";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { PassThrough } from "node:stream";
import { after, describe, it } from "node:test";

import { checkProjectStructure, PACKAGE_ROOT, scaffoldProject } from "@zealakit/core/internal";

import { createMcpServer, serveMcp } from "../../internal/mcp/src/server.js";
import { noColorEnv } from "../helpers/env.js";
import { validateJsonSchema } from "../helpers/json-schema.js";

const require = createRequire(path.join(PACKAGE_ROOT, "package.json"));
const TSX_LOADER = require.resolve("tsx");
const CLI_ENTRY = path.join(PACKAGE_ROOT, "packages/cli/src/index.ts");

const checkSchema = JSON.parse(
  fs.readFileSync(path.join(PACKAGE_ROOT, "schema/check.schema.json"), "utf-8"),
) as Record<string, unknown>;
const doctorSchema = JSON.parse(
  fs.readFileSync(path.join(PACKAGE_ROOT, "schema/doctor.schema.json"), "utf-8"),
) as Record<string, unknown>;

const workRoot = fs.mkdtempSync(path.join(os.tmpdir(), "zealakit-edge-agent-"));
after(() => fs.rmSync(workRoot, { recursive: true, force: true }));

let counter = 0;
function freshDir(label: string): string {
  const dir = path.join(workRoot, `${label}-${++counter}`);
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function runCli(args: string[], cwd: string) {
  const home = path.join(workRoot, "home");
  return spawnSync(process.execPath, ["--import", TSX_LOADER, CLI_ENTRY, ...args], {
    cwd,
    encoding: "utf-8",
    env: noColorEnv({
      HOME: home,
      XDG_CONFIG_HOME: path.join(home, ".config"),
    }),
    stdio: ["ignore", "pipe", "pipe"],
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
  return { isError: response.result.isError === true, text };
}

describe("Domain E — Agent Support: check/doctor, CLI --json & MCP", () => {
  it("detects layout, symlink, agent-entry, dependency, script, and .env drift conforming to check/doctor schemas", async () => {
    const dir = await scaffoldProject(
      { projectName: "drift-check", templateId: "next", recipeIds: ["vitest", "better-auth"] },
      freshDir("drift-check"),
    );

    // Break multiple categories: recipe file, .cursor symlink, AGENTS.md entry, package dep + script, .env.example
    fs.rmSync(path.join(dir, "vitest.config.mts"), { force: true });
    fs.rmSync(path.join(dir, ".cursor"), { recursive: true, force: true });
    const agents = fs.readFileSync(path.join(dir, "AGENTS.md"), "utf-8");
    fs.writeFileSync(path.join(dir, "AGENTS.md"), agents.replace(/^.*vitest.*$\n?/im, ""));

    const pkgPath = path.join(dir, "package.json");
    const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf-8")) as {
      dependencies: Record<string, string>;
      scripts: Record<string, string>;
    };
    delete pkg.dependencies["better-auth"];
    delete pkg.scripts.test;
    fs.writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`);

    const envExamplePath = path.join(dir, ".env.example");
    if (fs.existsSync(envExamplePath)) {
      fs.writeFileSync(envExamplePath, "# cleared\n");
    }

    const report = checkProjectStructure(dir, { strict: true });
    assert.equal(report.ok, false);
    assert.deepEqual(validateJsonSchema(report, checkSchema), []);

    const codes = new Set(report.diagnostics.map((d) => d.code));
    assert.ok(codes.has("LAYOUT_RECIPE_FILE_MISSING"));
    assert.ok(codes.has("AGENT_CURSOR_SYMLINK_INVALID"));
    assert.ok(codes.has("AGENT_ENTRY_MISSING"));
    assert.ok(codes.has("DEP_PACKAGE_MISSING"));
    assert.ok(codes.has("DEP_SCRIPT_MISSING"));

    for (const diag of report.diagnostics) {
      assert.ok(diag.code.length > 0);
      assert.ok(["error", "warn", "info"].includes(diag.severity));
      assert.ok(diag.rule.length > 0);
      assert.ok(diag.message.length > 0);
      assert.ok(typeof diag.fixHint === "string" && diag.fixHint.length > 0);
    }

    const cliCheck = runCli(["check", "--json", "--strict"], dir);
    assert.equal(cliCheck.status, 3);
    assert.equal(cliCheck.stderr, "");
    assert.deepEqual(validateJsonSchema(JSON.parse(cliCheck.stdout), checkSchema), []);

    const cliDoctor = runCli(["doctor", "--json", "--cwd", dir], dir);
    assert.equal(cliDoctor.status, 3, cliDoctor.stderr);
    assert.equal(cliDoctor.stderr, "");
    assert.deepEqual(validateJsonSchema(JSON.parse(cliDoctor.stdout), doctorSchema), []);
  });

  it("maintains strict --json stdout/stderr purity on early usage, validation, stack, and unreadable config errors", () => {
    const dir = freshDir("json-purity");
    fs.mkdirSync(path.join(dir, "zealakit.config.json")); // EISDIR

    const cases: Array<{ args: string[]; cwd?: string }> = [
      { args: ["create", "--json"] },
      { args: ["create", "app", "-t", "vite-react", "--json"], cwd: dir },
      { args: ["create", "app", "--stack", "web=vite-react", "-t", "hono", "-y", "--json"] },
      { args: ["recipe", "validate", "./missing-recipe", "--json"] },
      { args: ["info", "--scope", "desktop", "--json"] },
      { args: ["doctor", "--json", "--cwd", dir] },
    ];

    for (const tc of cases) {
      const res = runCli(tc.args, tc.cwd ?? freshDir("purity-cwd"));
      assert.equal(res.stderr, "", `expected empty stderr for ${tc.args.join(" ")}`);
      const parsed = JSON.parse(res.stdout) as {
        ok?: boolean;
        error?: { code: string; messages: string[] };
      };
      if (tc.args[0] !== "doctor") {
        assert.notEqual(res.status, 0);
        assert.equal(parsed.ok, false);
        assert.ok(
          parsed.error && Array.isArray(parsed.error.messages) && parsed.error.messages.length > 0,
        );
      }
    }
  });

  it("keeps serveMcp queue resilient after malformed/oversized/failing messages and enforces root + schema stripping", async () => {
    const root = freshDir("mcp-root");
    const outside = freshDir("mcp-outside");
    const server = createMcpServer({ root, version: "0.0.0-test" });

    // Dangling symlink inside root pointing outside must be rejected
    fs.symlinkSync(path.join(outside, "missing-proj"), path.join(root, "dangling-out"), "dir");

    for (const tool of ["plan", "create"] as const) {
      for (const badName of ["../escape", path.join(outside, "abs"), "dangling-out"]) {
        const res = await callMcp(server, tool, {
          projectName: badName,
          templateId: "vite-react",
          ...(tool === "create" ? { confirm: true } : {}),
        });
        assert.equal(res.isError, true, `${tool} should reject ${badName}`);
      }
    }

    for (const tool of ["add", "check", "doctor", "outdated"] as const) {
      for (const badDir of ["../escape", path.join(outside, "abs"), "dangling-out"]) {
        const res = await callMcp(server, tool, {
          projectDir: badDir,
          ...(tool === "add" ? { recipeIds: ["biome"] } : {}),
        });
        assert.equal(res.isError, true, `${tool} should reject ${badDir}`);
      }
    }

    // Extra unexpected arguments are rejected by strict additionalProperties: false schemas.
    const rejectedPlan = await callMcp(server, "plan", {
      projectName: "clean-plan",
      templateId: "vite-react",
      cwd: outside,
      unexpectedFlag: true,
    });
    assert.equal(rejectedPlan.isError, true);
    assert.match(rejectedPlan.text, /Unknown argument/);

    const cleanPlan = await callMcp(server, "plan", {
      projectName: "clean-plan",
      templateId: "vite-react",
    });
    assert.equal(cleanPlan.isError, false, cleanPlan.text);
    const planJson = JSON.parse(cleanPlan.text) as {
      untrustedDataNotice: string;
      data: { targetDir: string };
    };
    assert.equal(planJson.data.targetDir, "clean-plan");

    // serveMcp queue resilience: parse error -> oversized line -> failing tool call -> valid ping
    const input = new PassThrough();
    const output = new PassThrough();
    const lines: string[] = [];
    output.on("data", (chunk: Buffer) => {
      for (const line of chunk.toString("utf8").split("\n")) {
        if (line.trim()) lines.push(line);
      }
    });

    const running = serveMcp({ root, version: "0.0.0-test", input, output, maxLineBytes: 128 });
    input.write("{bad json\n");
    input.write(`${"x".repeat(200)}\n`);
    input.write(
      `${JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: "nope" } })}\n`,
    );
    input.write(`${JSON.stringify({ jsonrpc: "2.0", id: 3, method: "ping" })}\n`);
    input.end();
    await running;

    const responses = lines.map(
      (l) => JSON.parse(l) as { id?: number | null; error?: { code: number }; result?: unknown },
    );
    assert.equal(responses.length, 4);
    assert.equal(responses[0]?.error?.code, -32700);
    assert.equal(responses[1]?.error?.code, -32600);
    assert.deepEqual(responses[3], { jsonrpc: "2.0", id: 3, result: {} });
  });
});
