import "../register.js";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";

import {
  BUILTIN_EXTERNAL_TOOLS,
  createExternalToolCatalog,
  getExternalTool,
  getProgressiveSkill,
  listExternalTools,
  listProgressiveSkills,
  recommendLighthouse,
  resolveBundledProgressiveSkillDir,
} from "../../internal/core/src/lighthouse/index.js";

describe("Lighthouse external tools catalog", () => {
  it("includes the curated external tools with required metadata", () => {
    const tools = listExternalTools();
    const ids = tools.map((t) => t.id);
    assert.deepEqual(ids, ["graphify", "archify", "dify", "sculta"]);

    for (const removed of [
      "open-code-review",
      "token-economizer",
      "ponytail",
      "claude-bughunter",
      "diffy",
    ]) {
      assert.equal(getExternalTool(removed), undefined, `Expected '${removed}' to be removed`);
    }

    for (const tool of BUILTIN_EXTERNAL_TOOLS) {
      assert.ok(tool.name.length > 0);
      assert.ok(tool.repoUrl.startsWith("https://github.com/"));
      assert.ok(tool.summary.length > 0);
      assert.ok(tool.whenToUse.length > 0);
      assert.ok(tool.setupGuide.steps.length > 0);
      assert.ok(tool.agentWorkflowHint.length > 0);
    }
  });

  it("filters by category and looks up individual tools", () => {
    const tokenTools = listExternalTools({ category: "token-optimization" });
    assert.deepEqual(
      tokenTools.map((t) => t.id),
      ["graphify"],
    );
    const archTools = listExternalTools({ category: "architecture" });
    assert.deepEqual(
      archTools.map((t) => t.id),
      ["archify"],
    );
    assert.equal(getExternalTool("archify")?.repoUrl, "https://github.com/tt-a1i/archify");
    assert.equal(getExternalTool("graphify")?.repoUrl, "https://github.com/Graphify-Labs/graphify");
    assert.equal(getExternalTool("dify")?.category, "ai-platform");
    assert.equal(getExternalTool("dify")?.repoUrl, "https://github.com/langgenius/dify");
    const modelingTools = listExternalTools({ category: "3d-modeling" });
    assert.deepEqual(
      modelingTools.map((t) => t.id),
      ["sculta"],
    );
    assert.equal(getExternalTool("sculta")?.repoUrl, "https://github.com/wrong-nebula/sculta");
    assert.equal(getExternalTool("sculta")?.releaseSource.kind, "npm");
    assert.match(
      getExternalTool("sculta")?.setupGuide.steps.join(" ") ?? "",
      /zealakit tools check-3d/,
    );
    assert.match(getExternalTool("sculta")?.setupGuide.steps.join(" ") ?? "", /sculta-3d@0\.6\.0/);
    assert.equal(getExternalTool("does-not-exist"), undefined);
  });

  it("supports contextual recommendations and extensible catalogs", () => {
    const recs = recommendLighthouse({
      preReview: true,
      hasLargeRepo: true,
      highTokenUsage: true,
      complexDomainPatterns: true,
      growingArchitecture: true,
    });
    const recIds = new Set(recs.map((r) => r.id));
    assert.ok(recIds.has("graphify"));
    assert.ok(recIds.has("archify"));
    assert.ok(recIds.has("design-patterns"));
    assert.ok(recIds.has("system-design"));
    assert.equal(recIds.has("open-code-review"), false);
    assert.equal(recIds.has("claude-bughunter"), false);
    assert.equal(recIds.has("token-economizer"), false);
    assert.equal(recIds.has("ponytail"), false);

    const custom = createExternalToolCatalog([
      {
        id: "custom-tool",
        name: "Custom Tool",
        category: "diagnostics",
        repoUrl: "https://github.com/example/custom-tool",
        releaseSource: { kind: "github-release", owner: "example", repo: "custom-tool" },
        summary: "Custom diagnostic tool",
        whenToUse: ["Diagnostics"],
        setupGuide: {
          prerequisites: [],
          steps: ["Install custom tool"],
          harnessNotes: "Safe",
        },
        agentWorkflowHint: "Use when diagnosing.",
        upgradeHint: "Update custom tool",
      },
    ]);
    assert.equal(custom.get("custom-tool")?.name, "Custom Tool");
    assert.equal(getExternalTool("custom-tool"), undefined);
  });

  it("registers progressive skills with rubric metadata and bundled files on disk", () => {
    const skills = listProgressiveSkills();
    assert.deepEqual(
      skills.map((s) => s.id),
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
    for (const skill of skills) {
      const dir = resolveBundledProgressiveSkillDir(skill);
      assert.ok(fs.existsSync(path.join(dir, "SKILL.md")));
      if (["design-patterns", "system-design", "grill-me"].includes(skill.id)) {
        assert.equal(skill.version, "1.1.0");
        assert.ok(fs.existsSync(path.join(dir, "reference.md")));
      } else {
        assert.equal(skill.version, "1.0.0");
      }
    }
    const sd = getProgressiveSkill("system-design");
    assert.ok(sd);
    assert.ok(sd.tags.includes("rubric"));
    assert.ok(sd.tags.includes("evaluation"));
    assert.ok(sd.summary.includes("rubric"));
  });
});
