import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";

const REPO_ROOT = path.resolve(import.meta.dirname, "../..");

describe("Plan 08a/08b: distillation provenance & copyright gate", () => {
  it("keeps blocked/incompatible licenses and copied temp-refs references out of shipped trees", () => {
    const ledger = fs.readFileSync(
      path.join(REPO_ROOT, "plans-02/08a-security-hardening-and-core-distillation.md"),
      "utf-8",
    );
    assert.match(ledger, /### 2\.1 Distillation & Provenance Ledger/);
    assert.match(ledger, /SkillSpector-main/);
    assert.match(ledger, /TokenEconomizer-main/);

    const scanRoots = ["packages", "internal", "plugins", "skills"];
    const forbiddenMentions = [
      "zzz-temp-refs",
      "sculta-main",
      "anything2explainer-main",
      "PolyForm Noncommercial",
      "woopsocial",
    ];

    const walk = (dir: string, out: string[] = []): string[] => {
      if (!fs.existsSync(dir)) return out;
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        if (entry.name === "node_modules" || entry.name === "dist" || entry.name === ".staged") {
          continue;
        }
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full, out);
        else if (/\.(?:ts|js|json|md|sh)$/i.test(entry.name)) out.push(full);
      }
      return out;
    };

    for (const root of scanRoots) {
      for (const file of walk(path.join(REPO_ROOT, root))) {
        const text = fs.readFileSync(file, "utf-8");
        for (const needle of forbiddenMentions) {
          assert.equal(
            text.toLowerCase().includes(needle.toLowerCase()),
            false,
            `Forbidden reference '${needle}' found in ${path.relative(REPO_ROOT, file)}`,
          );
        }
      }
    }
  });

  it("validates Apache-2.0 / Apache-2.0 AND MIT licenses on all workspace package.json files", () => {
    const expected: Record<string, string> = {
      "packages/sdk/package.json": "Apache-2.0",
      "packages/pack-uxui/package.json": "Apache-2.0",
      "packages/pack-coding/package.json": "Apache-2.0 AND MIT",
      "packages/pack-multimedia/package.json": "Apache-2.0",
      "packages/pack-3d/package.json": "Apache-2.0",
      "packages/cli/package.json": "Apache-2.0",
      "internal/core/package.json": "Apache-2.0",
      "internal/discipline-product/package.json": "Apache-2.0",
    };
    for (const [rel, license] of Object.entries(expected)) {
      const pkg = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, rel), "utf-8")) as {
        license?: string;
      };
      assert.equal(pkg.license, license, `Unexpected license in ${rel}`);
    }
  });
});
