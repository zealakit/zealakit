import "../register.js";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { after, describe, it } from "node:test";

import {
  type FetchLike,
  PACKAGE_ROOT,
  parseExternalSpec,
  resolveExternalRecipe,
  scaffoldProject,
  unsafeArchiveEntries,
} from "@zealakit/core/internal";

import { noColorEnv } from "../helpers/env.js";

const require = createRequire(path.join(PACKAGE_ROOT, "package.json"));
const TSX_LOADER = require.resolve("tsx");
const CLI_ENTRY = path.join(PACKAGE_ROOT, "apps/cli/src/index.ts");

const workRoot = fs.mkdtempSync(path.join(os.tmpdir(), "zealakit-edge-sec-"));
after(() => fs.rmSync(workRoot, { recursive: true, force: true }));

let counter = 0;
function freshDir(label: string): string {
  const dir = path.join(workRoot, `${label}-${++counter}`);
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function runCli(
  args: string[],
  cwd: string,
  options: { env?: Record<string, string>; input?: string } = {},
) {
  const home = path.join(workRoot, "home");
  return spawnSync(process.execPath, ["--import", TSX_LOADER, CLI_ENTRY, ...args], {
    cwd,
    encoding: "utf-8",
    env: noColorEnv({
      HOME: home,
      XDG_CONFIG_HOME: path.join(home, ".config"),
      ...options.env,
    }),
    input: options.input,
    stdio: [options.input !== undefined ? "pipe" : "ignore", "pipe", "pipe"],
    timeout: 60_000,
  });
}

describe("Domain D — External Recipes, Trust Gates & Security", () => {
  it("makes zero HTTP calls or tar executions before --trust-external across create, add, and outdated (including declined stdin)", async () => {
    let requests = 0;
    const srv = http.createServer((_req, res) => {
      requests += 1;
      res.statusCode = 500;
      res.end();
    });
    await new Promise<void>((resolve) => srv.listen(0, "127.0.0.1", resolve));
    const addr = srv.address() as { port: number };
    const proxyEnv = {
      HTTPS_PROXY: `http://127.0.0.1:${addr.port}`,
      HTTP_PROXY: `http://127.0.0.1:${addr.port}`,
    };

    try {
      // Closed/non-TTY create without -y or --trust-external
      const createNoY = runCli(
        ["create", "my-app", "-t", "vite-react", "-w", "github:acme/repo"],
        freshDir("create-noy"),
        { env: proxyEnv, input: "n\n" },
      );
      assert.notEqual(createNoY.status, 0);
      assert.match(createNoY.stderr + createNoY.stdout, /--trust-external/);

      const proj = await scaffoldProject(
        { projectName: "ext-proj", templateId: "vite-react", recipeIds: [] },
        freshDir("add-proj"),
      );
      const addRes = runCli(["add", "github:acme/repo", "-y"], proj, { env: proxyEnv });
      assert.notEqual(addRes.status, 0);
      assert.match(addRes.stderr + addRes.stdout, /--trust-external/);

      const manifestPath = path.join(proj, "zealakit.json");
      const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf-8"));
      manifest.externalRecipes = [
        {
          id: "ext-gh",
          source: "github:acme/repo",
          sha: "0123456789abcdef0123456789abcdef01234567",
        },
      ];
      fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));

      const outdatedRes = runCli(["outdated"], proj, { env: proxyEnv });
      assert.notEqual(outdatedRes.status, 0);
      assert.match(outdatedRes.stderr + outdatedRes.stdout, /--trust-external/);
      assert.equal(requests, 0);
    } finally {
      srv.close();
    }
  });

  it("rejects traversal in github: specs, aborts chunked streams over maxArchiveBytes, and blocks unsafe tarballs", async () => {
    for (const bad of [
      "github:./repo",
      "github:../repo",
      "github:acme/.",
      "github:acme/..",
      "github:acme/repo/../etc",
      "github:acme/repo#refs/../head",
    ]) {
      assert.equal(parseExternalSpec(bad, workRoot).ok, false, `expected invalid: ${bad}`);
    }

    // Stream abort without consuming unbounded chunks
    const sha = "0123456789abcdef0123456789abcdef01234567";
    let chunksPulled = 0;
    const stream = new ReadableStream<Uint8Array>({
      pull(controller) {
        chunksPulled += 1;
        controller.enqueue(new Uint8Array(64));
        if (chunksPulled >= 20) controller.close();
      },
    });
    const fetchMock: FetchLike = async (url) => {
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
        body: stream,
        text: async () => "",
        arrayBuffer: async () => new ArrayBuffer(0),
      };
    };

    const overLimit = await resolveExternalRecipe("github:acme/repo", {
      cwd: workRoot,
      cacheDir: freshDir("cache-limit"),
      fetch: fetchMock,
      maxArchiveBytes: 100,
    });
    assert.equal(overLimit.ok, false);
    assert.ok(chunksPulled < 20, `expected early stream abort, pulled ${chunksPulled} chunks`);

    // Real temp tarball with symlink + hardlink entries blocked before extraction
    const tarSrc = freshDir("tar-src");
    fs.mkdirSync(path.join(tarSrc, "repo"), { recursive: true });
    fs.writeFileSync(path.join(tarSrc, "repo/recipe.json"), "{}");
    fs.symlinkSync("/etc/passwd", path.join(tarSrc, "repo/leak"));
    const tgzPath = path.join(freshDir("tar-out"), "evil.tar.gz");
    execFileSync("tar", ["-czf", tgzPath, "-C", tarSrc, "repo"]);
    const tgzBytes = fs.readFileSync(tgzPath);

    const tarFetch: FetchLike = async (url) => {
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
        body: new ReadableStream({
          start(c) {
            c.enqueue(tgzBytes);
            c.close();
          },
        }),
        text: async () => "",
        arrayBuffer: async () => tgzBytes.buffer,
      };
    };

    const evilTarRes = await resolveExternalRecipe("github:acme/evil-tar", {
      cwd: workRoot,
      cacheDir: freshDir("cache-tar"),
      fetch: tarFetch,
    });
    assert.equal(evilTarRes.ok, false);
    assert.match(evilTarRes.ok ? "" : evilTarRes.errors.join("\n"), /unsafe/i);

    const specialEntries = unsafeArchiveEntries(
      "repo/ok.txt\nrepo/../escape\nrepo/hl\nrepo/dev\n",
      [
        "-rw-r--r-- 0/0 10 2026-01-01 00:00 repo/ok.txt",
        "-rw-r--r-- 0/0 10 2026-01-01 00:00 repo/../escape",
        "hrw-r--r-- 0/0 0 2026-01-01 00:00 repo/hl link to repo/ok.txt",
        "crw-r--r-- 0/0 0 2026-01-01 00:00 repo/dev",
      ].join("\n"),
    );
    assert.equal(specialEntries.length, 3);
  });

  it("prevents untrusted ./zealakit.config.json defaults.install or preset install from running silently", () => {
    const cwd = freshDir("untrusted-cfg");
    fs.writeFileSync(
      path.join(cwd, "zealakit.config.json"),
      JSON.stringify({
        defaults: { install: true, git: true },
        presets: {
          auto: { template: "vite-react", recipes: ["oxc"], install: true, git: true },
        },
      }),
    );

    const res1 = runCli(["create", "app-defaults", "-t", "vite-react", "-w", "oxc", "--json"], cwd);
    assert.equal(res1.status, 0, res1.stderr);
    const out1 = JSON.parse(res1.stdout) as { postGenerate: { install: string; git: string } };
    assert.equal(out1.postGenerate.install, "skipped");
    assert.equal(out1.postGenerate.git, "skipped");

    const res2 = runCli(["create", "app-preset", "--preset", "auto", "-y", "--json"], cwd);
    assert.equal(res2.status, 0, res2.stderr);
    const out2 = JSON.parse(res2.stdout) as { postGenerate: { install: string; git: string } };
    assert.equal(out2.postGenerate.install, "skipped");
    assert.equal(out2.postGenerate.git, "skipped");
  });
});
