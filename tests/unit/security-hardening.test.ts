import "../register.js";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import type { IncomingMessage, ServerResponse } from "node:http";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { PassThrough, Readable } from "node:stream";
import { after, describe, it } from "node:test";

import {
  applyAddPlan,
  checkArchiveBudget,
  type FetchLike,
  PACKAGE_ROOT,
  parseRecipeData,
  planAddRecipes,
  resolveExternalRecipe,
  scaffoldProject,
  unsafeArchiveEntries,
} from "@zealakit/core/internal";
import { goEcosystem } from "@zealakit/ecosystem-go";
import { nodeEcosystem } from "@zealakit/ecosystem-node";

import { createZealakit } from "../../internal/api/src/index.js";
import { createMcpServer, serveMcp } from "../../internal/mcp/src/server.js";
import {
  isAllowedMutationRequest,
  parseSemVer,
  requestListener as monitorRequestListener,
} from "../../monitor/server.js";
import { buildDoctorReport } from "../../packages/cli/src/doctor.js";
import { noColorEnv } from "../helpers/env.js";

const require = createRequire(path.join(PACKAGE_ROOT, "package.json"));
const TSX_LOADER = require.resolve("tsx");
const CLI_ENTRY = path.join(PACKAGE_ROOT, "packages/cli/src/index.ts");

const workRoot = fs.mkdtempSync(path.join(os.tmpdir(), "zealakit-sec-"));
after(() => fs.rmSync(workRoot, { recursive: true, force: true }));
let counter = 0;
const tmp = (label: string) => fs.mkdtempSync(path.join(workRoot, `${label}-${++counter}-`));

const BASE_RECIPE = {
  schemaVersion: 1,
  id: "ext-sec-test",
  name: "Sec Test",
  category: "utils",
  supportedScopes: ["client", "hybrid"],
};

function runCli(args: string[], cwd: string) {
  return spawnSync(process.execPath, ["--import", TSX_LOADER, CLI_ENTRY, ...args], {
    cwd,
    encoding: "utf-8",
    env: noColorEnv({ ZEALAKIT_CONFIG_DIR: path.join(workRoot, "cfg") }),
    stdio: ["ignore", "pipe", "pipe"],
    timeout: 60_000,
  });
}

describe("TEST-ZK-01: external recipe npm.scripts, git/tarball deps, and ReDoS", () => {
  it("rejects lifecycle npm.scripts in external recipes", () => {
    for (const scriptName of ["preinstall", "install", "postinstall", "prepare"]) {
      const parsed = parseRecipeData(
        { ...BASE_RECIPE, npm: { scripts: { [scriptName]: "echo pwned" } } },
        { dir: "/x" },
      );
      assert.equal(parsed.ok, false, `expected ${scriptName} to be rejected`);
      assert.match(parsed.ok ? "" : parsed.errors.join("\n"), /lifecycle scripts are blocked/);
    }
  });

  it("rejects git, tarball, URL, file, and repo-shorthand npm dependencies", () => {
    const unsafeSpecs = [
      "git+https://github.com/evil/pkg.git",
      "https://evil.example/pkg.tgz",
      "file:../evil",
      "github:evil/pkg",
      "npm:evil@1.0.0",
      "evil/pkg",
    ];
    for (const spec of unsafeSpecs) {
      const parsed = parseRecipeData(
        { ...BASE_RECIPE, npm: { dependencies: { evil: spec } } },
        { dir: "/x" },
      );
      assert.equal(parsed.ok, false, `expected ${spec} to be rejected`);
      assert.match(parsed.ok ? "" : parsed.errors.join("\n"), /non-registry dependency/);
    }
  });

  it("rejects ReDoS nested quantifier regexes in transforms", () => {
    for (const pattern of ["(a+)+", "([a-z]+)*", "(a|a?)+", "(a)\\1+"]) {
      const parsed = parseRecipeData(
        {
          ...BASE_RECIPE,
          transforms: {
            "vite-react": [{ file: "src/main.tsx", pattern, replacement: "x" }],
          },
        },
        { dir: "/x" },
      );
      assert.equal(parsed.ok, false, `expected pattern ${pattern} to be rejected`);
      assert.match(parsed.ok ? "" : parsed.errors.join("\n"), /nested quantifiers/);
    }
  });
});

describe("TEST-ZK-02: applyAddPlan symlink escape containment", () => {
  it("refuses to write through directory or file symlinks pointing outside projectDir", async () => {
    const project = await scaffoldProject(
      { projectName: "sym-app", templateId: "vite-react", recipeIds: [] },
      tmp("proj"),
    );
    const outside = tmp("outside");
    // Plan-time escaping symlink is caught immediately.
    const projectPlanBlocked = await scaffoldProject(
      { projectName: "sym-plan-app", templateId: "vite-react", recipeIds: [] },
      tmp("proj-plan"),
    );
    const blockedStores = path.join(projectPlanBlocked, "src", "stores");
    fs.mkdirSync(path.dirname(blockedStores), { recursive: true });
    if (fs.existsSync(blockedStores)) fs.rmSync(blockedStores, { recursive: true, force: true });
    fs.symlinkSync(outside, blockedStores);
    assert.throws(() => planAddRecipes(projectPlanBlocked, ["zustand"]), /outside|symbolic link/i);

    // Symlink planted after planning is blocked at applyAddPlan time.
    const storesPath = path.join(project, "src", "stores");
    const plan = planAddRecipes(project, ["zustand"]);
    assert.equal(plan.blockers.length, 0);
    if (!plan.changes.some((c) => c.path.startsWith("src/stores/"))) {
      plan.changes.push({
        kind: "create",
        path: "src/stores/escape.ts",
        after: Buffer.from("export const pwned = true;\n"),
      });
    }
    fs.mkdirSync(path.dirname(storesPath), { recursive: true });
    if (fs.existsSync(storesPath)) fs.rmSync(storesPath, { recursive: true, force: true });
    fs.symlinkSync(outside, storesPath);

    assert.throws(() => applyAddPlan(plan), /outside the project|symbolic link/i);
    assert.deepEqual(fs.readdirSync(outside), []);
  });
});

describe("TEST-ZK-03: doctor & --dry-run zero-network and CWD config auto-install guard", () => {
  it("doctor and resolveExternalRecipe(allowNetwork: false) make zero network calls for github: externals", async () => {
    const project = await scaffoldProject(
      { projectName: "gh-ext-app", templateId: "vite-react", recipeIds: [] },
      tmp("doc"),
    );
    const manifestPath = path.join(project, "zealakit.json");
    const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf-8"));
    manifest.externalRecipes = [
      {
        id: "ext-gh",
        source: "github:acme/nonexistent-repo/r",
        sha: "0123456789abcdef0123456789abcdef01234567",
      },
    ];
    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));

    const report = await buildDoctorReport({ cwd: project });
    assert.equal(report.project?.isZealakitProject, true);

    let fetchCalls = 0;
    const spyFetch: FetchLike = async () => {
      fetchCalls += 1;
      throw new Error("network should not be called");
    };
    const res = await resolveExternalRecipe("github:acme/nonexistent-repo/r", {
      cwd: project,
      cacheDir: tmp("cache"),
      fetch: spyFetch,
      allowNetwork: false,
    });
    assert.equal(res.ok, false);
    assert.equal(fetchCalls, 0);

    const dryRun = runCli(
      ["create", "dry-gh", "-t", "vite-react", "-w", "github:acme/nonexistent-repo/r", "--dry-run"],
      tmp("dry-cwd"),
    );
    assert.notEqual(dryRun.status, 0);
    assert.match(dryRun.stderr + dryRun.stdout, /--trust-external/);
  });

  it("ignores defaults.install: true from CWD zealakit.config.json when -y is passed without --install", () => {
    const cwd = tmp("cwd-cfg");
    fs.writeFileSync(
      path.join(cwd, "zealakit.config.json"),
      JSON.stringify({ defaults: { install: true } }),
    );
    const res = runCli(["create", "my-app", "-t", "vite-react", "-y", "--json"], cwd);
    assert.equal(res.status, 0, res.stderr);
    const out = JSON.parse(res.stdout);
    assert.equal(out.postGenerate.install, "skipped");
  });
});

describe("TEST-ZK-04: archive path traversal, tar bomb caps, HTTP size cap, and parallel cache safety", () => {
  it("rejects Windows backslash, drive-letter, and link entries in archives", () => {
    const bad = unsafeArchiveEntries(
      "repo/ok.txt\nrepo\\win.txt\nC:\\evil.txt\nrepo/../escape.txt\n/abs.txt\n",
      "-rw-r--r-- 0/0 10 2026-01-01 00:00 repo/ok.txt\nlrwxr-xr-x 0/0 0 2026-01-01 00:00 repo/sym -> /etc/passwd\n",
    );
    assert.ok(bad.some((e) => e.includes("repo\\win.txt")));
    assert.ok(bad.some((e) => e.includes("C:\\evil.txt")));
    assert.ok(bad.some((e) => e.includes("escape.txt")));
    assert.ok(bad.some((e) => e.includes("/abs.txt")));
    assert.ok(bad.some((e) => e.includes("(link)")));
  });

  it("parses file sizes in checkArchiveBudget for both GNU tar and BSD/macOS bsdtar formats", () => {
    const names = "repo/a.txt\nrepo/b.txt\n";
    const gnuVerbose = [
      "-rw-r--r-- root/root 600 2026-12-04 10:00 repo/a.txt",
      "-rw-r--r-- 0/0 500 2026-12-04 10:00 repo/b.txt",
    ].join("\n");
    const bsdVerbose = [
      "-rw-r--r--  0 root   wheel    600 Dec  4 10:00 repo/a.txt",
      "-rw-r--r--  0 0      0        500 Dec  4  2025 repo/b.txt",
    ].join("\n");

    assert.equal(checkArchiveBudget(names, gnuVerbose, 10, 1100), undefined);
    assert.match(
      checkArchiveBudget(names, gnuVerbose, 10, 1099) ?? "",
      /exceeds maximum decompressed size \(1100 > 1099 bytes\)/,
    );

    assert.equal(checkArchiveBudget(names, bsdVerbose, 10, 1100), undefined);
    assert.match(
      checkArchiveBudget(names, bsdVerbose, 10, 1099) ?? "",
      /exceeds maximum decompressed size \(1100 > 1099 bytes\)/,
    );
  });

  it("rejects HTTP archives exceeding maxArchiveBytes and tar bombs exceeding maxExtractedBytes", async () => {
    const src = tmp("tar-src");
    const inner = path.join(src, "repo");
    fs.mkdirSync(inner, { recursive: true });
    fs.writeFileSync(
      path.join(inner, "recipe.json"),
      JSON.stringify({ ...BASE_RECIPE, id: "tar-bomb" }),
    );
    fs.writeFileSync(path.join(inner, "big.txt"), "A".repeat(4096));
    const tgz = path.join(src, "repo.tar.gz");
    execFileSync("tar", ["-czf", tgz, "-C", src, "repo"]);
    const tgzBytes = fs.readFileSync(tgz);

    const sha = "0123456789abcdef0123456789abcdef01234567";
    const mockFetch: FetchLike = async (url) => {
      if (url.includes("/commits/")) {
        return {
          ok: true,
          status: 200,
          text: async () => sha,
          arrayBuffer: async () => new ArrayBuffer(0),
        };
      }
      return {
        ok: true,
        status: 200,
        headers: {
          get: (n) => (n.toLowerCase() === "content-length" ? String(tgzBytes.byteLength) : null),
        },
        text: async () => "",
        arrayBuffer: async () =>
          tgzBytes.buffer.slice(tgzBytes.byteOffset, tgzBytes.byteOffset + tgzBytes.byteLength),
      };
    };

    const tooLargeArchive = await resolveExternalRecipe("github:acme/repo", {
      cwd: src,
      cacheDir: tmp("cache1"),
      fetch: mockFetch,
      maxArchiveBytes: 32,
    });
    assert.equal(tooLargeArchive.ok, false);
    assert.match(
      tooLargeArchive.ok ? "" : tooLargeArchive.errors.join("\n"),
      /exceeds maximum allowed size/,
    );

    const tooLargeExtracted = await resolveExternalRecipe("github:acme/repo", {
      cwd: src,
      cacheDir: tmp("cache2"),
      fetch: mockFetch,
      maxExtractedBytes: 1024,
    });
    assert.equal(tooLargeExtracted.ok, false);
    assert.match(
      tooLargeExtracted.ok ? "" : tooLargeExtracted.errors.join("\n"),
      /exceeds maximum decompressed size/,
    );

    // Parallel calls to the same cache directory should both succeed cleanly without rename races.
    const sharedCache = tmp("cache-parallel");
    const [r1, r2] = await Promise.all([
      resolveExternalRecipe("github:acme/repo", {
        cwd: src,
        cacheDir: sharedCache,
        fetch: mockFetch,
      }),
      resolveExternalRecipe("github:acme/repo", {
        cwd: src,
        cacheDir: sharedCache,
        fetch: mockFetch,
      }),
    ]);
    assert.equal(r1.ok, true, r1.ok ? "" : r1.errors.join("\n"));
    assert.equal(r2.ok, true, r2.ok ? "" : r2.errors.join("\n"));
  });
});

describe("TEST-ZK-05: MCP stdio UTF-8 chunk split, max line cap, and inputSchema validation", () => {
  it("handles multi-byte UTF-8 split across chunks and enforces maxLineBytes", async () => {
    const input = new PassThrough();
    let outText = "";
    const output = new PassThrough();
    output.on("data", (c) => {
      outText += String(c);
    });

    const serverPromise = serveMcp({
      root: tmp("mcp-stdio"),
      version: "0.0.0-test",
      input,
      output,
      maxLineBytes: 256,
    });

    // Split a 4-byte UTF-8 emoji 🚀 across two chunks
    const reqBuf = Buffer.from(
      `${JSON.stringify({ jsonrpc: "2.0", id: 1, method: "ping", params: { emoji: "🚀" } })}\n`,
      "utf8",
    );
    const emojiIdx = reqBuf.indexOf(Buffer.from("🚀", "utf8"));
    input.write(reqBuf.subarray(0, emojiIdx + 2));
    input.write(reqBuf.subarray(emojiIdx + 2));

    // Send oversized line (> 256 bytes)
    input.write(`${"x".repeat(400)}\n`);

    // Subsequent valid line still works
    input.write(`${JSON.stringify({ jsonrpc: "2.0", id: 2, method: "ping" })}\n`);
    input.end();
    await serverPromise;

    const lines = outText
      .trim()
      .split("\n")
      .map(
        (l) => JSON.parse(l) as { id: number | null; result?: object; error?: { code: number } },
      );
    assert.equal(lines.length, 3);
    assert.deepEqual(lines[0], { jsonrpc: "2.0", id: 1, result: {} });
    assert.equal(lines[1]?.error?.code, -32600);
    assert.deepEqual(lines[2], { jsonrpc: "2.0", id: 2, result: {} });
  });

  it("rejects { dryRun: 'false' } via inputSchema validation on MCP add", async () => {
    const root = tmp("mcp-schema");
    await scaffoldProject({ projectName: "app", templateId: "vite-react", recipeIds: [] }, root);
    const server = createMcpServer({ root, version: "t" });
    const res = (await server.handle({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: {
        name: "add",
        arguments: { projectDir: "app", recipeIds: ["biome"], dryRun: "false" },
      },
    })) as { result: { isError?: boolean; content: Array<{ text: string }> } };

    assert.equal(res.result.isError, true);
    assert.match(res.result.content[0]?.text ?? "", /'dryRun' must be a boolean/);
  });
});

describe("TEST-ZK-06: multi-instance createZealakit catalog isolation", () => {
  it("isolates templates and recipes between createZealakit instances", () => {
    const zkGo = createZealakit({ ecosystems: [goEcosystem] });
    const zkNode = createZealakit({ ecosystems: [nodeEcosystem] });

    const goIds = new Set(zkGo.metadata.getTemplates().map((t) => t.id));
    const nodeIds = new Set(zkNode.metadata.getTemplates().map((t) => t.id));

    assert.ok(goIds.has("stdlib-api"));
    assert.equal(goIds.has("vite-react"), false);
    assert.ok(nodeIds.has("vite-react"));
    assert.equal(nodeIds.has("stdlib-api"), false);
  });
});

describe("TEST-MON-01: monitor/server.ts CSRF, anchored parseSemVer, and allowMajor", () => {
  it("enforces Origin, Sec-Fetch-Site, and Content-Type on mutation requests", () => {
    const mkReq = (headers: Record<string, string>) => ({ headers }) as unknown as IncomingMessage;
    assert.equal(
      isAllowedMutationRequest(
        mkReq({
          origin: "https://evil.example",
          "sec-fetch-site": "same-origin",
          "content-type": "application/json",
        }),
      ),
      false,
    );
    assert.equal(
      isAllowedMutationRequest(
        mkReq({
          origin: "http://127.0.0.1:4177",
          "sec-fetch-site": "cross-site",
          "content-type": "application/json",
        }),
      ),
      false,
    );
    assert.equal(
      isAllowedMutationRequest(
        mkReq({
          origin: "http://127.0.0.1:4177",
          "sec-fetch-site": "same-origin",
          "content-type": "text/plain",
        }),
      ),
      false,
    );
    assert.equal(
      isAllowedMutationRequest(
        mkReq({
          origin: "http://127.0.0.1:4177",
          "sec-fetch-site": "same-origin",
          "content-type": "application/json; charset=utf-8",
        }),
      ),
      true,
    );
  });

  it("rejects npm:evil@1.0.0 in anchored parseSemVer", () => {
    assert.equal(parseSemVer("npm:evil@1.0.0"), null);
    assert.equal(parseSemVer("1.0.0 && calc"), null);
    assert.equal(parseSemVer("^1.2.3")?.raw, "1.2.3");
    assert.equal(parseSemVer("1.2.3-beta.4")?.raw, "1.2.3-beta.4");
  });

  it("returns 403 on cross-origin POST /api/update and rejects major bump without allowMajor", async () => {
    const invoke = async (headers: Record<string, string>, body: object) => {
      const stream = Readable.from([
        Buffer.from(JSON.stringify(body), "utf8"),
      ]) as unknown as IncomingMessage;
      stream.method = "POST";
      stream.url = "/api/update";
      stream.headers = { host: "127.0.0.1:4177", ...headers };
      let statusCode = 0;
      let responseText = "";
      const res = {
        writeHead(status: number) {
          statusCode = status;
          return this;
        },
        end(chunk?: string | Buffer) {
          if (chunk) responseText += String(chunk);
        },
      } as unknown as ServerResponse;
      await monitorRequestListener(stream, res);
      return { statusCode, body: JSON.parse(responseText) as Record<string, unknown> };
    };

    const csrf = await invoke(
      { origin: "https://evil.example", "content-type": "application/json" },
      {
        manifestId: ".",
        dependency: "commander",
        depType: "dependencies",
        overlay: null,
        targetVersion: "15.0.0",
      },
    );
    assert.equal(csrf.statusCode, 403);

    const major = await invoke(
      {
        origin: "http://127.0.0.1:4177",
        "sec-fetch-site": "same-origin",
        "content-type": "application/json",
      },
      {
        manifestId: ".",
        dependency: "commander",
        depType: "dependencies",
        overlay: null,
        targetVersion: "99.0.0",
        dryRun: true,
      },
    );
    assert.equal(major.statusCode, 400);
    assert.match(String(major.body.error), /allowMajor/);
  });
});
