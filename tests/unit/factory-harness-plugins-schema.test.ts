import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";

import { auditSkillDirectory } from "@zealakit/core/internal";

import { validateJsonSchema } from "../helpers/json-schema.js";

const REPO_ROOT = path.resolve(import.meta.dirname, "../..");

describe("Plan 08a Workstream C: harness plugin manifests & schema validation", () => {
  it("validates all 4 plugin.json manifests against schema/plugin-manifest.schema.json", () => {
    const schema = JSON.parse(
      fs.readFileSync(path.join(REPO_ROOT, "schema/plugin-manifest.schema.json"), "utf-8"),
    ) as Record<string, unknown>;

    const manifests = [
      "plugins/claude-code/.claude-plugin/plugin.json",
      "plugins/gemini/plugin.json",
      "plugins/grok/plugin.json",
      "plugins/deepseek/plugin.json",
    ];

    for (const rel of manifests) {
      const data = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, rel), "utf-8")) as unknown;
      const errors = validateJsonSchema(data, schema);
      assert.deepEqual(errors, [], `Schema errors in ${rel}: ${errors.join("; ")}`);
    }
  });

  it("verifies upstream marketplace/extension files and keeps all 4 plugins clean on audit", () => {
    assert.ok(
      fs.existsSync(path.join(REPO_ROOT, "plugins/claude-code/.claude-plugin/marketplace.json")),
    );
    assert.ok(
      fs.existsSync(path.join(REPO_ROOT, "plugins/gemini/.antigravity-plugin/plugin.json")),
    );
    assert.ok(fs.existsSync(path.join(REPO_ROOT, "plugins/gemini/gemini-extension.json")));
    assert.ok(fs.existsSync(path.join(REPO_ROOT, "plugins/grok/.grok-plugin/marketplace.json")));

    const dshSkill = fs.readFileSync(
      path.join(REPO_ROOT, "plugins/deepseek/.dsh/skills/zealakit/SKILL.md"),
      "utf-8",
    );
    assert.ok(dshSkill.trim().split(/\r?\n/).length <= 25);

    for (const host of ["claude-code", "gemini", "grok", "deepseek"]) {
      const report = auditSkillDirectory(path.join(REPO_ROOT, "plugins", host));
      assert.equal(report.verdict, "pass", `Audit failed for plugins/${host}`);
      assert.equal(report.findings.length, 0, JSON.stringify(report.findings));
    }
  });
});
