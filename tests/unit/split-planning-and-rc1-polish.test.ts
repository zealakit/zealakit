import "../register.js";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";

import {
  auditSkillDirectory,
  buildStagePacket,
  resolveYieldDecision,
} from "@zealakit/core/internal";
import { auditProductDocs } from "@zealakit/zlk-sdk/docs";

const REPO_ROOT = path.resolve(import.meta.dirname, "../..");
const CLI_ENTRY = path.join(REPO_ROOT, "packages/cli/src/index.ts");
const TSX_BIN = path.join(REPO_ROOT, "node_modules/.bin/tsx");

function runCli(args: string[], cwd: string) {
  return spawnSync(TSX_BIN, [CLI_ENTRY, ...args], {
    cwd,
    encoding: "utf-8",
    env: {
      ...process.env,
      XDG_CONFIG_HOME: path.join(cwd, ".xdg-cfg"),
      XDG_DATA_HOME: path.join(cwd, ".xdg-data"),
    },
  });
}

function withTempDir(fn: (dir: string) => void): void {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "zk-split-plan-"));
  try {
    fn(dir);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

describe("Plan 11: Split Planning contract & RC1 polish", () => {
  it("discovers master plan.md, legacy plan-*.md, and split docs/product/plans/*.md while excluding root plans/", () => {
    withTempDir((dir) => {
      fs.mkdirSync(path.join(dir, "docs/product/plans"), { recursive: true });
      fs.mkdirSync(path.join(dir, "plans"), { recursive: true });
      fs.mkdirSync(path.join(dir, "plans-02"), { recursive: true });

      fs.writeFileSync(
        path.join(dir, "docs/product/plan.md"),
        "---\nschemaVersion: 1\ndocType: plan\nid: DOC-MASTER\ntitle: Master\nstatus: active\n---\n\n## Executive Contract\n\n- Goal\n\n## Phases & Tasks\n\n- Done\n",
      );
      fs.writeFileSync(
        path.join(dir, "docs/product/plan-auth.md"),
        "---\nschemaVersion: 1\ndocType: plan\nid: DOC-AUTH\ntitle: Auth\nstatus: active\n---\n\n## Executive Contract\n\n- Auth\n\n## Phases & Tasks\n\n- Auth task\n",
      );
      fs.writeFileSync(
        path.join(dir, "docs/product/plans/01-architecture.md"),
        "---\nschemaVersion: 1\ndocType: plan\nid: DOC-01\ntitle: Arch\nstatus: active\n---\n\n## Phases & Tasks\n\n- Task 1\n",
      );
      fs.writeFileSync(
        path.join(dir, "docs/product/plans/ArchPlan.md"),
        "---\nschemaVersion: 1\ndocType: plan\nid: DOC-BAD\ntitle: Bad Name\nstatus: active\n---\n\n## Executive Contract\n\n- Dup\n\n## Phases & Tasks\n\n- Task 2\n",
      );
      fs.writeFileSync(path.join(dir, "plans/root-internal.md"), "# Internal\n");
      fs.writeFileSync(path.join(dir, "plans-02/root-v2.md"), "# Internal v2\n");

      const packet = buildStagePacket(
        "plan",
        dir,
        resolveYieldDecision({ stage: "plan", configMode: "auto" }),
      );
      assert.ok(packet.splitPlanLayout);
      assert.equal(packet.splitPlanLayout.childDir, "docs/product/plans");
      assert.ok(packet.discoveredInputs.planDocs.includes("docs/product/plan.md"));
      assert.ok(packet.discoveredInputs.planDocs.includes("docs/product/plan-auth.md"));
      assert.ok(packet.discoveredInputs.planDocs.includes("docs/product/plans/01-architecture.md"));
      assert.equal(
        packet.discoveredInputs.planDocs.some(
          (p) => p.startsWith("plans/") || p.startsWith("plans-02/"),
        ),
        false,
      );

      const audit = auditProductDocs(dir);
      assert.equal(
        audit.diagnostics.some(
          (d) =>
            d.path === "docs/product/plans/01-architecture.md" &&
            (d.severity === "error" || d.severity === "warn"),
        ),
        false,
        JSON.stringify(audit.diagnostics),
      );
      assert.ok(
        audit.diagnostics.some(
          (d) =>
            d.code === "DOC_CHILD_PLAN_FILENAME" && d.path === "docs/product/plans/ArchPlan.md",
        ),
      );
      assert.ok(
        audit.diagnostics.some(
          (d) =>
            d.code === "DOC_CHILD_PLAN_DUPLICATE_CONTRACT" &&
            d.severity === "info" &&
            d.path === "docs/product/plans/ArchPlan.md",
        ),
      );
      assert.equal(
        audit.diagnostics.some(
          (d) => d.path?.startsWith("plans/") || d.path?.startsWith("plans-02/"),
        ),
        false,
      );
    });
  });

  it("scaffolds split master + child plan via `zealakit plan --init --split --json` without overwriting edits", () => {
    withTempDir((dir) => {
      const first = runCli(["plan", "--init", "--split", "--json"], dir);
      assert.equal(first.status, 0, first.stderr + first.stdout);
      const payload = JSON.parse(first.stdout) as {
        writtenFiles: string[];
        splitPlanLayout: { masterPath: string; childDir: string };
      };
      assert.equal(payload.splitPlanLayout.masterPath, "docs/product/plan.md");
      assert.deepEqual(payload.writtenFiles, [
        "docs/product/plan.md",
        "docs/product/plans/01-foundation.md",
      ]);

      const childPath = path.join(dir, "docs/product/plans/01-foundation.md");
      const childText = fs.readFileSync(childPath, "utf-8");
      assert.equal(childText.includes("## Executive Contract"), false);

      fs.writeFileSync(childPath, "# User Edit\n");
      const second = runCli(["plan", "--init", "--split", "--json"], dir);
      assert.equal(second.status, 0, second.stderr + second.stdout);
      assert.equal(fs.readFileSync(childPath, "utf-8"), "# User Edit\n");
    });
  });

  it("passes security audit on skills/progressive/plan and verifies RC1 polish", () => {
    const audit = auditSkillDirectory(path.join(REPO_ROOT, "skills/progressive/plan"));
    assert.equal(audit.verdict, "pass");
    assert.equal(audit.findings.length, 0, JSON.stringify(audit.findings));

    const cliDev = fs.readFileSync(
      path.join(REPO_ROOT, "internal/discipline-product/src/cli-dev.ts"),
      "utf-8",
    );
    assert.match(cliDev, /delete process\.env\.NODE_PATH/);

    const monitorHtml = fs.readFileSync(path.join(REPO_ROOT, "monitor/index.html"), "utf-8");
    assert.equal(/\bapps\/(?:cli|api|mcp|\{cli,api,mcp\})/.test(monitorHtml), false);
  });
});
