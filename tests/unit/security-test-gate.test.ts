import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { evaluateTestGate } from "../../scripts/check-test-gate.js";

describe("scripts/check-test-gate", () => {
  it("passes when production change has a matching unit test", () => {
    const res = evaluateTestGate([
      "internal/core/src/info/filters.ts",
      "tests/unit/discipline-product-skills.test.ts",
    ]);
    assert.equal(res.ok, true);
    assert.equal(res.waived, false);
  });

  it("fails when production code changes without tests or waiver", () => {
    const res = evaluateTestGate(["internal/core/src/project/check.ts"]);
    assert.equal(res.ok, false);
    assert.deepEqual(res.requiredFiles, ["internal/core/src/project/check.ts"]);
  });

  it("passes with a valid Security-Test-Waiver commit trailer", () => {
    const res = evaluateTestGate(
      ["internal/core/src/info/types.ts"],
      "docs: clarify comment\n\nSecurity-Test-Waiver: comment-only edit in internal/core/src/info/types.ts",
    );
    assert.equal(res.ok, true);
    assert.equal(res.waived, true);
    assert.equal(res.waiverReason, "comment-only edit in internal/core/src/info/types.ts");
  });

  it("passes with a valid Security-Test-Waiver in PR body", () => {
    const res = evaluateTestGate(
      ["packages/cli/src/info.ts"],
      "chore: typo",
      "Security-Test-Waiver: typo fix in help output string only",
    );
    assert.equal(res.ok, true);
    assert.equal(res.waived, true);
  });

  it("rejects short or placeholder waivers", () => {
    const shortRes = evaluateTestGate(
      ["internal/core/src/client.ts"],
      "Security-Test-Waiver: skip",
    );
    assert.equal(shortRes.ok, false);

    const placeholderRes = evaluateTestGate(
      ["internal/core/src/client.ts"],
      "Security-Test-Waiver: n/a",
    );
    assert.equal(placeholderRes.ok, false);
  });

  it("auto-exempts docs, plans, and README changes", () => {
    const res = evaluateTestGate([
      "plans/35-security-and-prompt-injection-testing.md",
      "README.md",
      "docs/internal/SPEC.md",
    ]);
    assert.equal(res.ok, true);
    assert.equal(res.waived, false);
  });

  it("requires tests for schema/*.json and skills/** changes", () => {
    assert.equal(evaluateTestGate(["schema/check.schema.json"]).ok, false);
    assert.equal(evaluateTestGate(["skills/zealakit/SKILL.md"]).ok, false);
  });
});
