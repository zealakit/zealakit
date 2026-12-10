import "../register.js";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";

import { PACKAGE_ROOT } from "@zealakit/core/internal";

const readRoot = (file: string) => fs.readFileSync(path.join(PACKAGE_ROOT, file), "utf-8");

const PROMPT_DOCS = [
  { readme: "README.md", promptDoc: "docs/prompt-templates/en.md" },
  { readme: "README_VI.md", promptDoc: "docs/prompt-templates/vi.md" },
  { readme: "README_CN.md", promptDoc: "docs/prompt-templates/cn.md" },
] as const;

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
  for (const { readme, promptDoc } of PROMPT_DOCS) {
    it(`${promptDoc} exists, has cross-language & README links, Format + Example sections, and stays jargon-free`, () => {
      const docText = readRoot(promptDoc);
      assert.ok(
        docText.includes(
          "https://github.com/zealakit/zealakit/blob/main/docs/prompt-templates/en.md",
        ),
      );
      assert.ok(
        docText.includes(
          "https://github.com/zealakit/zealakit/blob/main/docs/prompt-templates/vi.md",
        ),
      );
      assert.ok(
        docText.includes(
          "https://github.com/zealakit/zealakit/blob/main/docs/prompt-templates/cn.md",
        ),
      );
      assert.ok(
        docText.includes(`https://github.com/zealakit/zealakit/blob/main/${readme}`),
        `${promptDoc} must link back to ${readme}`,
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

      const readmeText = readRoot(readme);
      assert.ok(
        readmeText.includes(`https://github.com/zealakit/zealakit/blob/main/${promptDoc}`),
        `${readme} must link to ${promptDoc}`,
      );
    });
  }

  it("skills/zealakit and shared skills enforce two-tier execution, stack-mismatch gate, and static verification handoff", () => {
    const skillText = readRoot("skills/zealakit/SKILL.md");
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
