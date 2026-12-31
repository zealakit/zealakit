import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";

import {
  formatSecurityReportSarif,
  loadBaselineFile,
  scanDirectory,
} from "@zealakit/zlk-sdk/security";

describe("Plan 08a: fail-closed completeness ledger, SARIF 2.1.0 & explicit baselines", () => {
  it("escalates truncated scans fail-closed and emits SEC_SCAN_TRUNCATED", () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "zk-complete-"));
    try {
      for (let i = 0; i < 4; i += 1) {
        fs.writeFileSync(path.join(tmp, `file-${i}.md`), `# File ${i}\n`);
      }
      const report = scanDirectory(tmp, {
        trustTier: "first-party",
        budget: { maxFiles: 2 },
      });
      assert.equal(report.completeness?.partialAnalysis, true);
      assert.ok(report.completeness && report.completeness.truncatedReasons.length > 0);
      assert.equal(report.verdict, "warn");
      assert.ok(report.findings.some((f) => f.ruleId === "SEC_SCAN_TRUNCATED"));

      const sarif = formatSecurityReportSarif(report);
      assert.equal(sarif.version, "2.1.0");
      assert.equal(sarif.runs[0]?.tool.driver.name, "zealakit-security-audit");
      assert.ok((sarif.runs[0]?.results.length ?? 0) >= 1);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it("validates explicit baseline files strictly and rejects prototype keys or short reasons", () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "zk-baseline-"));
    try {
      const validPath = path.join(tmp, "baseline.json");
      fs.writeFileSync(
        validPath,
        JSON.stringify({
          waivers: [
            {
              hash: "sha256:abcdef012345",
              ruleId: "SEC_DEP_SOURCE_REDIRECT",
              reason: "Private corporate registry verified by security team.",
            },
          ],
        }),
      );
      const loaded = loadBaselineFile(validPath);
      assert.equal(loaded.length, 1);

      const badReason = path.join(tmp, "bad-reason.json");
      fs.writeFileSync(
        badReason,
        JSON.stringify({
          waivers: [{ hash: "sha256:abcdef012345", ruleId: "SEC_X", reason: "too short" }],
        }),
      );
      assert.throws(() => loadBaselineFile(badReason), /at least 12 characters/);

      const protoPath = path.join(tmp, "proto.json");
      fs.writeFileSync(protoPath, '{"__proto__": {}, "waivers": []}');
      assert.throws(() => loadBaselineFile(protoPath), /prototype keys/);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});
