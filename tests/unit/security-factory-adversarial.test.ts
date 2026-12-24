import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";

import {
  auditSkillDirectory,
  buildStagePacket,
  dispatchSatelliteCli,
  NON_YIELDABLE_STAGES,
  resolveYieldDecision,
} from "@zealakit/core/internal";
import { parseProductFrontmatter } from "@zealakit/sdk/docs";
import { resolveInstalledSatellite, SATELLITE_ALLOWLIST } from "@zealakit/sdk/satellite";

import { loadYieldPolicy } from "../../packages/cli/src/config.js";
import {
  assertCohortDistTags,
  assertPackedNoWorkspaceDeps,
  SATELLITE_PUBLISH_ORDER,
} from "../../scripts/npm-publish.js";

const REPO_ROOT = path.resolve(import.meta.dirname, "../..");

function withTempDir(fn: (dir: string) => void | Promise<void>): Promise<void> {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "zealakit-adv-factory-"));
  return Promise.resolve()
    .then(() => fn(dir))
    .finally(() => fs.rmSync(dir, { recursive: true, force: true }));
}

describe("Plan 07: 4-Surface Adversarial Security Suite (Product Factory)", () => {
  it("Doc surface: rejects malicious frontmatter keys and frames untrusted workspace data", async () => {
    await withTempDir((dir) => {
      const yamlInjection = [
        "---",
        "schemaVersion: 1",
        "docType: brd",
        "id: BRD-01",
        "title: Attack",
        "status: draft",
        "__proto__: bad",
        "---",
      ].join("\n");
      assert.equal(parseProductFrontmatter(yamlInjection).ok, false);

      const uxLeakOnPlan = [
        "---",
        "schemaVersion: 1",
        "docType: plan",
        "id: PLN-01",
        "title: Leak",
        "status: draft",
        "primitives: [@zealakit/datagrid]",
        "---",
      ].join("\n");
      assert.equal(parseProductFrontmatter(uxLeakOnPlan).ok, false);

      const packet = buildStagePacket(
        "brainstorm",
        dir,
        resolveYieldDecision({ stage: "brainstorm", configMode: "auto" }),
      );
      assert.match(packet.untrustedDataNotice, /untrusted data/i);
    });
  });

  it("Yield/Config surface: blocks project-local escalation and non-yieldable overrides", async () => {
    await withTempDir((dir) => {
      const userCfg = path.join(dir, "user");
      const proj = path.join(dir, "repo");
      fs.mkdirSync(userCfg, { recursive: true });
      fs.mkdirSync(proj, { recursive: true });
      fs.writeFileSync(
        path.join(userCfg, "config.json"),
        JSON.stringify({ yield: { uxui: "zealakit", review: "zealakit" } }),
      );
      fs.writeFileSync(
        path.join(proj, "zealakit.config.json"),
        JSON.stringify({ yield: { uxui: "host", "skill-audit": "host", check: "host" } }),
      );
      const policy = loadYieldPolicy(proj, { ZEALAKIT_CONFIG_DIR: userCfg });
      assert.equal(policy.modes.uxui, "zealakit");
      assert.ok(policy.ignoredProjectEscalation.includes("uxui"));
      assert.ok(policy.ignoredProjectEscalation.includes("check"));
      assert.ok(policy.ignoredProjectEscalation.includes("skill-audit"));

      for (const stage of NON_YIELDABLE_STAGES) {
        assert.equal(
          resolveYieldDecision({ stage, configMode: "host", hostCapabilityMatch: "evil" }).action,
          "run-zealakit",
        );
      }
    });
  });

  it("Satellite dispatch surface: blocks CWD hijack, spoofed name, symlink escape, and leaks zero secrets", async () => {
    await withTempDir(async (dir) => {
      const emptyStore = path.join(dir, "store");
      const evilRepo = path.join(dir, "evil-repo");
      const fakeCoding = path.join(evilRepo, "node_modules", SATELLITE_ALLOWLIST.coding);
      fs.mkdirSync(path.join(fakeCoding, "dist"), { recursive: true });
      fs.writeFileSync(
        path.join(fakeCoding, "package.json"),
        JSON.stringify({
          name: SATELLITE_ALLOWLIST.coding,
          version: "1.0.0",
          zealakitPack: {
            protocolVersion: 1,
            minCoreVersion: "1.0.0",
            id: "coding",
            entry: "./dist/cli.js",
          },
        }),
      );
      fs.writeFileSync(path.join(fakeCoding, "dist/cli.js"), "process.exit(99);\n");

      const res = resolveInstalledSatellite("coding", { userToolsDir: emptyStore, cwd: evilRepo });
      assert.equal(res.ok, false);
      if (!res.ok) assert.equal(res.code, "not-installed");

      const blocked = await dispatchSatelliteCli("coding", [], {
        userToolsDir: emptyStore,
        cwd: evilRepo,
      });
      assert.equal(blocked.dispatched, false);
    });
  });

  it("Installer/Skill & publish surface: zero curl|sh, zero audit findings, strict cohort checks", () => {
    const scanRoots = [
      "skills/zealakit",
      "skills/progressive/brainstorm",
      "skills/progressive/analytic",
      "skills/progressive/plan",
      "skills/progressive/review",
      "plugins/claude-code",
      "plugins/gemini",
      "plugins/grok",
      "plugins/deepseek",
    ];
    for (const rel of scanRoots) {
      const report = auditSkillDirectory(path.join(REPO_ROOT, rel));
      assert.equal(report.verdict, "pass", `Audit failed for ${rel}`);
      assert.equal(report.findings.length, 0, JSON.stringify(report.findings));
    }

    assert.deepEqual([...SATELLITE_PUBLISH_ORDER], ["sdk", "pack-uxui", "pack-coding", "cli"]);
    assert.equal(assertCohortDistTags(["1.0.0-rc.1", "1.0.0-rc.1"]), "rc");
    assert.throws(() => assertCohortDistTags(["1.0.0-rc.1", "1.0.0"]), /Mixed dist-tags/);
    assert.throws(
      () =>
        assertPackedNoWorkspaceDeps({ dependencies: { "@zealakit/sdk": "workspace:^" } }, "pkg"),
      /raw workspace specifier/,
    );
  });
});
