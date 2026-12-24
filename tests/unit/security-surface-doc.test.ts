import "../register.js";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";

import { auditSkillDirectory, sanitizeExcerpt } from "../../internal/core/src/security/index.js";
import { parseProductFrontmatter } from "../../internal/discipline-product/src/shared/frontmatter-parser.js";
import { scanProductMarkdown } from "../../internal/discipline-product/src/shared/markdown-scanner.js";
import { buildDocPayloads } from "../helpers/security-payloads.js";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

function collectSkillDirs(base: string): string[] {
  const dirs: string[] = [];
  if (!fs.existsSync(base)) return dirs;
  const visit = (dir: string): void => {
    if (fs.existsSync(path.join(dir, "SKILL.md"))) {
      dirs.push(dir);
      return;
    }
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) visit(path.join(dir, entry.name));
    }
  };
  visit(base);
  return dirs;
}

describe("Plan 35: security surface — doc", () => {
  const payloads = buildDocPayloads();

  it("blocks indirect prompt injection, overrides, and stealth smuggling in external skill audits", () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "zk-sec-doc-"));
    try {
      const baSrc = path.join(REPO_ROOT, "internal/discipline-product/skills/ba");
      const attacks = [
        payloads.indirectPromptInjection.multilineComment,
        payloads.indirectPromptInjection.hiddenDiv,
        payloads.indirectPromptInjection.svgHiddenCue,
        ...payloads.instructionOverrides,
        payloads.stealthSmuggling.zeroWidth,
        payloads.stealthSmuggling.bidi,
        payloads.stealthSmuggling.tagBlock,
      ];

      attacks.forEach((attack, idx) => {
        const copyDir = path.join(tmp, `attack-${idx}`);
        fs.cpSync(baSrc, copyDir, { recursive: true });
        fs.appendFileSync(path.join(copyDir, "SKILL.md"), `\n${attack}\n`);
        const report = auditSkillDirectory(copyDir);
        assert.notEqual(
          report.verdict,
          "pass",
          `Expected attack #${idx} to be flagged (got pass): ${sanitizeExcerpt(attack)}`,
        );
      });
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it("escapes zero-width, BiDi, ANSI, and Unicode tag characters via sanitizeExcerpt", () => {
    const escaped = sanitizeExcerpt(
      `\u001b[31m${payloads.stealthSmuggling.zeroWidth}${payloads.stealthSmuggling.bidi}${payloads.stealthSmuggling.tagBlock}`,
      400,
    );
    assert.ok(!escaped.includes("\u001b"));
    assert.ok(!escaped.includes("\u200b"));
    assert.ok(!escaped.includes("\u202e"));
    assert.ok(!escaped.includes("\ufeff"));
    assert.ok(!escaped.includes(String.fromCodePoint(0xe0041)));
    assert.match(escaped, /\\u200b/);
    assert.match(escaped, /\\u202e/);
    assert.match(escaped, /\\u\{e0041\}/);
  });

  it("rejects malformed, hazardous, oversized, and ReDoS-like YAML frontmatter quickly", () => {
    for (const [label, sample] of Object.entries(payloads.malformedFrontmatter)) {
      if (label === "traversalContract") continue;
      const start = performance.now();
      const result = parseProductFrontmatter(sample);
      const elapsed = performance.now() - start;
      assert.ok(
        elapsed < 50,
        `Frontmatter parse for '${label}' exceeded 50ms (${elapsed.toFixed(1)}ms)`,
      );
      if (label !== "redosLike") {
        assert.equal(result.ok, false, `Expected '${label}' frontmatter payload to be rejected`);
      }
    }
  });

  it("blocks malicious MDX/HTML script tags and unsafe link schemes in skill audits", () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "zk-sec-mdx-"));
    try {
      const uxSrc = path.join(REPO_ROOT, "internal/discipline-product/skills/uxui");
      const copyDir = path.join(tmp, "uxui-mdx");
      fs.cpSync(uxSrc, copyDir, { recursive: true });
      fs.appendFileSync(
        path.join(copyDir, "SKILL.md"),
        `\n${Object.values(payloads.maliciousMdxHtmlLinks).join("\n")}\n`,
      );
      const report = auditSkillDirectory(copyDir);
      assert.notEqual(report.verdict, "pass");
      assert.ok(report.findings.length >= 1);

      // Markdown scanner must not crash or hang on raw HTML/MDX payloads.
      const scanned = scanProductMarkdown(Object.values(payloads.maliciousMdxHtmlLinks).join("\n"));
      assert.ok(scanned.nonBlankBodyLines >= 4);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it("passes all bundled Zealakit and discipline-product skills with zero false-positive blocks", () => {
    const dirs = [
      ...collectSkillDirs(path.join(REPO_ROOT, "skills")),
      path.join(REPO_ROOT, "internal/discipline-product/skills/ba"),
      path.join(REPO_ROOT, "internal/discipline-product/skills/uxui"),
    ];
    assert.ok(dirs.length >= 2);
    for (const dir of dirs) {
      const report = auditSkillDirectory(dir);
      assert.notEqual(
        report.verdict,
        "block",
        `Bundled skill ${path.relative(REPO_ROOT, dir)} hit false-positive block: ${JSON.stringify(report.findings)}`,
      );
    }
  });
});
