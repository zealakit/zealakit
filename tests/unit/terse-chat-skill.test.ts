import "../register.js";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";

import {
  addProgressiveSkill,
  auditSkillDirectory,
  upgradeInstalledSkills,
} from "@zealakit/core/internal";

import { BUILTIN_PROGRESSIVE_SKILLS } from "../../internal/core/src/lighthouse/skills-catalog.js";

const REPO_ROOT = path.resolve(import.meta.dirname, "../..");
const SKILL_DIR = path.join(REPO_ROOT, "skills/progressive/terse-chat");

function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);
}

describe("Plan 10: clean-room chat-only concise response style (terse-chat)", () => {
  it("installs without touching foreign harness files and protects user edits", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "zk-terse-chat-"));
    try {
      fs.mkdirSync(path.join(dir, ".cursor/rules"), { recursive: true });
      fs.mkdirSync(path.join(dir, ".claude"), { recursive: true });
      const cursorRule = path.join(dir, ".cursor/rules/team.mdc");
      const claudeCfg = path.join(dir, ".claude/settings.json");
      fs.writeFileSync(cursorRule, "# Team Rule\n");
      fs.writeFileSync(claudeCfg, '{"team":true}\n');

      const added = addProgressiveSkill(dir, "terse-chat");
      assert.equal(added.ok, true);
      assert.deepEqual(added.files, [
        ".agents/skills/terse-chat/SKILL.md",
        ".agents/skills/terse-chat/reference.md",
      ]);
      assert.equal(fs.readFileSync(cursorRule, "utf-8"), "# Team Rule\n");
      assert.equal(fs.readFileSync(claudeCfg, "utf-8"), '{"team":true}\n');

      const installed = path.join(dir, ".agents/skills/terse-chat/SKILL.md");
      fs.writeFileSync(installed, "# Custom\n");
      const skipped = upgradeInstalledSkills(dir, { id: "terse-chat", policy: "auto" });
      assert.equal(skipped.items[0]?.status, "skipped-modified");
      assert.equal(fs.readFileSync(installed, "utf-8"), "# Custom\n");
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it("enforces 3-channel partition, verbatim file writes, literal preservation, and all 6 bypass triggers", () => {
    const skillMd = fs.readFileSync(path.join(SKILL_DIR, "SKILL.md"), "utf-8");
    const refSection =
      fs
        .readFileSync(path.join(REPO_ROOT, "skills/zealakit/reference.md"), "utf-8")
        .split("## 8. Terse Reporting Discipline")[1] ?? "";

    for (const [label, text] of [
      ["terse-chat/SKILL.md", skillMd],
      ["reference.md §8", refSection],
    ] as const) {
      for (const token of [
        "Channel A",
        "Channel B",
        "Channel C",
        "0% compression",
        "verbatim",
        "not",
        "never",
        "no",
        "only",
        "input prompt",
        "reply language",
        "detailed or thorough",
        "file writes",
        "security warnings",
        "P0/blocking",
        "Irreversible actions",
        "grill-me",
        "Pre-Scaffold Approval Gate",
        "Ambiguity",
      ]) {
        assert.ok(
          text.toLowerCase().includes(token.toLowerCase()),
          `${label} missing contract requirement '${token}'`,
        );
      }
    }
  });

  it("keeps zero scripts, zero proxy/telemetry coupling, and zero third-party trademark identifiers", () => {
    const files = fs.readdirSync(SKILL_DIR);
    assert.ok(files.length >= 2);
    for (const file of files) {
      assert.ok(file.endsWith(".md"), `Unexpected non-markdown file in terse-chat: ${file}`);
    }

    const combined = [
      ...files.map((f) => fs.readFileSync(path.join(SKILL_DIR, f), "utf-8")),
      fs.readFileSync(path.join(REPO_ROOT, "skills/zealakit/SKILL.md"), "utf-8"),
      fs.readFileSync(path.join(REPO_ROOT, "skills/zealakit/reference.md"), "utf-8"),
      JSON.stringify(BUILTIN_PROGRESSIVE_SKILLS.find((s) => s.id === "terse-chat")),
    ].join("\n");

    assert.equal(combined.toLowerCase().includes("caveman"), false);

    const skillOnly = files
      .map((f) => fs.readFileSync(path.join(SKILL_DIR, f), "utf-8"))
      .join("\n");
    for (const forbidden of [
      "http://",
      "https://",
      "curl",
      "fetch(",
      "proxy",
      "telemetry",
      "webhook",
    ]) {
      assert.equal(
        skillOnly.toLowerCase().includes(forbidden.toLowerCase()),
        false,
        `Unexpected '${forbidden}' in skills/progressive/terse-chat/`,
      );
    }
  });

  it("stays within line/token budgets and passes external security audit with 0 findings", () => {
    const skillMd = fs.readFileSync(path.join(SKILL_DIR, "SKILL.md"), "utf-8");
    const lines = skillMd.trim().split(/\r?\n/).length;
    const tokens = estimateTokens(skillMd);
    assert.ok(lines <= 35, `terse-chat/SKILL.md too long: ${lines} lines`);
    assert.ok(tokens <= 300, `terse-chat/SKILL.md too large: ${tokens} tokens`);

    for (const dir of [SKILL_DIR, path.join(REPO_ROOT, "skills/zealakit")]) {
      const report = auditSkillDirectory(dir);
      assert.equal(report.verdict, "pass", `Audit failed for ${dir}`);
      assert.equal(report.findings.length, 0, JSON.stringify(report.findings));
    }
  });
});
