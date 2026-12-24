import "../register.js";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, describe, it } from "node:test";

import { createZealakit } from "../../internal/core/src/index.js";
import {
  addProgressiveSkill,
  inspectCompanionHarness,
  inspectInstalledSkills,
  upgradeInstalledSkills,
} from "../../internal/core/src/lighthouse/index.js";
import { nodeEcosystem } from "../../packages/pack-coding/ecosystems/node/src/index.js";

const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "zealakit-prog-skills-"));
after(() => fs.rmSync(tmpRoot, { recursive: true, force: true }));

describe("Progressive skills & harness non-interference", () => {
  it("lists, installs, protects user edits, and never touches foreign harness files", () => {
    const projDir = path.join(tmpRoot, "app");
    fs.mkdirSync(path.join(projDir, ".agents/skills/custom-harness"), { recursive: true });
    fs.mkdirSync(path.join(projDir, ".cursor/rules"), { recursive: true });
    fs.mkdirSync(path.join(projDir, ".claude"), { recursive: true });

    const foreignSkill = path.join(projDir, ".agents/skills/custom-harness/SKILL.md");
    const cursorRule = path.join(projDir, ".cursor/rules/team.mdc");
    const claudeCfg = path.join(projDir, ".claude/settings.json");
    fs.writeFileSync(foreignSkill, "# Custom Harness Skill\n", "utf-8");
    fs.writeFileSync(cursorRule, "# Cursor Team Rule\n", "utf-8");
    fs.writeFileSync(claudeCfg, '{"custom":true}\n', "utf-8");

    const before = inspectInstalledSkills(projDir);
    assert.deepEqual(
      before.map((s) => s.id),
      [
        "design-patterns",
        "system-design",
        "grill-me",
        "analyze",
        "plan",
        "review",
        "workflow",
        "terse-chat",
      ],
    );
    assert.equal(
      before.every((s) => !s.installed),
      true,
    );

    const added = addProgressiveSkill(projDir, "design-patterns");
    assert.equal(added.ok, true);
    assert.equal(added.id, "design-patterns");
    assert.ok(fs.existsSync(path.join(projDir, ".agents/skills/design-patterns/SKILL.md")));
    assert.ok(fs.existsSync(path.join(projDir, ".agents/skills/design-patterns/reference.md")));

    // Existing .cursor directory must remain untouched (not replaced by symlink).
    assert.equal(fs.lstatSync(path.join(projDir, ".cursor")).isSymbolicLink(), false);
    assert.equal(fs.readFileSync(foreignSkill, "utf-8"), "# Custom Harness Skill\n");
    assert.equal(fs.readFileSync(cursorRule, "utf-8"), "# Cursor Team Rule\n");
    assert.equal(fs.readFileSync(claudeCfg, "utf-8"), '{"custom":true}\n');

    // User edits SKILL.md -> upgrade skips unless --force is passed.
    const installedSkillMd = path.join(projDir, ".agents/skills/design-patterns/SKILL.md");
    fs.writeFileSync(installedSkillMd, "# User customized\n", "utf-8");

    const skippedReport = upgradeInstalledSkills(projDir, { policy: "auto" });
    const dpSkipped = skippedReport.items.find((i) => i.id === "design-patterns");
    assert.equal(dpSkipped?.status, "skipped-modified");
    assert.equal(fs.readFileSync(installedSkillMd, "utf-8"), "# User customized\n");

    const forcedReport = upgradeInstalledSkills(projDir, { policy: "auto", force: true });
    const dpForced = forcedReport.items.find((i) => i.id === "design-patterns");
    assert.equal(dpForced?.status, "upgraded");
    assert.ok(fs.readFileSync(installedSkillMd, "utf-8").includes("Design Patterns"));

    // Foreign harness files remain untouched even after --force upgrade.
    assert.equal(fs.readFileSync(foreignSkill, "utf-8"), "# Custom Harness Skill\n");
    assert.equal(fs.readFileSync(cursorRule, "utf-8"), "# Cursor Team Rule\n");
    assert.equal(fs.readFileSync(claudeCfg, "utf-8"), '{"custom":true}\n');
  });

  it("never stamps .zealakit-skill.json on an unmanaged foreign skill folder and rejects marker path traversal", () => {
    const projDir = path.join(tmpRoot, "unmanaged");
    const targetDir = path.join(projDir, ".agents/skills/system-design");
    fs.mkdirSync(targetDir, { recursive: true });
    fs.writeFileSync(path.join(targetDir, "SKILL.md"), "# Team custom system-design\n", "utf-8");

    const addRes = addProgressiveSkill(projDir, "system-design");
    assert.deepEqual(addRes.files, []);
    assert.deepEqual(addRes.skippedFiles, [
      ".agents/skills/system-design/SKILL.md",
      ".agents/skills/system-design/reference.md",
    ]);
    assert.equal(fs.existsSync(path.join(targetDir, ".zealakit-skill.json")), false);

    // Malicious marker with path traversal in fileHashes must be treated as modified/untrusted.
    fs.writeFileSync(
      path.join(targetDir, ".zealakit-skill.json"),
      JSON.stringify({
        managedBy: "zealakit",
        id: "system-design",
        version: "0.1.0",
        fileHashes: { "../../../../etc/passwd": "fake" },
      }),
      "utf-8",
    );
    const inspected = inspectInstalledSkills(projDir).find((s) => s.id === "system-design");
    assert.equal(inspected?.modifiedByUser, true);
  });

  it("keeps default create scaffolds free of progressive skills and ships SKILL.md + reference.md for both", () => {
    const zealakit = createZealakit({ ecosystems: [nodeEcosystem] });
    const plan = zealakit.scaffold.plan({
      projectName: "lean-app",
      templateId: "vite-react",
      recipeIds: [],
    });
    const plannedPaths = plan.files.map((f) => f.path);
    assert.equal(
      plannedPaths.some(
        (p) =>
          p.includes("design-patterns") || p.includes("system-design") || p.includes("terse-chat"),
      ),
      false,
    );

    const freshDir = path.join(tmpRoot, "both-skills");
    const dp = addProgressiveSkill(freshDir, "design-patterns");
    const sd = addProgressiveSkill(freshDir, "system-design");
    assert.deepEqual(dp.files, [
      ".agents/skills/design-patterns/SKILL.md",
      ".agents/skills/design-patterns/reference.md",
    ]);
    assert.deepEqual(sd.files, [
      ".agents/skills/system-design/SKILL.md",
      ".agents/skills/system-design/reference.md",
    ]);

    const dpRef = fs.readFileSync(
      path.join(freshDir, ".agents/skills/design-patterns/reference.md"),
      "utf-8",
    );
    assert.ok(dpRef.includes("Singleton"));
    assert.ok(dpRef.includes("Flyweight"));
    assert.ok(dpRef.includes("Visitor"));
    assert.ok(dpRef.includes("Interpreter"));

    const sdSkill = fs.readFileSync(
      path.join(freshDir, ".agents/skills/system-design/SKILL.md"),
      "utf-8",
    );
    assert.ok(sdSkill.includes("Modular Monolith"));
    assert.ok(sdSkill.includes("[Unverified — confirm with user]"));
    assert.ok(sdSkill.includes("Stage 1"));
    assert.ok(sdSkill.includes("Stage 2"));
    assert.ok(sdSkill.includes("Phase A"));
    assert.ok(sdSkill.includes("Phase B"));
    assert.ok(sdSkill.includes("Stop Condition"));
    assert.ok(sdSkill.includes("System Design Evaluation Rubric"));
    assert.ok(sdSkill.includes("Requirement & Domain Fit"));
    assert.ok(sdSkill.includes("Data & State Modeling"));
    assert.ok(sdSkill.includes("Scalability & Bottleneck Awareness"));
    assert.ok(sdSkill.includes("Maintainability & Modularity"));
    assert.ok(sdSkill.includes("Operational & Deployment Simplicity"));
    assert.ok(sdSkill.includes("Security & Reliability Baseline"));
    assert.ok(sdSkill.includes("<= 2"));
    assert.ok(sdSkill.includes("does not currently scaffold full microservices topologies"));

    const sdRef = fs.readFileSync(
      path.join(freshDir, ".agents/skills/system-design/reference.md"),
      "utf-8",
    );
    assert.ok(sdRef.includes("System Design Evaluation Rubric — Scoring Anchors & Red Flags"));
    assert.ok(sdRef.includes("1–2 (Blocked / Red Flag)"));
    assert.ok(sdRef.includes("4–5 (Strong)"));

    const dpSkill = fs.readFileSync(
      path.join(freshDir, ".agents/skills/design-patterns/SKILL.md"),
      "utf-8",
    );
    assert.ok(dpSkill.includes("Stage 1"));
    assert.ok(dpSkill.includes("Stage 2"));
    assert.ok(dpSkill.includes("Never lead with technical buzzwords"));
    assert.ok(dpSkill.includes("Changed:"));
    assert.ok(sdSkill.includes("Changed:"));

    const coreSkill = fs.readFileSync(
      path.resolve(import.meta.dirname, "../../skills/zealakit/reference.md"),
      "utf-8",
    );
    assert.ok(coreSkill.includes("Two-Phase Discovery Gate"));
    assert.ok(coreSkill.includes("Tech & Topology Evaluation"));
    assert.ok(coreSkill.includes("UI Prototype / Demo Only"));
    assert.ok(coreSkill.includes("All-in-One Monolith"));
    assert.ok(coreSkill.includes("monorepo"));
    assert.ok(coreSkill.includes("polyrepo"));
    assert.ok(coreSkill.includes("does not scaffold full microservices topologies by default"));
    assert.ok(coreSkill.includes("System Design Evaluation Rubric"));
    assert.ok(coreSkill.includes("Terse Reporting Discipline"));
    assert.ok(coreSkill.includes("Changed:"));
    assert.ok(coreSkill.includes("Verified:"));
    assert.ok(coreSkill.includes("Notes / Next:"));

    // Deleting reference.md is detected as missing bundled file and planned/restored cleanly.
    const sdRefPath = path.join(freshDir, ".agents/skills/system-design/reference.md");
    fs.rmSync(sdRefPath);
    const markerPath = path.join(freshDir, ".agents/skills/system-design/.zealakit-skill.json");
    const marker = JSON.parse(fs.readFileSync(markerPath, "utf-8")) as {
      fileHashes: Record<string, string>;
    };
    delete marker.fileHashes["reference.md"];
    fs.writeFileSync(markerPath, JSON.stringify(marker, null, 2), "utf-8");

    const statusMissing = inspectInstalledSkills(freshDir).find((s) => s.id === "system-design");
    assert.equal(statusMissing?.updateAvailable, true);

    const dryUpgrade = upgradeInstalledSkills(freshDir, {
      id: "system-design",
      policy: "notify",
      dryRun: true,
    });
    assert.deepEqual(dryUpgrade.items[0]?.files, [
      ".agents/skills/system-design/SKILL.md",
      ".agents/skills/system-design/reference.md",
    ]);

    const realUpgrade = upgradeInstalledSkills(freshDir, {
      id: "system-design",
      policy: "auto",
      dryRun: false,
    });
    assert.equal(realUpgrade.items[0]?.status, "upgraded");
    assert.equal(fs.existsSync(sdRefPath), true);

    // Editing reference.md specifically reports reference.md in skippedFiles.
    fs.writeFileSync(sdRefPath, "# Custom reference\n", "utf-8");
    const skippedRef = upgradeInstalledSkills(freshDir, { id: "system-design", policy: "auto" });
    assert.equal(skippedRef.items[0]?.status, "skipped-modified");
    assert.deepEqual(skippedRef.items[0]?.skippedFiles, [
      ".agents/skills/system-design/reference.md",
    ]);

    // Older installed marker version (e.g. 1.0.0) triggers updateAvailable and upgrades cleanly when unmodified.
    const v1Dir = path.join(tmpRoot, "v1-upgrade");
    addProgressiveSkill(v1Dir, "system-design");
    const v1MarkerPath = path.join(v1Dir, ".agents/skills/system-design/.zealakit-skill.json");
    const v1Marker = JSON.parse(fs.readFileSync(v1MarkerPath, "utf-8")) as {
      version: string;
    };
    v1Marker.version = "1.0.0";
    fs.writeFileSync(v1MarkerPath, JSON.stringify(v1Marker, null, 2), "utf-8");
    const v1Status = inspectInstalledSkills(v1Dir).find((s) => s.id === "system-design");
    assert.equal(v1Status?.updateAvailable, true);
    const v1Upgraded = upgradeInstalledSkills(v1Dir, { id: "system-design", policy: "auto" });
    assert.equal(v1Upgraded.items[0]?.status, "upgraded");
    assert.equal(v1Upgraded.items[0]?.fromVersion, "1.0.0");
    assert.equal(v1Upgraded.items[0]?.toVersion, "1.1.0");
  });

  it("registers grill-me progressive skill, detects companion harness plugins like graphify, and routes underspecified prompts", () => {
    const dir = path.join(tmpRoot, "companion-harness");
    const fakeHome = path.join(tmpRoot, "fake-home");
    fs.mkdirSync(path.join(dir, ".claude/skills/grill-me"), { recursive: true });
    fs.mkdirSync(path.join(fakeHome, ".claude/plugins/graphify"), { recursive: true });

    const addedGrill = addProgressiveSkill(dir, "grill-me");
    assert.equal(addedGrill.ok, true);
    assert.ok(fs.existsSync(path.join(dir, ".agents/skills/grill-me/SKILL.md")));
    assert.ok(fs.existsSync(path.join(dir, ".agents/skills/grill-me/reference.md")));

    const plugins = inspectCompanionHarness(dir, fakeHome);
    assert.ok(plugins.some((p) => p.id === "grill-me" && p.kind === "skill"));
    assert.ok(plugins.some((p) => p.id === "graphify" && p.kind === "tool"));

    const coreSkill = fs.readFileSync(
      path.resolve(import.meta.dirname, "../../skills/zealakit/reference.md"),
      "utf-8",
    );
    assert.match(coreSkill, /No Silent Default Bypass/);
    assert.match(coreSkill, /Step 1 — 1-Turn Adaptive Discovery Router/);
    assert.match(coreSkill, /Step 2 — System Design & Tech Stack Approval/);
    assert.match(coreSkill, /Honor active companion `lighthouse` plugins/);
    assert.match(coreSkill, /Always-On Token Economy/);
  });
});
