import "../register.js";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, describe, it } from "node:test";

import {
  getPreset,
  listPresets,
  loadConfigDefaults,
  removePreset,
  savePreset,
} from "../../apps/cli/src/presets.js";

const workRoot = fs.mkdtempSync(path.join(os.tmpdir(), "zealakit-edge-cfg-"));
after(() => fs.rmSync(workRoot, { recursive: true, force: true }));

let counter = 0;
function freshDir(label: string): string {
  const dir = path.join(workRoot, `${label}-${++counter}`);
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

describe("Domain F — Config Permissions & Environment Isolation", () => {
  it("reports unreadable config files (EISDIR / EACCES) explicitly rather than misreporting invalid JSON", () => {
    const cfgDir = freshDir("eisdir");
    fs.mkdirSync(path.join(cfgDir, "config.json"));
    const env = { ZEALAKIT_CONFIG_DIR: cfgDir };

    assert.throws(() => listPresets(workRoot, env), /Cannot read /);
    assert.throws(() => loadConfigDefaults(workRoot, env), /Cannot read /);

    if (process.getuid?.() !== 0) {
      const permDir = freshDir("eacces-file");
      const permFile = path.join(permDir, "config.json");
      fs.writeFileSync(permFile, JSON.stringify({ presets: {} }));
      fs.chmodSync(permFile, 0o000);
      try {
        assert.throws(
          () => listPresets(workRoot, { ZEALAKIT_CONFIG_DIR: permDir }),
          /Cannot read .*config\.json/,
        );
      } finally {
        fs.chmodSync(permFile, 0o644);
      }

      const lockedDir = freshDir("eacces-dir");
      const lockedSub = path.join(lockedDir, "sub");
      fs.mkdirSync(lockedSub);
      fs.writeFileSync(path.join(lockedSub, "config.json"), "{}");
      fs.chmodSync(lockedSub, 0o000);
      try {
        assert.throws(
          () => loadConfigDefaults(workRoot, { ZEALAKIT_CONFIG_DIR: lockedSub }),
          /Cannot read /,
        );
      } finally {
        fs.chmodSync(lockedSub, 0o755);
      }
    }
  });

  it("rejects non-object JSON roots and non-object presets/defaults fields", () => {
    for (const badRoot of ["[]", '"hello"', "123", "null", "true"]) {
      const dir = freshDir("bad-root");
      fs.writeFileSync(path.join(dir, "zealakit.config.json"), badRoot);
      assert.throws(
        () => loadConfigDefaults(dir, { ZEALAKIT_CONFIG_DIR: freshDir("empty-cfg") }),
        /root value must be a JSON object/,
      );
    }

    const badPresets = freshDir("bad-presets");
    fs.writeFileSync(
      path.join(badPresets, "zealakit.config.json"),
      JSON.stringify({ presets: [] }),
    );
    assert.throws(
      () => listPresets(badPresets, { ZEALAKIT_CONFIG_DIR: freshDir("empty-cfg") }),
      /"presets" must be an object/,
    );

    const badDefaults = freshDir("bad-defaults");
    fs.writeFileSync(
      path.join(badDefaults, "zealakit.config.json"),
      JSON.stringify({ defaults: "nope" }),
    );
    assert.throws(
      () => loadConfigDefaults(badDefaults, { ZEALAKIT_CONFIG_DIR: freshDir("empty-cfg") }),
      /"defaults" must be an object/,
    );
  });

  it("preserves legacy presets.json if writing the new config.json fails during save or remove", () => {
    const cfgDir = freshDir("legacy-safe");
    const legacyFile = path.join(cfgDir, "presets.json");
    const legacyContent = JSON.stringify({ presets: { old: { template: "next" } } });
    fs.writeFileSync(legacyFile, legacyContent);
    // Make config.json a directory so writeUserPresets fails before legacy cleanup.
    fs.mkdirSync(path.join(cfgDir, "config.json"));
    const env = { ZEALAKIT_CONFIG_DIR: cfgDir };

    assert.throws(
      () => savePreset("fresh", { template: "nuxt" }, env),
      /Cannot read|EISDIR|EACCES|EPERM/,
    );
    assert.equal(fs.readFileSync(legacyFile, "utf-8"), legacyContent);

    assert.throws(() => removePreset("old", env), /Cannot read|EISDIR|EACCES|EPERM/);
    assert.equal(fs.readFileSync(legacyFile, "utf-8"), legacyContent);

    // Removing the blocker restores normal read of legacy presets.
    fs.rmdirSync(path.join(cfgDir, "config.json"));
    assert.equal(getPreset("old", workRoot, env)?.preset.template, "next");
  });
});
