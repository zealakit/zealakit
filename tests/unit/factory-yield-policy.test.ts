import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";

import {
  inspectCompanionHarness,
  NON_YIELDABLE_STAGES,
  resolveYieldDecision,
} from "@zealakit/core/internal";

import { loadYieldPolicy } from "../../packages/cli/src/config.js";

function withTempDir(fn: (dir: string) => void): void {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "zealakit-yield-test-"));
  try {
    fn(dir);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

describe("Plan 03: Host-First Yielding & Non-Escalating Config Policy", () => {
  it("enforces 3-tier decision priority and exact 1-line yield notice", () => {
    const forced = resolveYieldDecision({
      stage: "uxui",
      explicitForceZealakit: true,
      configMode: "host",
      hostCapabilityMatch: "host-design-plugin",
    });
    assert.equal(forced.action, "run-zealakit");
    assert.equal(forced.source, "explicit-command");

    const userHost = resolveYieldDecision({
      stage: "uxui",
      configMode: "host",
      configSource: "user-config",
      hostCapabilityMatch: "host design plugin",
    });
    assert.equal(userHost.action, "yield-host");
    assert.equal(
      userHost.notice,
      "[Zealakit] Yielded 'uxui' to host design plugin. Use /zlk-uxui to force.",
    );

    const autoYield = resolveYieldDecision({
      stage: "uxui",
      configMode: "auto",
      hostCapabilityMatch: "host design plugin",
      hostCapabilitySource: "auto-runtime",
    });
    assert.equal(autoYield.action, "yield-host");
    assert.equal(autoYield.source, "auto-runtime");

    const failSafe = resolveYieldDecision({ stage: "uxui", configMode: "auto" });
    assert.equal(failSafe.action, "run-zealakit");
    assert.equal(failSafe.source, "default");
  });

  it("refuses to yield non-yieldable security and compliance gates", () => {
    for (const stage of NON_YIELDABLE_STAGES) {
      const decision = resolveYieldDecision({
        stage,
        configMode: "host",
        hostCapabilityMatch: "any-plugin",
      });
      assert.equal(decision.action, "run-zealakit");
      assert.equal(decision.source, "non-yieldable");
    }
  });

  it("ignores project-local host escalation and rejects prototype-pollution keys", () => {
    withTempDir((tmp) => {
      const userCfgDir = path.join(tmp, "user-cfg");
      const projDir = path.join(tmp, "project");
      fs.mkdirSync(userCfgDir, { recursive: true });
      fs.mkdirSync(projDir, { recursive: true });

      fs.writeFileSync(
        path.join(userCfgDir, "config.json"),
        JSON.stringify({ yield: { uxui: "zealakit" } }),
      );
      fs.writeFileSync(
        path.join(projDir, "zealakit.config.json"),
        JSON.stringify({ yield: { uxui: "host", check: "host" } }),
      );

      const loaded = loadYieldPolicy(projDir, { ZEALAKIT_CONFIG_DIR: userCfgDir });
      assert.equal(loaded.modes.uxui, "zealakit");
      assert.deepEqual(loaded.ignoredProjectEscalation, ["uxui", "check"]);
      assert.equal(loaded.warnings.length, 2);

      // Prototype-pollution key rejected
      const evilCfg = path.join(tmp, "evil.json");
      fs.writeFileSync(evilCfg, '{"yield":{"__proto__":"host"}}');
      assert.throws(() => loadYieldPolicy(projDir, { ZEALAKIT_CONFIG_DIR: userCfgDir }, evilCfg));
    });
  });

  it("hardens inspectCompanionHarness against escaping symlinks and reports audit status", () => {
    withTempDir((tmp) => {
      const projDir = path.join(tmp, "proj");
      const outside = path.join(tmp, "outside");
      const fakeHome = path.join(tmp, "home");
      fs.mkdirSync(path.join(projDir, ".claude/skills"), { recursive: true });
      fs.mkdirSync(outside, { recursive: true });
      fs.mkdirSync(path.join(fakeHome, ".claude/plugins/graphify"), { recursive: true });

      fs.symlinkSync(outside, path.join(projDir, ".claude/skills/uxui"));
      fs.mkdirSync(path.join(projDir, ".agents/skills/ba"), { recursive: true });
      fs.writeFileSync(path.join(projDir, ".agents/skills/ba/SKILL.md"), "# BA\nClean guidance.\n");

      const found = inspectCompanionHarness(projDir, fakeHome);
      assert.equal(
        found.some((p) => p.id === "uxui"),
        false,
      );

      const ba = found.find((p) => p.id === "ba");
      assert.equal(ba?.scope, "workspace");
      assert.equal(ba?.audited, true);
      assert.equal(ba?.auditVerdict, "pass");

      const graphify = found.find((p) => p.id === "graphify");
      assert.equal(graphify?.scope, "global-advisory");
      assert.equal(graphify?.audited, false);
    });
  });
});
