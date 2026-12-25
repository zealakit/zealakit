import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";

import { auditSkillDirectory, inspectInstalledSkills } from "@zealakit/core/internal";

const REPO_ROOT = path.resolve(import.meta.dirname, "../..");

function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);
}

describe("Plan 02: Thin Router, skills/manifest.json & MVP skills", () => {
  it("validates skills/manifest.json structure and mutually exclusive owner/satellite bindings", () => {
    const schema = JSON.parse(
      fs.readFileSync(path.join(REPO_ROOT, "schema/skill-manifest.schema.json"), "utf-8"),
    ) as { additionalProperties: boolean; properties: { manifestVersion: { const: number } } };
    assert.equal(schema.additionalProperties, false);
    assert.equal(schema.properties.manifestVersion.const, 1);

    const manifest = JSON.parse(
      fs.readFileSync(path.join(REPO_ROOT, "skills/manifest.json"), "utf-8"),
    ) as {
      manifestVersion: number;
      skills: Array<{
        id: string;
        command: string;
        owner?: string;
        satellite_package?: string;
        status: string;
        entry: string;
      }>;
    };

    assert.equal(manifest.manifestVersion, 1);
    assert.equal(manifest.skills.length, 10);
    const analyze = manifest.skills.find((s) => s.id === "analyze");
    assert.equal(analyze?.command, "/zlk-analyze");

    for (const entry of manifest.skills) {
      assert.match(entry.command, /^\/zlk-[a-z0-9-]+$/);
      const hasOwner = typeof entry.owner === "string";
      const hasSat = typeof entry.satellite_package === "string";
      assert.notEqual(
        hasOwner,
        hasSat,
        `Skill '${entry.id}' must set exactly one of owner or satellite_package`,
      );
      assert.ok(
        entry.entry.startsWith("skills/"),
        `Entry must stay inside skills/: ${entry.entry}`,
      );
      const resolved = path.resolve(REPO_ROOT, entry.entry);
      assert.ok(fs.existsSync(resolved), `Missing entry file: ${entry.entry}`);
    }

    const uxui = manifest.skills.find((s) => s.id === "uxui");
    assert.equal(uxui?.satellite_package, "@zealakit/zlk-pack-uxui");
    const code = manifest.skills.find((s) => s.id === "code-scaffold");
    assert.equal(code?.satellite_package, "@zealakit/zlk-pack-coding");
  });

  it("enforces combined upfront token budget <= 1000 tokens and <= 20 lines per /zlk-* shim", () => {
    const manifestText = fs.readFileSync(path.join(REPO_ROOT, "skills/manifest.json"), "utf-8");
    const routerText = fs.readFileSync(path.join(REPO_ROOT, "skills/zealakit/SKILL.md"), "utf-8");
    const commandsDir = path.join(REPO_ROOT, "skills/zealakit/commands");
    const shimFiles = fs
      .readdirSync(commandsDir)
      .filter((f) => f.endsWith(".md"))
      .sort();

    assert.equal(shimFiles.length, 10);

    let mvpFrontmatter = "";
    for (const file of shimFiles) {
      const content = fs.readFileSync(path.join(commandsDir, file), "utf-8");
      const lines = content.split(/\r?\n/);
      assert.ok(lines.length <= 20, `${file} exceeds 20 lines (${lines.length})`);
      if (["zlk-analyze.md", "zlk-plan.md", "zlk-review.md", "zlk-uxui.md"].includes(file)) {
        const fm = /^---[\s\S]*?---/.exec(content)?.[0] ?? "";
        mvpFrontmatter += `${fm}\n`;
      }
    }

    const manifestTokens = estimateTokens(JSON.stringify(JSON.parse(manifestText)));
    const routerTokens = estimateTokens(routerText);
    const totalTokens = manifestTokens + routerTokens + estimateTokens(mvpFrontmatter);

    assert.ok(manifestTokens <= 650, `manifest.json too large: ${manifestTokens} tokens`);
    assert.ok(routerText.split(/\r?\n/).length <= 40, "SKILL.md router must stay <= 40 lines");
    assert.ok(routerTokens <= 400, `Thin Router too large: ${routerTokens} tokens`);
    assert.ok(totalTokens <= 1000, `Combined upfront context too large: ${totalTokens} tokens`);
  });

  it("registers analyze, plan, review, workflow progressive skills and passes external security audit", () => {
    const ids = new Set(inspectInstalledSkills(REPO_ROOT).map((s) => s.id));
    for (const id of ["analyze", "plan", "review", "workflow"]) {
      assert.ok(ids.has(id), `Missing progressive skill '${id}'`);
      const dir = path.join(REPO_ROOT, "skills/progressive", id);
      const report = auditSkillDirectory(dir);
      assert.equal(report.verdict, "pass", `Audit failed for ${id}`);
      assert.equal(report.findings.length, 0, JSON.stringify(report.findings));
    }

    const routerAudit = auditSkillDirectory(path.join(REPO_ROOT, "skills/zealakit"));
    assert.equal(routerAudit.verdict, "pass");
    assert.equal(routerAudit.findings.length, 0, JSON.stringify(routerAudit.findings));
  });
});
