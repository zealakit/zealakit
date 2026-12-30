import "../register.js";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";

import { PACKAGE_ROOT } from "@zealakit/core/internal";

const readRoot = (file: string) => fs.readFileSync(path.join(PACKAGE_ROOT, file), "utf-8");

const LOCALES = [
  "en-US",
  "vi-VN",
  "zh-CN",
  "ru-RU",
  "es-ES",
  "ja-JP",
  "lo-LA",
  "fr-FR",
  "de-DE",
] as const;

const PROMPT_DOCS = LOCALES.map((locale) => ({
  locale,
  overview:
    locale === "vi-VN" ? "docs/overview/overview.vi-VN.md" : "docs/overview/overview.en-US.md",
  promptDoc: `docs/prompt-templates/prompt-templates.${locale}.md`,
}));

const FORBIDDEN_PROMPT_JARGON = [
  "as const",
  "process.env.",
  "oxlint --deny-warnings",
  "oxfmt --check",
  "isDesktopRuntime",
  "HTTP 200",
  "vendor SDK",
  ".agents/skills",
  "src/app/features",
  "src/features/",
  "src/api/",
  "src/types/",
  ".model.ts",
  "clean-architecture",
  "package-lock.json",
  "pnpm-workspace",
  "kebab-case",
] as const;

describe("localized prompt template guides and two-tier rules", () => {
  for (const { locale, overview, promptDoc } of PROMPT_DOCS) {
    it(`${promptDoc} exists, has cross-language & overview links, Format + Example sections, and stays jargon-free`, () => {
      const docText = readRoot(promptDoc);
      for (const locale of LOCALES) {
        assert.ok(
          docText.includes(
            `https://github.com/zealakit/zealakit/blob/main/docs/prompt-templates/prompt-templates.${locale}.md`,
          ),
          `${promptDoc} must link to ${locale}`,
        );
      }
      assert.ok(
        docText.includes(`https://github.com/zealakit/zealakit/blob/main/${overview}`),
        `${promptDoc} must link back to ${overview}`,
      );
      assert.ok(docText.includes("Format"));
      assert.ok(docText.includes("Example"));
      assert.equal(
        docText.includes("```"),
        false,
        `${promptDoc} should use blockquotes (>) instead of fenced code blocks`,
      );
      assert.equal(
        (docText.match(/^### (?:Format|Example)\n\n> /gm) ?? []).length,
        22,
        `${promptDoc} must use > blockquotes for all 11 Format and 11 Example prompts`,
      );
      for (let section = 1; section <= 11; section += 1) {
        assert.ok(
          docText.includes(`## ${section}.`),
          `${promptDoc} must include progressive section ## ${section}.`,
        );
      }

      for (const jargon of FORBIDDEN_PROMPT_JARGON) {
        assert.equal(
          docText.includes(jargon),
          false,
          `${promptDoc} should stay user-friendly and avoid internal jargon "${jargon}"`,
        );
      }

      if (locale === "en-US" || locale === "vi-VN") {
        const overviewText = readRoot(overview);
        assert.ok(
          overviewText.includes(`https://github.com/zealakit/zealakit/blob/main/${promptDoc}`),
          `${overview} must link to ${promptDoc}`,
        );
      }
    });
  }

  it("skills/zealakit and shared skills enforce two-tier execution, stack-mismatch gate, and static verification handoff", () => {
    const skillText = readRoot("skills/zealakit/reference.md");
    assert.ok(skillText.includes("Two-Tier Execution & Stack-Mismatch Gate"));
    assert.ok(skillText.includes("Do NOT grill on minor details"));
    assert.ok(skillText.includes("Option A"));
    assert.ok(skillText.includes("Option B"));
    assert.ok(skillText.includes("Mandatory Structure & Static Verification"));
    assert.ok(skillText.includes("Hand Off Runtime Execution to the User"));
    assert.ok(skillText.includes("Multi-Repo Session Isolation"));
    assert.ok(skillText.includes("Pre-Scaffold Approval Gate"));

    const refText = readRoot("skills/zealakit/reference.md");
    assert.ok(refText.includes("Two-Tier Execution"));
    assert.ok(refText.includes("Multi-repo session isolation"));
    assert.ok(refText.includes("Pre-scaffold approval gate"));
    assert.ok(refText.includes("Decide & proceed on minor details"));
    assert.ok(refText.includes("Confirm once only on stack mismatch"));
    assert.ok(refText.includes("Post-Scaffold Static Verification & User Run Handoff"));

    const solidText = readRoot("recipes/_shared/solid/SKILL.md");
    assert.ok(solidText.includes("Static & Structure Verify"));
  });
});
