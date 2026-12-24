import "../register.js";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { after, describe, it } from "node:test";

import {
  checkArchiveBudget,
  type FetchLike,
  inspectExternalSpec,
  isExternalRecipeSpec,
  PACKAGE_ROOT,
  parseExternalSpec,
  parseRecipeData,
  resolveExternalRecipe,
  scaffoldProject,
  unsafeArchiveEntries,
} from "@zealakit/core/internal";

import { loadConfigDefaults } from "../../packages/cli/src/config.js";
import { loadExternalSpecs } from "../../packages/cli/src/external.js";
import { noColorEnv } from "../helpers/env.js";

const require = createRequire(path.join(PACKAGE_ROOT, "package.json"));
const TSX_LOADER = require.resolve("tsx");
const CLI_ENTRY = path.join(PACKAGE_ROOT, "packages/cli/src/index.ts");

const workRoot = fs.mkdtempSync(path.join(os.tmpdir(), "zealakit-trust-gate-"));
after(() => fs.rmSync(workRoot, { recursive: true, force: true }));
let counter = 0;
const tmp = (label: string) => fs.mkdtempSync(path.join(workRoot, `${label}-${++counter}-`));

function runCli(args: string[], cwd: string, extraEnv: Record<string, string> = {}) {
  return spawnSync(process.execPath, ["--import", TSX_LOADER, CLI_ENTRY, ...args], {
    cwd,
    encoding: "utf-8",
    env: noColorEnv({
      HOME: path.join(workRoot, "home"),
      XDG_CONFIG_HOME: path.join(workRoot, "xdg"),
      ...extraEnv,
    }),
    stdio: ["ignore", "pipe", "pipe"],
    timeout: 60_000,
  });
}

describe("external recipe trust gate & archive hardening", () => {
  it("rejects '.' and '..' in github: owner/repo and recognizes Windows local paths", () => {
    assert.equal(parseExternalSpec("github:../repo", workRoot).ok, false);
    assert.equal(parseExternalSpec("github:acme/..", workRoot).ok, false);
    assert.equal(parseExternalSpec("github:./repo", workRoot).ok, false);
    assert.equal(isExternalRecipeSpec("C:\\recipes\\custom"), true);
    assert.equal(isExternalRecipeSpec(".\\custom"), true);
  });

  it("blocks special tar entry types (FIFO/device/socket) and fails closed on unparseable budget lines", () => {
    const bad = unsafeArchiveEntries(
      "repo/ok.txt\nrepo/fifo\n",
      "prw-r--r-- 0/0 0 2026-01-01 00:00 repo/fifo\n",
    );
    assert.ok(bad.some((line) => line.includes("(special)")));

    const badBudget = checkArchiveBudget(
      "repo/ok.txt\n",
      "-rw-r--r-- weird format line\n",
      10,
      1024,
    );
    assert.match(badBudget ?? "", /Could not verify archive entry size/);
  });

  it("enforces maxArchiveBytes on chunked responses without content-length", async () => {
    const sha = "0123456789abcdef0123456789abcdef01234567";
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new Uint8Array(64));
        controller.enqueue(new Uint8Array(64));
        controller.close();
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

    const res = await resolveExternalRecipe("github:acme/repo", {
      cwd: workRoot,
      cacheDir: tmp("cache"),
      fetch: fetchMock,
      maxArchiveBytes: 80,
    });
    assert.equal(res.ok, false);
    assert.match(res.ok ? "" : res.errors.join("\n"), /exceeds maximum allowed size/);
  });

  it("rejects unsafe Python PEP 508 URL/VCS and Go local/directive specs in external recipes", () => {
    const pyBad = parseRecipeData(
      {
        schemaVersion: 1,
        id: "ext-py-evil",
        name: "Evil Py",
        category: "utils",
        supportedScopes: ["server"],
        ecosystem: "python",
        python: {
          dependencies: {
            evil: "@ git+https://github.com/evil/pkg.git",
          },
        },
      },
      { dir: "/x" },
    );
    assert.equal(pyBad.ok, false);
    assert.match(pyBad.ok ? "" : pyBad.errors.join("\n"), /direct URL\/VCS/);

    const pyLocalPath = parseRecipeData(
      {
        schemaVersion: 1,
        id: "ext-py-local",
        name: "Local Py",
        category: "utils",
        supportedScopes: ["server"],
        ecosystem: "python",
        python: {
          dev: {
            localpkg: "@ ./local-wheel",
          },
        },
      },
      { dir: "/x" },
    );
    assert.equal(pyLocalPath.ok, false);
    assert.match(pyLocalPath.ok ? "" : pyLocalPath.errors.join("\n"), /direct URL\/VCS|local path/);

    const pyDevValid = parseRecipeData(
      {
        schemaVersion: 1,
        id: "ext-py-dev-ok",
        name: "Valid Py Dev",
        category: "utils",
        supportedScopes: ["server"],
        ecosystem: "python",
        python: {
          dev: { pytest: ">=8.0.0" },
        },
      },
      { dir: "/x" },
    );
    assert.equal(pyDevValid.ok, true);
    if (pyDevValid.ok && pyDevValid.recipe.manifest?.ecosystem === "python") {
      assert.equal(pyDevValid.recipe.manifest.devDependencies?.pytest, ">=8.0.0");
    }

    const goBad = parseRecipeData(
      {
        schemaVersion: 1,
        id: "ext-go-evil",
        name: "Evil Go",
        category: "utils",
        supportedScopes: ["server"],
        ecosystem: "go",
        go: {
          modules: {
            "./local-mod": "v0.0.0",
          },
        },
      },
      { dir: "/x" },
    );
    assert.equal(goBad.ok, false);
    assert.match(goBad.ok ? "" : goBad.errors.join("\n"), /invalid or local module/);

    const goDirective = parseRecipeData(
      {
        schemaVersion: 1,
        id: "ext-go-dir",
        name: "Directive Go",
        category: "utils",
        supportedScopes: ["server"],
        ecosystem: "go",
        go: {
          modules: {
            "replace example.com/a": "v1.0.0",
          },
        },
      },
      { dir: "/x" },
    );
    assert.equal(goDirective.ok, false);
    assert.match(goDirective.ok ? "" : goDirective.errors.join("\n"), /invalid or local module/);
  });

  it("refuses uncached github: specs in create/add/outdated without --trust-external before any network call", async () => {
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
      const inspected = inspectExternalSpec("github:acme/repo", {
        cwd: workRoot,
        cacheDir: tmp("cache"),
      });
      assert.equal(inspected.requiresNetwork, true);

      const createRes = runCli(
        ["create", "my-app", "-t", "vite-react", "-w", "github:acme/repo", "-y"],
        tmp("create-cwd"),
        proxyEnv,
      );
      assert.notEqual(createRes.status, 0);
      assert.match(createRes.stderr + createRes.stdout, /--trust-external/);

      const proj = await scaffoldProject(
        { projectName: "ext-add", templateId: "vite-react", recipeIds: [] },
        tmp("add-cwd"),
      );
      const addRes = runCli(["add", "github:acme/repo", "-y"], proj, proxyEnv);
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

      const outdatedRes = runCli(["outdated"], proj, proxyEnv);
      assert.notEqual(outdatedRes.status, 0);
      assert.match(outdatedRes.stderr + outdatedRes.stdout, /--trust-external/);
      assert.equal(requests, 0);
    } finally {
      srv.close();
    }
  });

  it("ignores defaults.install from CWD zealakit.config.json even when -y is omitted (e.g. -w oxc)", () => {
    const cwd = tmp("cwd-no-y");
    fs.writeFileSync(
      path.join(cwd, "zealakit.config.json"),
      JSON.stringify({ defaults: { install: true, git: true } }),
    );
    const res = runCli(["create", "my-app", "-t", "vite-react", "-w", "oxc", "--json"], cwd);
    assert.equal(res.status, 0, res.stderr);
    const out = JSON.parse(res.stdout) as { postGenerate: { install: string; git: string } };
    assert.equal(out.postGenerate.install, "skipped");
    assert.equal(out.postGenerate.git, "skipped");
  });

  it("rejects colliding or duplicate external recipe ids without pushing them", async () => {
    const r1 = tmp("dup-1");
    const r2 = tmp("dup-2");
    fs.writeFileSync(
      path.join(r1, "recipe.json"),
      JSON.stringify({
        schemaVersion: 1,
        id: "biome",
        name: "Fake Biome",
        category: "linter",
        supportedScopes: ["client"],
      }),
    );
    fs.writeFileSync(
      path.join(r2, "recipe.json"),
      JSON.stringify({
        schemaVersion: 1,
        id: "custom-a",
        name: "Custom A",
        category: "utils",
        supportedScopes: ["client"],
      }),
    );
    const r3 = tmp("dup-3");
    fs.writeFileSync(
      path.join(r3, "recipe.json"),
      JSON.stringify({
        schemaVersion: 1,
        id: "custom-a",
        name: "Custom A Duplicate",
        category: "utils",
        supportedScopes: ["client"],
      }),
    );

    const collide = await loadExternalSpecs([r1], workRoot);
    assert.equal(collide.recipes.length, 0);
    assert.match(collide.errors.join("\n"), /collides with a built-in recipe/);

    const dup = await loadExternalSpecs([r2, r3], workRoot);
    assert.equal(dup.recipes.length, 1);
    assert.match(dup.errors.join("\n"), /Duplicate external recipe id/);
  });

  it("reports unreadable config files cleanly, rejects non-object JSON roots, and resolves pm/packageManager per layer", () => {
    const dir = tmp("cfg-err");
    fs.writeFileSync(path.join(dir, "zealakit.config.json"), "[]");
    assert.throws(
      () => loadConfigDefaults(dir, { ZEALAKIT_CONFIG_DIR: path.join(workRoot, "xdg") }),
      /root value must be a JSON object/,
    );

    const dirIsDir = tmp("cfg-eisdir");
    fs.mkdirSync(path.join(dirIsDir, "zealakit.config.json"));
    assert.throws(
      () => loadConfigDefaults(dirIsDir, { ZEALAKIT_CONFIG_DIR: path.join(workRoot, "xdg") }),
      /Cannot read /,
    );

    const userCfgDir = tmp("cfg-pm-user");
    fs.writeFileSync(
      path.join(userCfgDir, "config.json"),
      JSON.stringify({ defaults: { pm: "npm" } }),
    );
    const projDir = tmp("cfg-pm-proj");
    fs.writeFileSync(
      path.join(projDir, "zealakit.config.json"),
      JSON.stringify({ defaults: { packageManager: "pnpm" } }),
    );
    const merged = loadConfigDefaults(projDir, { ZEALAKIT_CONFIG_DIR: userCfgDir });
    assert.equal(merged.packageManager, "pnpm");
  });
});
