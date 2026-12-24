import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { analyzeUxDocument, computeContrastRatio, lintUxSlopRules } from "@zealakit/pack-uxui";

describe("Plan 08b Workstream D: @zealakit/pack-uxui tokens, WCAG & anti-slop rules", () => {
  it("computes accurate WCAG 2.x contrast ratios", () => {
    const low = computeContrastRatio("#777777", "#ffffff");
    const high = computeContrastRatio("#111111", "#ffffff");
    assert.ok(low !== null && low < 4.5);
    assert.ok(high !== null && high > 15);
  });

  it("flags P0 heading skip, P1 contrast/reduced-motion/nested cards, and P2 copy/font/gradient", () => {
    const md = [
      "---",
      "schemaVersion: 1",
      "docType: ux-system",
      "id: UX-SYS-01",
      "title: Demo System",
      "status: active",
      "surfaceMode: operate",
      "---",
      "",
      "# Title",
      "### Skipped H2",
      "",
      "```json design-tokens",
      JSON.stringify({
        colors: {
          pairs: [{ fg: "#999999", bg: "#ffffff", usage: "body" }],
        },
        typography: { body: "Inter" },
        motion: { duration: { fast: "120ms" } },
      }),
      "```",
      "",
      "Elevate your workflow with #7c3aed to #2563eb gradients.",
      "<Card><Card>nested</Card></Card>",
    ].join("\n");

    const findings = lintUxSlopRules({
      relativePath: "docs/product/ux-system.md",
      content: md,
      docType: "ux-system",
      status: "active",
    });
    const codes = new Set(findings.map((f) => f.code));
    assert.ok(codes.has("UX_A11Y_HEADING_SKIP"));
    assert.ok(codes.has("UX_A11Y_CONTRAST_TOKEN"));
    assert.ok(codes.has("UX_A11Y_REDUCED_MOTION"));
    assert.ok(codes.has("UX_SLOP_NESTED_CARDS"));
    assert.ok(codes.has("UX_SLOP_GENERIC_FONT"));
    assert.ok(codes.has("UX_SLOP_CLICHE_GRADIENT"));
    assert.ok(codes.has("UX_SLOP_PLACEHOLDER_COPY"));

    const analyzed = analyzeUxDocument({ relativePath: "docs/product/ux-system.md", content: md });
    assert.ok(analyzed.slopFindings.some((f) => f.priority === "P0"));
  });
});
