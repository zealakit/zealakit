import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";

import {
  packInstallArgs,
  packRemoveArgs,
  parseSetupPackList,
  planPackSync,
} from "../../packages/cli/src/setup-packs.js";

const REPO_ROOT = path.resolve(import.meta.dirname, "../..");
const CLI_ENTRY = path.join(REPO_ROOT, "packages/cli/src/index.ts");
const TSX_BIN = path.join(REPO_ROOT, "node_modules/.bin/tsx");

describe("zealakit setup pack selection", () => {
  it("parses a comma-separated pack list and rejects an unknown pack", () => {
    assert.deepEqual(parseSetupPackList("coding, uxui"), ["coding", "uxui"]);
    assert.deepEqual(parseSetupPackList("3d,3d"), ["3d"]);
    assert.deepEqual(parseSetupPackList("none"), []);
    assert.deepEqual(parseSetupPackList("coding,photo"), {
      error: "Unknown pack 'photo'. Use coding, uxui, multimedia, or 3d.",
    });
  });

  it("plans pack additions and removals from the installed set", () => {
    assert.deepEqual(planPackSync(["coding", "uxui"], ["coding"], ["coding"]), {
      add: ["uxui"],
      remove: [],
      keptOutsideStore: [],
    });
    assert.deepEqual(planPackSync(["coding"], ["coding", "uxui"], ["coding", "uxui"]), {
      add: [],
      remove: ["uxui"],
      keptOutsideStore: [],
    });
    assert.deepEqual(planPackSync(["coding"], ["coding", "3d"], ["coding"]), {
      add: [],
      remove: [],
      keptOutsideStore: ["3d"],
    });
    assert.deepEqual(packRemoveArgs(["uxui"], "/tmp/tools"), [
      "uninstall",
      "--prefix",
      "/tmp/tools",
      "--no-audit",
      "--no-fund",
      "--ignore-scripts",
      "@zealakit/zlk-pack-uxui",
    ]);
  });

  it("pins pack installs to the CLI version and the user tools prefix", () => {
    assert.deepEqual(packInstallArgs(["coding", "3d"], "1.0.0-beta.13", "/tmp/tools"), [
      "install",
      "--prefix",
      "/tmp/tools",
      "--no-audit",
      "--no-fund",
      "--ignore-scripts",
      "@zealakit/zlk-pack-coding@1.0.0-beta.13",
      "@zealakit/zlk-pack-3d@1.0.0-beta.13",
    ]);
  });

  it("prints a dry-run pack plan and rejects an unknown pack without installing", () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "zealakit-setup-packs-"));
    try {
      const planned = spawnSync(
        TSX_BIN,
        [CLI_ENTRY, "setup", "--packs", "coding,uxui", "--dry-run", "--json"],
        {
          cwd: tmp,
          encoding: "utf-8",
          env: { ...process.env, HOME: tmp, XDG_DATA_HOME: path.join(tmp, "data") },
        },
      );
      assert.equal(planned.status, 0, planned.stderr);
      const parsed = JSON.parse(planned.stdout) as { packs: string[]; install: string[] };
      assert.deepEqual(parsed.packs, ["coding", "uxui"]);
      assert.equal(parsed.install.length, 2);
      assert.equal(fs.existsSync(path.join(tmp, "data", "zealakit", "tools")), false);

      const store = path.join(
        tmp,
        "data",
        "zealakit",
        "tools",
        "node_modules",
        "@zealakit",
        "zlk-pack-uxui",
      );
      fs.mkdirSync(store, { recursive: true });
      fs.writeFileSync(path.join(store, "package.json"), '{"name":"@zealakit/zlk-pack-uxui"}\n');
      const changed = spawnSync(
        TSX_BIN,
        [CLI_ENTRY, "setup", "--packs", "coding", "--dry-run", "--json"],
        {
          cwd: tmp,
          encoding: "utf-8",
          env: { ...process.env, HOME: tmp, XDG_DATA_HOME: path.join(tmp, "data") },
        },
      );
      assert.equal(changed.status, 0, changed.stderr);
      const changePlan = JSON.parse(changed.stdout) as { install: string[]; remove: string[] };
      assert.deepEqual(changePlan.remove, ["@zealakit/zlk-pack-uxui"]);
      assert.equal(fs.existsSync(path.join(store, "package.json")), true);

      const rejected = spawnSync(TSX_BIN, [CLI_ENTRY, "setup", "--packs", "photo", "--json"], {
        cwd: tmp,
        encoding: "utf-8",
        env: { ...process.env, HOME: tmp, XDG_DATA_HOME: path.join(tmp, "data") },
      });
      assert.equal(rejected.status, 2);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});
