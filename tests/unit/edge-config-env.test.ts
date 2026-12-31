import "../register.js";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, describe, it } from "node:test";

import { loadConfigDefaults } from "../../packages/cli/src/config.js";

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

    assert.throws(() => loadConfigDefaults(workRoot, env), /Cannot read /);

    if (process.getuid?.() !== 0) {
      const permDir = freshDir("eacces-file");
      const permFile = path.join(permDir, "config.json");
      fs.writeFileSync(permFile, JSON.stringify({ defaults: {} }));
      fs.chmodSync(permFile, 0o000);
      try {
        assert.throws(
          () => loadConfigDefaults(workRoot, { ZEALAKIT_CONFIG_DIR: permDir }),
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

  it("rejects non-object JSON roots and non-object defaults fields", () => {
    for (const badRoot of ["[]", '"hello"', "123", "null", "true"]) {
      const dir = freshDir("bad-root");
      fs.writeFileSync(path.join(dir, "zealakit.config.json"), badRoot);
      assert.throws(
        () => loadConfigDefaults(dir, { ZEALAKIT_CONFIG_DIR: freshDir("empty-cfg") }),
        /root value must be a JSON object/,
      );
    }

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

  it("rejects __proto__ / prototype-polluting keys and cannot bypass allowCwdInstall: false", () => {
    const dir = freshDir("proto-bypass");
    fs.writeFileSync(
      path.join(dir, "zealakit.config.json"),
      '{"defaults":{"__proto__":{"install":true,"git":true}}}',
    );
    assert.throws(
      () =>
        loadConfigDefaults(dir, { ZEALAKIT_CONFIG_DIR: freshDir("empty-cfg") }, undefined, {
          allowCwdInstall: false,
        }),
      /forbidden key "__proto__"/,
    );
  });
});
