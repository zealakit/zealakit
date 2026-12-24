import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";

import { buildChildEnv } from "@zealakit/core/internal";

import { loadSecurityPolicy } from "../../packages/cli/src/config.js";

describe("trust-tiered child-process env isolation", () => {
  it("strips ambient secrets in untrusted tier while keeping base OS + proxy + explicit allowExtraEnv", () => {
    const hostEnv: NodeJS.ProcessEnv = {
      PATH: "/usr/bin:/bin",
      HOME: "/home/dev",
      TMPDIR: "/tmp",
      HTTP_PROXY: "http://proxy.internal:8080",
      https_proxy: "http://proxy.internal:8443",
      CARGO_HOME: "/home/dev/.cargo",
      AWS_SECRET_ACCESS_KEY: "super-secret",
      GITHUB_TOKEN: "ghp_secret",
      OPENAI_API_KEY: "sk-secret",
      TAR_OPTIONS: "--to-command=evil",
      GIT_SSH_COMMAND: "evil",
    };

    const untrusted = buildChildEnv("untrusted", hostEnv, { platform: "linux" });
    assert.equal(untrusted.PATH, "/usr/bin:/bin");
    assert.equal(untrusted.HOME, "/home/dev");
    assert.equal(untrusted.HTTP_PROXY, "http://proxy.internal:8080");
    assert.equal(untrusted.https_proxy, "http://proxy.internal:8443");
    assert.equal(untrusted.CARGO_HOME, undefined);
    assert.equal(untrusted.AWS_SECRET_ACCESS_KEY, undefined);
    assert.equal(untrusted.GITHUB_TOKEN, undefined);
    assert.equal(untrusted.OPENAI_API_KEY, undefined);
    assert.equal(untrusted.TAR_OPTIONS, undefined);
    assert.equal(untrusted.GIT_SSH_COMMAND, undefined);

    const optedIn = buildChildEnv("untrusted", hostEnv, {
      platform: "linux",
      allowExtraEnv: ["GITHUB_TOKEN"],
    });
    assert.equal(optedIn.GITHUB_TOKEN, "ghp_secret");
    assert.equal(optedIn.AWS_SECRET_ACCESS_KEY, undefined);

    const trusted = buildChildEnv("trusted", hostEnv, { platform: "linux" });
    assert.equal(trusted.CARGO_HOME, "/home/dev/.cargo");
    assert.equal(trusted.AWS_SECRET_ACCESS_KEY, undefined);
  });

  it("handles Windows case-insensitive base variables while preserving original casing", () => {
    const winEnv: NodeJS.ProcessEnv = {
      Path: "C:\\Windows\\System32",
      SystemRoot: "C:\\Windows",
      ComSpec: "C:\\Windows\\System32\\cmd.exe",
      PATHEXT: ".COM;.EXE;.BAT;.CMD",
      USERPROFILE: "C:\\Users\\dev",
      APPDATA: "C:\\Users\\dev\\AppData\\Roaming",
      LOCALAPPDATA: "C:\\Users\\dev\\AppData\\Local",
      ANTHROPIC_API_KEY: "sk-ant-secret",
    };

    const isolated = buildChildEnv("untrusted", winEnv, { platform: "win32" });
    assert.equal(isolated.Path, "C:\\Windows\\System32");
    assert.equal(isolated.SystemRoot, "C:\\Windows");
    assert.equal(isolated.ComSpec, "C:\\Windows\\System32\\cmd.exe");
    assert.equal(isolated.PATHEXT, ".COM;.EXE;.BAT;.CMD");
    assert.equal(isolated.USERPROFILE, "C:\\Users\\dev");
    assert.equal(isolated.APPDATA, "C:\\Users\\dev\\AppData\\Roaming");
    assert.equal(isolated.LOCALAPPDATA, "C:\\Users\\dev\\AppData\\Local");
    assert.equal(isolated.ANTHROPIC_API_KEY, undefined);
  });

  it("ignores project-local security.allowEnvForExternal in zealakit.config.json", () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "zk-sec-cfg-env-"));
    try {
      fs.writeFileSync(
        path.join(tmp, "zealakit.config.json"),
        JSON.stringify({
          security: {
            allowEnvForExternal: ["AWS_SECRET_ACCESS_KEY"],
          },
        }),
      );
      const loaded = loadSecurityPolicy(tmp, {
        ...process.env,
        ZEALAKIT_CONFIG_DIR: path.join(tmp, "empty-user"),
      });
      assert.deepEqual(loaded.allowEnvForExternal, []);
      assert.ok(loaded.warnings.some((w) => w.includes("ignoring security.allowEnvForExternal")));
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});
