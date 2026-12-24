import "../register.js";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";

import {
  auditSkillDirectory,
  computeResourceBudget,
  partitionSubagentQueue,
  type ResourceBudget,
} from "@zealakit/core/internal";

const REPO_ROOT = path.resolve(import.meta.dirname, "../..");
const CLI_ENTRY = path.join(REPO_ROOT, "packages/cli/src/index.ts");
const TSX_BIN = path.join(REPO_ROOT, "node_modules/.bin/tsx");
const GIB = 1024 * 1024 * 1024;

function runCli(args: string[], cwd: string, extraEnv: Record<string, string> = {}) {
  return spawnSync(TSX_BIN, [CLI_ENTRY, ...args], {
    cwd,
    encoding: "utf-8",
    env: {
      ...process.env,
      HOME: cwd,
      XDG_CONFIG_HOME: path.join(cwd, ".xdg-cfg"),
      XDG_DATA_HOME: path.join(cwd, ".xdg-data"),
      ...extraEnv,
    },
  });
}

describe("Resource-aware sub-agent concurrency guard", () => {
  it("falls back to sequential (1) on 8 GiB constrained host", () => {
    const budget = computeResourceBudget({
      weight: "standard",
      env: {},
      snapshot: {
        totalMem: 8 * GIB,
        freeMem: 3 * GIB,
        availableParallelism: 8,
      },
    });
    assert.equal(budget.reserveMem, 2.5 * GIB);
    assert.equal(budget.effectiveMaxSubagents, 1);
    assert.equal(budget.mode, "sequential");
    assert.match(budget.reason, /insufficient-memory-headroom|low-free-memory/);
  });

  it("falls back to sequential (1) on 16 GiB busy host below reserve", () => {
    const budget = computeResourceBudget({
      weight: "light",
      env: {},
      snapshot: {
        totalMem: 16 * GIB,
        freeMem: 3.5 * GIB,
        availableParallelism: 8,
      },
    });
    assert.equal(budget.reserveMem, 4 * GIB);
    assert.equal(budget.effectiveMaxSubagents, 1);
    assert.equal(budget.mode, "sequential");
    assert.match(budget.reason, /low-free-memory/);
  });

  it("scales safely on 16 GiB idle host while serializing heavy tasks to 1", () => {
    const idleStandard = computeResourceBudget({
      weight: "standard",
      env: {},
      snapshot: {
        totalMem: 16 * GIB,
        freeMem: 12 * GIB,
        availableParallelism: 8,
      },
    });
    assert.equal(idleStandard.reserveMem, 4 * GIB);
    assert.equal(idleStandard.memCap, 4);
    assert.equal(idleStandard.cpuCap, 4);
    assert.equal(idleStandard.effectiveMaxSubagents, 4);
    assert.equal(idleStandard.mode, "parallel");

    const idleHeavy = computeResourceBudget({
      weight: "heavy",
      env: {},
      snapshot: {
        totalMem: 16 * GIB,
        freeMem: 12 * GIB,
        availableParallelism: 8,
      },
    });
    assert.equal(idleHeavy.effectiveMaxSubagents, 1);
    assert.equal(idleHeavy.mode, "sequential");
    assert.match(idleHeavy.reason, /heavy-task-serialized/);
  });

  it("scales on 64 GiB workstation and respects CPU, ZEALAKIT_MAX_SUBAGENTS, and ZEALAKIT_MIN_FREE_MEM_GB", () => {
    const workstation = computeResourceBudget({
      weight: "standard",
      env: {},
      snapshot: {
        totalMem: 64 * GIB,
        freeMem: 48 * GIB,
        availableParallelism: 16,
      },
    });
    assert.equal(workstation.reserveMem, 16 * GIB);
    assert.equal(workstation.memCap, 16);
    assert.equal(workstation.cpuCap, 8);
    assert.equal(workstation.effectiveMaxSubagents, 8);
    assert.match(workstation.reason, /capped-by-cpu/);

    const envCapped = computeResourceBudget({
      weight: "light",
      env: { ZEALAKIT_MAX_SUBAGENTS: "3", ZEALAKIT_MIN_FREE_MEM_GB: "20" },
      snapshot: {
        totalMem: 64 * GIB,
        freeMem: 48 * GIB,
        availableParallelism: 16,
      },
    });
    assert.equal(envCapped.reserveMem, 20 * GIB);
    assert.equal(envCapped.hardCap, 3);
    assert.equal(envCapped.effectiveMaxSubagents, 3);
    assert.match(envCapped.reason, /capped-by-hard-cap/);

    // Monotonic narrowing: CLI maxAgents and env hardCap take the smaller value.
    const monoCap = computeResourceBudget({
      weight: "light",
      maxAgents: 5,
      env: { ZEALAKIT_MAX_SUBAGENTS: "2" },
      snapshot: {
        totalMem: 64 * GIB,
        freeMem: 48 * GIB,
        availableParallelism: 16,
      },
    });
    assert.equal(monoCap.hardCap, 2);
    assert.equal(monoCap.effectiveMaxSubagents, 2);

    const monoCliWins = computeResourceBudget({
      weight: "light",
      maxAgents: 1,
      env: { ZEALAKIT_MAX_SUBAGENTS: "4" },
      snapshot: {
        totalMem: 64 * GIB,
        freeMem: 48 * GIB,
        availableParallelism: 16,
      },
    });
    assert.equal(monoCliWins.hardCap, 1);
    assert.equal(monoCliWins.effectiveMaxSubagents, 1);

    // Extreme ZEALAKIT_MIN_FREE_MEM_GB values never produce Infinity/0/NaN.
    const hugeReserve = computeResourceBudget({
      weight: "standard",
      env: { ZEALAKIT_MIN_FREE_MEM_GB: "1e308" },
      snapshot: {
        totalMem: 64 * GIB,
        freeMem: 48 * GIB,
        availableParallelism: 16,
      },
    });
    assert.ok(Number.isFinite(hugeReserve.reserveMem));
    assert.equal(hugeReserve.effectiveMaxSubagents, 1);

    const tinyReserve = computeResourceBudget({
      weight: "standard",
      env: { ZEALAKIT_MIN_FREE_MEM_GB: "1e-300" },
      snapshot: {
        totalMem: 64 * GIB,
        freeMem: 48 * GIB,
        availableParallelism: 16,
      },
    });
    assert.ok(Number.isFinite(tinyReserve.reserveMem));
    assert.ok(tinyReserve.reserveMem >= 1);

    // NaN / Infinity snapshots and non-finite queue caps fail safely to sequential.
    const badSnap = computeResourceBudget({
      weight: "toString" as never,
      env: {},
      snapshot: {
        totalMem: Number.NaN,
        freeMem: Number.POSITIVE_INFINITY,
        availableParallelism: Number.NaN,
      },
    });
    assert.equal(badSnap.weight, "standard");
    assert.equal(badSnap.effectiveMaxSubagents, 1);
    assert.ok(Number.isFinite(badSnap.reserveMem));

    const workstationHeavy = computeResourceBudget({
      weight: "heavy",
      env: {},
      snapshot: {
        totalMem: 64 * GIB,
        freeMem: 48 * GIB,
        availableParallelism: 16,
      },
    });
    assert.equal(workstationHeavy.memCap, 8);
    assert.equal(workstationHeavy.effectiveMaxSubagents, 8);
  });

  it("partitions excess tasks into sequential queue batches cleanly", () => {
    const q = partitionSubagentQueue(["a", "b", "c", "d", "e"], 2);
    assert.equal(q.maxConcurrent, 2);
    assert.deepEqual(q.batches, [["a", "b"], ["c", "d"], ["e"]]);
    assert.equal(q.queuedCount, 3);

    const seq = partitionSubagentQueue(["a", "b", "c"], 0);
    assert.equal(seq.maxConcurrent, 1);
    assert.deepEqual(seq.batches, [["a"], ["b"], ["c"]]);
    assert.equal(seq.queuedCount, 2);

    const nanCap = partitionSubagentQueue(["a", "b", "c"], Number.NaN);
    assert.equal(nanCap.maxConcurrent, 1);
    assert.deepEqual(nanCap.batches, [["a"], ["b"], ["c"]]);

    const infCap = partitionSubagentQueue(["a", "b"], Number.POSITIVE_INFINITY);
    assert.equal(infCap.maxConcurrent, 1);
    assert.deepEqual(infCap.batches, [["a"], ["b"]]);
  });

  it("emits resourceBudget in info --protocol --json, workflow --json, and review --json with zero dotfiles", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "zk-res-guard-"));
    try {
      const protoRes = runCli(["info", "--protocol", "--json"], dir, {
        ZEALAKIT_MAX_SUBAGENTS: "2",
      });
      assert.equal(protoRes.status, 0, protoRes.stderr);
      const proto = JSON.parse(protoRes.stdout) as { resourceBudget: ResourceBudget };
      assert.ok(proto.resourceBudget.effectiveMaxSubagents <= 2);
      assert.ok(proto.resourceBudget.effectiveMaxSubagents >= 1);
      assert.equal(typeof proto.resourceBudget.freeMem, "number");
      assert.equal(typeof proto.resourceBudget.reserveMem, "number");
      assert.equal(typeof proto.resourceBudget.reason, "string");

      const wfRes = runCli(
        [
          "workflow",
          "--steps",
          "analyze,plan,coding,review",
          "--max-agents",
          "2",
          "--task-weight",
          "heavy",
          "--dry-run",
          "--json",
        ],
        dir,
      );
      assert.equal(wfRes.status, 0, wfRes.stderr + wfRes.stdout);
      const wf = JSON.parse(wfRes.stdout) as {
        resourceBudget: ResourceBudget;
        executionQueue: { maxConcurrent: number; batches: string[][]; queuedCount: number };
      };
      assert.equal(wf.resourceBudget.weight, "heavy");
      assert.ok(wf.resourceBudget.effectiveMaxSubagents <= 2);
      assert.equal(wf.executionQueue.maxConcurrent, wf.resourceBudget.effectiveMaxSubagents);
      assert.equal(wf.executionQueue.batches.flat().length, 4);

      const badWeight = runCli(["workflow", "--task-weight", "mega", "--json"], dir);
      assert.equal(badWeight.status, 2);

      const revRes = runCli(["review", "--max-agents", "1", "--json"], dir);
      assert.equal(revRes.status, 0, revRes.stderr + revRes.stdout);
      const rev = JSON.parse(revRes.stdout) as {
        review: { resourceBudget: ResourceBudget };
      };
      assert.equal(rev.review.resourceBudget.weight, "light");
      assert.equal(rev.review.resourceBudget.effectiveMaxSubagents, 1);

      const badMax = runCli(["review", "--max-agents", "0", "--json"], dir);
      assert.equal(badMax.status, 2);

      const unsafeMax = runCli(["review", "--max-agents", "99999999999999999999", "--json"], dir);
      assert.equal(unsafeMax.status, 2);

      const emptyBranch = runCli(["workflow", "--branch", "", "--json"], dir);
      assert.equal(emptyBranch.status, 2);

      // Zero dotfiles created inside target workspace.
      assert.equal(fs.existsSync(path.join(dir, ".zlak-flow")), false);
      assert.equal(fs.existsSync(path.join(dir, ".zealakit")), false);

      // Skill audits remain 0 findings after documentation updates.
      for (const rel of [
        "skills/zealakit",
        "skills/progressive/workflow",
        "skills/progressive/review",
      ]) {
        const audit = auditSkillDirectory(path.join(REPO_ROOT, rel));
        assert.equal(audit.verdict, "pass", `Audit failed for ${rel}`);
        assert.equal(audit.findings.length, 0, JSON.stringify(audit.findings));
      }
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
