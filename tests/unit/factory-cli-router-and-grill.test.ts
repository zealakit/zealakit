import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";

import {
  dispatchSatelliteCli,
  formatMissingSatelliteGrill,
  missingSatelliteJson,
} from "@zealakit/core/internal";
import { SATELLITE_PROTOCOL_VERSION } from "@zealakit/zlk-sdk/satellite";

const REPO_ROOT = path.resolve(import.meta.dirname, "../..");
const CLI_ENTRY = path.join(REPO_ROOT, "packages/cli/src/index.ts");
const TSX_BIN = path.join(REPO_ROOT, "node_modules/.bin/tsx");

function runCli(args: string[], cwd: string, extraEnv: Record<string, string> = {}) {
  return spawnSync(TSX_BIN, [CLI_ENTRY, ...args], {
    cwd,
    encoding: "utf-8",
    env: {
      ...process.env,
      XDG_CONFIG_HOME: path.join(cwd, ".xdg-cfg"),
      XDG_DATA_HOME: path.join(cwd, ".xdg-data"),
      ...extraEnv,
    },
  });
}

function withTempDir(fn: (dir: string) => void | Promise<void>): Promise<void> {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "zealakit-router-test-"));
  return Promise.resolve()
    .then(() => fn(dir))
    .finally(() => fs.rmSync(dir, { recursive: true, force: true }));
}

describe("Plan 04: Lighthouse CLI Router, Stage Commands & Grilling Dispatch", () => {
  it("runs analyze (--focus brd|prd|gdd|all), plan, and review offline with --json and --prompt", async () => {
    await withTempDir((dir) => {
      for (const focus of ["brd", "prd", "gdd", "all"] as const) {
        const res = runCli(["analyze", "--focus", focus, "--json"], dir);
        assert.equal(res.status, 0, `analyze ${focus}: ${res.stderr}`);
        const payload = JSON.parse(res.stdout) as {
          protocolVersion: number;
          stage: string;
          focus: string;
          targetArtifacts: string[];
          yieldDecision: { action: string };
        };
        assert.equal(payload.protocolVersion, SATELLITE_PROTOCOL_VERSION);
        assert.equal(payload.stage, "analyze");
        assert.equal(payload.focus, focus);
        assert.equal(payload.yieldDecision.action, "run-zealakit");
        if (focus === "brd") {
          assert.deepEqual(payload.targetArtifacts, [
            "docs/product/brd.md",
            "docs/product/spec.md",
          ]);
        } else if (focus === "prd") {
          assert.deepEqual(payload.targetArtifacts, [
            "docs/product/prd.md",
            "docs/product/data-events.md",
          ]);
        } else if (focus === "gdd") {
          assert.deepEqual(payload.targetArtifacts, [
            "docs/product/gdd.md",
            "docs/product/spec.md",
          ]);
        } else {
          assert.ok(payload.targetArtifacts.includes("docs/product/brd.md"));
          assert.ok(payload.targetArtifacts.includes("docs/product/prd.md"));
        }
      }

      for (const stage of ["plan", "review"] as const) {
        const res = runCli([stage, "--json"], dir);
        assert.equal(res.status, 0, `${stage}: ${res.stderr}`);
        const payload = JSON.parse(res.stdout) as {
          protocolVersion: number;
          stage: string;
          yieldDecision: { action: string };
          review?: { verdict: string; codeCheck: string };
        };
        assert.equal(payload.protocolVersion, SATELLITE_PROTOCOL_VERSION);
        assert.equal(payload.stage, stage);
        assert.equal(payload.yieldDecision.action, "run-zealakit");
        if (stage === "review") {
          assert.equal(payload.review?.codeCheck, "skipped");
          assert.ok(payload.review?.verdict);
        }
      }

      const promptRes = runCli(["analyze", "--focus", "brd", "--prompt"], dir);
      assert.equal(promptRes.status, 0, promptRes.stderr);
      assert.match(promptRes.stdout, /# Zealakit Stage Packet: analyze/);

      const initRes = runCli(["plan", "--init", "--json"], dir);
      assert.equal(initRes.status, 0, initRes.stderr);
      const planFile = path.join(dir, "docs/product/plan.md");
      assert.ok(fs.existsSync(planFile));
      fs.writeFileSync(planFile, "# User Edit\n");
      const initAgain = runCli(["plan", "--init", "--json"], dir);
      assert.equal(initAgain.status, 0, initAgain.stderr);
      assert.equal(fs.readFileSync(planFile, "utf-8"), "# User Edit\n");
    });
  });

  it("emits Example A 3-option grilling prompt and satellite_missing JSON for missing satellites", async () => {
    await withTempDir((dir) => {
      const grillText = formatMissingSatelliteGrill("coding", "create");
      assert.match(grillText, /\[Zealakit\]/);
      assert.match(grillText, /@zealakit\/zlk-pack-coding/);
      assert.match(grillText, /1\. Run: npm i -g @zealakit\/zlk-pack-coding/);
      assert.match(grillText, /2\. Yield/);
      assert.match(grillText, /3\. Continue with analytic artifacts only/);

      const jsonErr = missingSatelliteJson("multimedia", "video");
      assert.deepEqual(jsonErr, {
        ok: false,
        error: "satellite_missing",
        satellite: "@zealakit/zlk-pack-multimedia",
        command: "video",
        installHint: "npm i -g @zealakit/zlk-pack-multimedia",
        npxFallback: "npx -p @zealakit/zlk-pack-multimedia zlk-pack-multimedia video",
      });

      const cleanEnv = { ...process.env };
      delete cleanEnv.NODE_PATH;
      const videoRes = spawnSync(
        process.execPath,
        [path.join(REPO_ROOT, "dist/index.js"), "video", "--json"],
        {
          cwd: dir,
          encoding: "utf-8",
          env: {
            ...cleanEnv,
            XDG_CONFIG_HOME: path.join(dir, ".xdg-cfg"),
            XDG_DATA_HOME: path.join(dir, ".xdg-data"),
          },
        },
      );
      assert.equal(videoRes.status, 3, `stdout=${videoRes.stdout} stderr=${videoRes.stderr}`);
      const parsed = JSON.parse(videoRes.stdout) as { error: string; satellite: string };
      assert.equal(parsed.error, "satellite_missing");
      assert.equal(parsed.satellite, "@zealakit/zlk-pack-multimedia");
    });
  });

  it("dispatches satellites via direct subprocess without negative caching and traces to stderr", async () => {
    await withTempDir(async (dir) => {
      const store = path.join(dir, "tools");
      fs.mkdirSync(store, { mode: 0o755, recursive: true });

      const first = await dispatchSatelliteCli("multimedia", ["--json"], {
        userToolsDir: store,
        env: { ...process.env, ZEALAKIT_DEBUG: "satellites" },
      });
      assert.equal(first.dispatched, false);

      // Install mock satellite mid-session: next dispatch succeeds without restart/cache clear.
      const pkgDir = path.join(store, "node_modules/@zealakit/zlk-pack-multimedia");
      fs.mkdirSync(path.join(pkgDir, "dist"), { recursive: true });
      fs.writeFileSync(
        path.join(pkgDir, "package.json"),
        JSON.stringify({
          name: "@zealakit/zlk-pack-multimedia",
          version: "1.0.0",
          zealakitPack: {
            protocolVersion: 1,
            minCoreVersion: "1.0.0-beta.13",
            id: "multimedia",
            entry: "./dist/cli.js",
          },
        }),
      );
      fs.writeFileSync(
        path.join(pkgDir, "dist/cli.js"),
        "console.log(JSON.stringify({ ok: true, args: process.argv.slice(2) }));\n",
      );

      const second = await dispatchSatelliteCli("multimedia", ["image", "--json"], {
        userToolsDir: store,
        env: { ...process.env, ZEALAKIT_DEBUG: "satellites" },
      });
      assert.equal(second.dispatched, true);
      if (second.dispatched) {
        assert.equal(second.result.exitCode, 0);
        const out = JSON.parse(second.result.stdout) as { ok: boolean; args: string[] };
        assert.equal(out.ok, true);
        assert.deepEqual(out.args, ["image", "--json"]);
      }
    });
  });

  it("exposes info --protocol --json with protocolVersion 1 and loadedSatellites", async () => {
    await withTempDir((dir) => {
      const res = runCli(["info", "--protocol", "--json"], dir);
      assert.equal(res.status, 0, res.stderr);
      const parsed = JSON.parse(res.stdout) as {
        ok: boolean;
        protocolVersion: number;
        packs: Record<string, string>;
        loadedSatellites: Array<{ id: string }>;
      };
      assert.equal(parsed.ok, true);
      assert.equal(parsed.protocolVersion, 1);
      assert.deepEqual(Object.keys(parsed.packs), [
        "@zealakit/zlk-pack-coding",
        "@zealakit/zlk-pack-uxui",
        "@zealakit/zlk-pack-multimedia",
        "@zealakit/zlk-pack-3d",
      ]);
      assert.deepEqual(
        parsed.loadedSatellites.map((s) => s.id),
        ["coding", "uxui", "multimedia", "3d"],
      );
    });
  });
});
