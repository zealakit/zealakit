import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";

import {
  auditSkillDirectory,
  buildStagePacket,
  collectWorkspaceMicroFacts,
  detectFailureLoopHint,
  resolveYieldDecision,
} from "@zealakit/core/internal";

import { stagePackCoding } from "../../scripts/stage-pack-coding.js";
import { validateJsonSchema } from "../helpers/json-schema.js";

const REPO_ROOT = path.resolve(import.meta.dirname, "../..");

describe("Plan 08a/08b: analytic core distillation & domain pack schemas", () => {
  it("collects bounded workspace micro-facts without running commands", () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "zk-microfacts-"));
    try {
      fs.writeFileSync(path.join(tmp, "pnpm-lock.yaml"), "lockfileVersion: '9.0'\n");
      fs.writeFileSync(
        path.join(tmp, "package.json"),
        JSON.stringify({ scripts: { test: "node --test", build: "tsup", lint: "oxlint" } }),
      );
      const facts = collectWorkspaceMicroFacts(tmp);
      assert.ok(facts.length >= 2 && facts.length <= 12);
      assert.ok(facts.some((f) => f.includes("manager=pnpm")));
      assert.ok(facts.some((f) => f.includes("scripts=test,build,lint")));
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it("detects >= 3 repeated normalized errors and emits a pivot directive", () => {
    const log = [
      "2026-12-24T10:00:01Z Error: ENOENT at line 12",
      "2026-12-24T10:00:02Z Error: ENOENT at line 19",
      "2026-12-24T10:00:03Z Error: ENOENT at line 25",
    ].join("\n");
    const hint = detectFailureLoopHint(log);
    assert.ok(hint !== null);
    assert.match(hint, /3x repeated error/);
    assert.equal(detectFailureLoopHint("single error"), null);
  });

  it("supports --domain game adding docs/product/gdd.md to analyze StagePacket", () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "zk-game-"));
    try {
      const packet = buildStagePacket(
        "analyze",
        tmp,
        resolveYieldDecision({ stage: "analyze", configMode: "auto" }),
        { domain: "game", focus: "all" },
      );
      assert.equal(packet.domain, "game");
      assert.ok(packet.targetArtifacts.includes("docs/product/gdd.md"));
      assert.ok(packet.requiredHeaders.gdd);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it("validates pack-multimedia and pack-3d schemas and stagePackCoding integrity counts", () => {
    const mediaSchema = JSON.parse(
      fs.readFileSync(path.join(REPO_ROOT, "schema/pack-multimedia-plan.schema.json"), "utf-8"),
    ) as Record<string, unknown>;
    assert.deepEqual(
      validateJsonSchema(
        {
          schemaVersion: 1,
          kind: "video",
          approvalRequired: true,
          licenseManifest: "media-output/licenses.json",
          shots: [{ id: "s1", durationSec: 4, description: "Intro title" }],
        },
        mediaSchema,
      ),
      [],
    );

    const sceneSchema = JSON.parse(
      fs.readFileSync(path.join(REPO_ROOT, "schema/pack-3d-scene.schema.json"), "utf-8"),
    ) as Record<string, unknown>;
    assert.deepEqual(
      validateJsonSchema(
        {
          schemaVersion: 1,
          renderer: "blender",
          units: "meters",
          budget: { maxTriangles: 50000, maxTexturePx: 2048, maxFileBytes: 10485760 },
          assets: [{ id: "hero", path: "assets/hero.glb", format: "glb" }],
          approvalRequired: true,
        },
        sceneSchema,
      ),
      [],
    );

    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "zk-stage-stats-"));
    try {
      const staged = path.join(tmp, ".staged");
      const add = stagePackCoding("add", staged);
      assert.equal(add.exists, true);
      assert.ok((add.templatesFiles ?? 0) > 0);
      assert.ok((add.recipesFiles ?? 0) > 0);
      assert.equal(add.symlinksSkipped, 0);
      const rm = stagePackCoding("remove", staged);
      assert.equal(rm.exists, false);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it("ships all 5 analytical pillar references and passes security audit on analyze/plan/review", () => {
    const refsDir = path.join(REPO_ROOT, "skills/progressive/analyze/references");
    for (const file of [
      "stakeholder-register.md",
      "raci-matrix.md",
      "traceability.md",
      "founder-feasibility.md",
      "solution-architecture.md",
      "game-design.md",
    ]) {
      assert.ok(fs.existsSync(path.join(refsDir, file)), `Missing pillar reference ${file}`);
    }
    for (const rel of [
      "skills/progressive/analyze",
      "skills/progressive/plan",
      "skills/progressive/review",
    ]) {
      const report = auditSkillDirectory(path.join(REPO_ROOT, rel));
      assert.equal(report.verdict, "pass", `Audit failed for ${rel}`);
      assert.equal(report.findings.length, 0, JSON.stringify(report.findings));
    }
    const reviewSkill = fs.readFileSync(
      path.join(REPO_ROOT, "skills/progressive/review/SKILL.md"),
      "utf-8",
    );
    for (const section of [
      "Executive Verdict",
      "Security Findings",
      "Doc & Spec Traceability",
      "Quality & Test Matrix",
      "Performance Budgets",
      "Remaining Risks & Unverified Items",
    ]) {
      assert.ok(reviewSkill.includes(section), `review/SKILL.md missing section '${section}'`);
    }
  });
});
