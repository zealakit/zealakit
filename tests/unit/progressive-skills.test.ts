import "../register.js";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, describe, it } from "node:test";

import { createZealakit } from "../../packages/core/src/index.js";
import {
  addProgressiveSkill,
  inspectInstalledSkills,
  upgradeInstalledSkills,
} from "../../packages/core/src/lighthouse/index.js";
import { nodeEcosystem } from "../../packages/ecosystem-node/src/index.js";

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
      ["design-patterns", "system-design"],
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
      plannedPaths.some((p) => p.includes("design-patterns") || p.includes("system-design")),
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
      path.resolve(import.meta.dirname, "../../skills/zealakit/SKILL.md"),
      "utf-8",
    );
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
  });
});
