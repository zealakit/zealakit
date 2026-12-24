import "../register.js";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";

import { createZealakit, nodeEcosystem } from "../../internal/api/src/index.js";
import { walkProjectSourceFilesWithStats } from "../../internal/core/src/project/source-utils.js";
import { productDiscipline } from "../../internal/discipline-product/src/index.js";
import { parseProductFrontmatter } from "../../internal/discipline-product/src/shared/frontmatter-parser.js";
import { scanProductMarkdown } from "../../internal/discipline-product/src/shared/markdown-scanner.js";
import { createMcpServer } from "../../internal/mcp/src/server.js";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

function makeProject(manifest?: Record<string, unknown>): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "zk-disc-check-"));
  const base = {
    schemaVersion: 1,
    ecosystem: "node",
    template: "vite-react",
    uiFramework: "react",
    styling: "tailwind",
    requestedRecipes: [],
    recipes: [],
    createdAt: "2026-12-23T00:00:00.000Z",
    kitVersion: "1.0.0-beta.12",
    ...manifest,
  };
  fs.writeFileSync(path.join(dir, "zealakit.json"), JSON.stringify(base, null, 2));
  fs.writeFileSync(
    path.join(dir, "package.json"),
    JSON.stringify({ name: "fixture", private: true }),
  );
  fs.mkdirSync(path.join(dir, "src"), { recursive: true });
  fs.writeFileSync(path.join(dir, "src/index.ts"), "export const ok = true;\n");
  return dir;
}

function writeDoc(root: string, rel: string, content: string): void {
  const full = path.join(root, rel);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content);
}

const VALID_PRD = `---
schemaVersion: 1
docType: prd
id: PRD-001
title: Sample PRD
status: active
contracts:
  - src/index.ts
---

## Problem Statement
Users need reliable docs.

## Goals & Non-Goals
- Goal: structured specs.

## Actors & Permissions
- Author

## Flows & Edge Cases
- Primary flow.

## Requirements
- **REQ-01** Validate input.

## Acceptance Criteria
### REQ-01
- Given valid input
- When saved
- Then succeed

## Traceability Matrix
| REQ-01 | src/index.ts |

## Facts, Assumptions & Open Questions
- [ASSUMPTION owner=@huy] Confirmed later.
`;

const VALID_UX_SYSTEM = `---
schemaVersion: 1
docType: ux-system
id: UX-SYS-01
title: Workspace Design System
status: active
surfaceMode: operate
primitives:
  - "@zealakit/ui-engine"
---

## Surface Mode & Visual Direction
Operate mode.

## Design Tokens
Color palette tokens.

## Component & Layer Conventions
Use @zealakit/ui-engine.

## Craft Floor & Microcopy Rules
Clear action labels.

## Accessibility Baseline
Keyboard focus visible.
`;

const VALID_UX_SPEC_OPERATE = `---
schemaVersion: 1
docType: ux-spec
id: UX-001
title: Settings Screen
status: active
surfaceMode: operate
designSystem: docs/product/design-system.md
primitives:
  - "@zealakit/ui-engine"
---

## Overview & Surface Context
Settings workspace.

## Component & Slot Map
Header + form.

## State Matrix
| State | Behavior |
| default | Show form |
| loading | Skeleton |
| empty | Empty message |
| error | Retry banner |
| validation | Field message |
| permission-denied | Read-only banner |
| overflow | Truncate label |
| responsive | Single column |

## Accessibility & Keyboard
Tab order documented.

## Microcopy & Flows
Save changes.
`;

describe("Plan 34-2: discipline-product check linter", () => {
  it("stays opt-in and never scans README.md, CHANGELOG.md, plans/**, or sibling prefix dirs", () => {
    const dir = makeProject();
    try {
      writeDoc(dir, "docs/product/bad.md", "# No frontmatter\nTODO fix me\n");
      writeDoc(dir, "docs/product-notes/secret.md", "---\nbad: yaml\n---\nTODO\n");
      writeDoc(dir, "README.md", "# Root README\nTODO\n");
      writeDoc(dir, "CHANGELOG.md", "# Changes\nTODO\n");
      writeDoc(dir, "plans/01.md", "# Plan\nTODO\n");

      const zk = createZealakit({
        ecosystems: [nodeEcosystem],
        disciplines: [productDiscipline],
      });

      const reportOff = zk.project.check(dir);
      assert.equal(
        reportOff.diagnostics.some((d) => d.category === "product-docs"),
        false,
      );

      // Enable opt-in product discipline checks.
      const manifest = JSON.parse(
        fs.readFileSync(path.join(dir, "zealakit.json"), "utf-8"),
      ) as Record<string, unknown>;
      manifest.disciplines = ["product"];
      fs.writeFileSync(path.join(dir, "zealakit.json"), JSON.stringify(manifest, null, 2));

      const reportOn = zk.project.check(dir);
      const docDiags = reportOn.diagnostics.filter((d) => d.category === "product-docs");
      assert.equal(docDiags.length, 1);
      assert.equal(docDiags[0]?.path, "docs/product/bad.md");
      assert.equal(docDiags[0]?.code, "DOC_FRONTMATTER_INVALID");

      const walked = walkProjectSourceFilesWithStats(dir, {
        extensions: new Set([".md"]),
        prefixes: ["docs/product"],
      });
      assert.deepEqual(
        walked.files.map((f) => f.relative),
        ["docs/product/bad.md"],
      );
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it("validates 4 docTypes frontmatter parity, rejects YAML hazards, and strips fenced/inline code", () => {
    assert.equal(parseProductFrontmatter(VALID_PRD).ok, true);
    assert.equal(parseProductFrontmatter(VALID_UX_SYSTEM).ok, true);
    assert.equal(parseProductFrontmatter(VALID_UX_SPEC_OPERATE).ok, true);
    assert.equal(
      parseProductFrontmatter(
        "---\nschemaVersion: 1\ndocType: data-events\nid: EVT-SPEC-01\ntitle: Events\nstatus: active\n---\n",
      ).ok,
      true,
    );

    // Reject unknown keys and cross-docType forbidden fields
    assert.equal(
      parseProductFrontmatter(
        "---\nschemaVersion: 1\ndocType: prd\nid: PRD-01\ntitle: Bad\nstatus: draft\nsurfaceMode: operate\n---\n",
      ).ok,
      false,
    );
    assert.equal(
      parseProductFrontmatter(
        "---\nschemaVersion: 1\ndocType: ux-system\nid: UX-SYS-01\ntitle: Bad\nstatus: draft\ndesignSystem: docs/product/a.md\n---\n",
      ).ok,
      false,
    );

    const schemaJson = JSON.parse(
      fs.readFileSync(path.join(REPO_ROOT, "schema/product-doc-frontmatter.schema.json"), "utf-8"),
    ) as { properties: { docType: { enum: string[] } } };
    assert.deepEqual(schemaJson.properties.docType.enum, [
      "prd",
      "data-events",
      "ux-system",
      "ux-spec",
      "brd",
      "spec",
      "gdd",
      "plan",
      "review-report",
    ]);

    // Code fence & inline code stripping
    const scanned = scanProductMarkdown(
      [
        "## Acceptance Criteria",
        "```markdown",
        "## Fake Heading",
        "TODO inside fence",
        "REQ-999",
        "```",
        "Inline `TODO` and `EVT-999` stay ignored.",
        "Real owned TBD(@huy) stays silent.",
      ].join("\n"),
    );
    assert.deepEqual(scanned.headings, ["acceptance criteria"]);
    assert.deepEqual(scanned.orphanedPlaceholderLines, []);
    assert.deepEqual(scanned.referencedIds, []);
  });

  it("enforces all 12 lean DOC_* rules, mode-aware states, designSystem ref, and cross-grounding", () => {
    const dir = makeProject({ disciplines: ["product"] });
    try {
      writeDoc(dir, "docs/product/design-system.md", VALID_UX_SYSTEM);
      writeDoc(dir, "docs/product/settings.md", VALID_UX_SPEC_OPERATE);
      writeDoc(dir, "docs/product/prd.md", VALID_PRD);

      // Broken PRD: duplicate REQ-01, broken ref REQ-99, missing GWT, orphaned TBD, missing contract
      writeDoc(
        dir,
        "docs/product/prd-bad.md",
        `---
schemaVersion: 1
docType: prd
id: PRD-002
title: Bad PRD
status: active
contracts:
  - src/missing.ts
---

## Problem Statement
Text referencing REQ-99 and bare TODO.

## Requirements
- **REQ-01** Duplicate id.

## Acceptance Criteria
### REQ-01
- Given only
`,
      );

      // Showcase ux-spec missing designSystem AND missing ## Design Tokens fallback + unknown primitive
      writeDoc(
        dir,
        "docs/product/showcase.md",
        `---
schemaVersion: 1
docType: ux-spec
id: UX-002
title: Landing
status: active
surfaceMode: showcase
primitives:
  - "@zealakit/does-not-exist"
---

## Overview & Surface Context
Hero page.

## Component & Slot Map
Hero slot.

## State Matrix
| State | Behavior |
| default | Show hero |
| loading | Spinner |
| error | Fallback |
| responsive | Stacked |

## Accessibility & Keyboard
Skip link.

## Microcopy & Flows
CTA copy.
`,
      );

      // Invalid designSystem ref pointing to non-ux-system doc
      writeDoc(
        dir,
        "docs/product/bad-ref.md",
        `---
schemaVersion: 1
docType: ux-spec
id: UX-003
title: Bad Ref
status: active
surfaceMode: read
designSystem: docs/product/prd.md
---

## Overview & Surface Context
Read view.

## Component & Slot Map
Article.

## State Matrix
| default | Article |
| loading | Skeleton |
| error | Retry |
| responsive | Fluid |

## Accessibility & Keyboard
Landmarks.

## Microcopy & Flows
Copy.
`,
      );

      // Monolithic doc with waiver should NOT emit DOC_SIZE_EXCEEDED or DOC_SIZE_WAIVED
      const bigBody = Array.from({ length: 820 }, (_, i) => `Line ${i}`).join("\n");
      writeDoc(
        dir,
        "docs/product/waived-big.md",
        `---
schemaVersion: 1
docType: data-events
id: EVT-BIG
title: Big Waived
status: active
---

<!-- zealakit-doc-allow: size -->

## Entities & Data Dictionary
Table.

## Domain & Analytics Events
None.

## Facts, Assumptions & Open Questions
${bigBody}
`,
      );

      // Symlink inside docs/product triggers DOC_AUDIT_TRUNCATED
      const outside = path.join(os.tmpdir(), `zk-outside-${Date.now()}.md`);
      fs.writeFileSync(outside, "escape");
      try {
        fs.symlinkSync(outside, path.join(dir, "docs/product/link.md"));

        const zk = createZealakit({
          ecosystems: [nodeEcosystem],
          disciplines: [productDiscipline],
        });
        const report = zk.project.check(dir);
        const codes = new Set(
          report.diagnostics.filter((d) => d.category === "product-docs").map((d) => d.code),
        );

        assert.ok(codes.has("DOC_AUDIT_TRUNCATED"));
        assert.ok(codes.has("DOC_ID_DUPLICATE"));
        assert.ok(codes.has("DOC_ID_BROKEN_REF"));
        assert.ok(codes.has("DOC_REQ_MISSING_GWT"));
        assert.ok(codes.has("DOC_TBD_ORPHANED"));
        assert.ok(codes.has("DOC_CONTRACT_MISSING"));
        assert.ok(codes.has("DOC_SECTION_MISSING"));
        assert.ok(codes.has("DOC_UX_PRIMITIVE_UNKNOWN"));
        assert.ok(codes.has("DOC_UX_SYSTEM_REF_INVALID"));
        assert.equal(codes.has("DOC_SIZE_WAIVED"), false);
        assert.equal(codes.has("DOC_TBD_OWNED"), false);

        // Waived big doc must produce zero DOC_SIZE_EXCEEDED
        assert.equal(
          report.diagnostics.some(
            (d) => d.path === "docs/product/waived-big.md" && d.code === "DOC_SIZE_EXCEEDED",
          ),
          false,
        );

        // Valid operate spec and valid showcase core states emit zero DOC_UX_STATE_MISSING
        assert.equal(
          report.diagnostics.some(
            (d) => d.path === "docs/product/settings.md" && d.code === "DOC_UX_STATE_MISSING",
          ),
          false,
        );
        assert.equal(
          report.diagnostics.some(
            (d) => d.path === "docs/product/showcase.md" && d.code === "DOC_UX_STATE_MISSING",
          ),
          false,
        );
      } finally {
        fs.rmSync(outside, { force: true });
      }
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it("caps MCP check diagnostics severity-first so warn/error items are never displaced by info noise", async () => {
    const dir = makeProject({ disciplines: ["product"] });
    try {
      for (let i = 0; i < 105; i += 1) {
        writeDoc(
          dir,
          `docs/product/draft-${i}.md`,
          `---
schemaVersion: 1
docType: data-events
id: EVT-${String(i).padStart(3, "0")}
title: Draft ${i}
status: draft
---
`,
        );
      }
      writeDoc(
        dir,
        "docs/product/zzz-bad.md",
        `---
schemaVersion: 1
docType: prd
id: INVALID ID WITH SPACES
title: Bad
status: active
---
`,
      );

      const zk = createZealakit({
        ecosystems: [nodeEcosystem],
        disciplines: [productDiscipline],
      });
      const server = createMcpServer({ root: dir, version: "0.0.0-test", zealakit: zk });
      const response = (await server.handle({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: { name: "check", arguments: {} },
      })) as { result: { content: Array<{ text: string }> } };
      const parsed = JSON.parse(response.result.content[0]?.text ?? "{}") as {
        data: { diagnostics: Array<{ severity: string; code: string }>; truncated?: boolean };
      };
      assert.equal(parsed.data.diagnostics.length, 100);
      assert.equal(parsed.data.truncated, true);
      assert.equal(parsed.data.diagnostics[0]?.severity, "warn");
      assert.ok(
        parsed.data.diagnostics.some(
          (d) => d.severity === "warn" && d.code === "DOC_FRONTMATTER_INVALID",
        ),
      );
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it("partitions repo-docs check-docs.mjs away from product docs and docType pages", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "zk-repodocs-part-"));
    try {
      fs.writeFileSync(path.join(dir, "README.md"), "# Demo\n");
      writeDoc(dir, "docs/product/prd.md", "---\ndocType: prd\n---\n# Unlinked PRD\nTODO\n");
      writeDoc(dir, "docs/custom/spec.md", "---\ndocType: ux-spec\n---\n# Unlinked Spec\nTODO\n");
      writeDoc(
        dir,
        ".agents/skills/repo-docs/profile.json",
        JSON.stringify({ name: "Demo", docs: { dir: "docs" } }),
      );
      const checker = path.join(REPO_ROOT, "recipes/_shared/repo-docs/check-docs.mjs");
      const res = spawnSync(process.execPath, [checker, "--root", dir, "--json"], {
        encoding: "utf-8",
      });
      const out = `${res.stdout ?? ""}${res.stderr ?? ""}`;
      assert.equal(out.includes("docs/product/prd.md"), false);
      assert.equal(out.includes("docs/custom/spec.md"), false);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it("skips DOC_UX_PRIMITIVE_UNKNOWN for non-Zealakit UI kits and catalog-less checks while catching unknown @zealakit/* entries", () => {
    const dir = makeProject({ disciplines: ["product"] });
    try {
      // Non-Zealakit UI kit specs (shadcn-ui, plain Tailwind, omitted primitives) must pass cleanly.
      writeDoc(
        dir,
        "docs/product/shadcn-spec.md",
        `---
schemaVersion: 1
docType: ux-spec
id: UX-SHADCN
title: Billing Settings
status: active
surfaceMode: operate
primitives:
  - "shadcn-ui"
  - "@radix-ui/react-dialog"
  - "tailwindcss"
---

## Overview & Surface Context
Billing screen using shadcn-ui.

## Design Tokens
Semantic CSS custom properties.

## Component & Slot Map
| Slot | Layer | Component / Primitive | Notes |
| Dialog | UI Wrapper | Dialog | From shadcn-ui |

## State Matrix
| default | Loaded |
| loading | Skeleton |
| empty | Empty notice |
| error | Retry banner |
| validation | Field hint |
| permission-denied | Read-only |
| overflow | Truncate |
| responsive | Stacked |

## Accessibility & Keyboard
Escape closes dialog.

## Microcopy & Flows
Save billing details.
`,
      );

      // Hallucinated @zealakit/* entry must still be flagged when catalog grounding is active.
      writeDoc(
        dir,
        "docs/product/bad-zk-spec.md",
        `---
schemaVersion: 1
docType: ux-spec
id: UX-BAD-ZK
title: Unknown Zealakit Ref
status: active
surfaceMode: read
primitives:
  - "@zealakit/does-not-exist"
---

## Overview & Surface Context
Read view.

## Design Tokens
Neutral tokens.

## Component & Slot Map
Article.

## State Matrix
| default | Ready |
| loading | Skeleton |
| error | Retry |
| responsive | Fluid |

## Accessibility & Keyboard
Landmarks.

## Microcopy & Flows
Copy.
`,
      );

      const zkWithCatalog = createZealakit({
        ecosystems: [nodeEcosystem],
        disciplines: [productDiscipline],
      });
      const reportWithCatalog = zkWithCatalog.project.check(dir);
      assert.equal(
        reportWithCatalog.diagnostics.some(
          (d) => d.path === "docs/product/shadcn-spec.md" && d.code === "DOC_UX_PRIMITIVE_UNKNOWN",
        ),
        false,
      );
      assert.equal(
        reportWithCatalog.diagnostics.some(
          (d) => d.path === "docs/product/bad-zk-spec.md" && d.code === "DOC_UX_PRIMITIVE_UNKNOWN",
        ),
        true,
      );

      // Pure/catalog-less check skips DOC_UX_PRIMITIVE_UNKNOWN cleanly with zero false positives.
      const zkNoCatalog = createZealakit({
        disciplines: [productDiscipline],
      });
      const reportNoCatalog = zkNoCatalog.project.check(dir);
      assert.equal(
        reportNoCatalog.diagnostics.some((d) => d.code === "DOC_UX_PRIMITIVE_UNKNOWN"),
        false,
      );
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it("validates Plan 36 ba/templates/data-events.md cleanly under parseProductFrontmatter and productDocCheckAnalyzer", () => {
    const tplPath = path.join(
      REPO_ROOT,
      "internal/discipline-product/skills/ba/templates/data-events.md",
    );
    const tplContent = fs.readFileSync(tplPath, "utf-8");
    const parsed = parseProductFrontmatter(tplContent);
    assert.equal(parsed.ok, true, JSON.stringify(parsed));

    const dir = makeProject({ disciplines: ["product"] });
    try {
      writeDoc(dir, "docs/product/data-events.md", tplContent);
      const zk = createZealakit({
        ecosystems: [nodeEcosystem],
        disciplines: [productDiscipline],
      });
      const report = zk.project.check(dir);
      const docErrors = report.diagnostics.filter(
        (d) =>
          d.category === "product-docs" &&
          (d.code === "DOC_FRONTMATTER_INVALID" || d.code === "DOC_SECTION_MISSING"),
      );
      assert.deepEqual(docErrors, []);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
