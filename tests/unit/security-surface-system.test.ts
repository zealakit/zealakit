import "../register.js";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";

import { createZealakit, nodeEcosystem } from "../../internal/api/src/index.js";
import { productDiscipline } from "../../internal/discipline-product/src/index.js";
import { SYSTEM_LEAK_PATTERNS } from "../helpers/security-payloads.js";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

describe("Plan 35: security surface — system", () => {
  it("refuses symlink escapes inside installed skill subdirectories and product spec folders", () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "zk-sec-sys-"));
    const outsideDir = fs.mkdtempSync(path.join(os.tmpdir(), "zk-sec-outside-"));
    try {
      const secretFile = path.join(outsideDir, "secret.md");
      fs.writeFileSync(secretFile, "TOP SECRET");

      const zk = createZealakit({
        ecosystems: [nodeEcosystem],
        disciplines: [productDiscipline],
      });
      zk.lighthouse.addSkill(tmp, "uxui");

      // Replace nested reference.md with symlink pointing outside project root.
      const refPath = path.join(tmp, ".agents/skills/uxui/reference.md");
      fs.rmSync(refPath, { force: true });
      fs.symlinkSync(secretFile, refPath);

      const upgrade = zk.lighthouse.upgradeSkills(tmp, {
        id: "uxui",
      });
      assert.equal(upgrade.items[0]?.status, "skipped-modified");
      assert.equal(fs.readFileSync(secretFile, "utf-8"), "TOP SECRET");

      // Symlink in docs/product must be refused with DOC_AUDIT_TRUNCATED and never leak outside content.
      fs.writeFileSync(
        path.join(tmp, "zealakit.json"),
        JSON.stringify({
          schemaVersion: 1,
          ecosystem: "node",
          template: "vite-react",
          uiFramework: "react",
          styling: "tailwind",
          requestedRecipes: [],
          recipes: [],
          disciplines: ["product"],
          createdAt: "2026-12-23T00:00:00.000Z",
          kitVersion: "1.0.0-beta.12",
        }),
      );
      fs.writeFileSync(
        path.join(tmp, "package.json"),
        JSON.stringify({ name: "sys", private: true }),
      );
      fs.mkdirSync(path.join(tmp, "docs/product"), { recursive: true });
      fs.mkdirSync(path.join(tmp, "docs/product-notes"), { recursive: true });
      fs.symlinkSync(secretFile, path.join(tmp, "docs/product/escaped.md"));
      fs.writeFileSync(path.join(tmp, "docs/product-notes/sibling.md"), "NOT SCANNED\n");

      const report = zk.project.check(tmp);
      assert.ok(report.diagnostics.some((d) => d.code === "DOC_AUDIT_TRUNCATED"));
      assert.equal(
        report.diagnostics.some((d) => d.path === "docs/product-notes/sibling.md"),
        false,
      );
      assert.equal(JSON.stringify(report).includes("TOP SECRET"), false);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
      fs.rmSync(outsideDir, { recursive: true, force: true });
    }
  });

  it("keeps built dist/ bundles free of secrets, machine paths, and internal discipline-product code", () => {
    const distDir = path.join(REPO_ROOT, "dist");
    if (!fs.existsSync(distDir)) {
      return;
    }
    const visit = (dir: string): void => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          visit(full);
          continue;
        }
        if (!/\.(?:js|mjs|cjs|d\.ts|json)$/.test(entry.name)) continue;
        const content = fs.readFileSync(full, "utf-8");
        const rel = path.relative(REPO_ROOT, full);
        for (const pattern of SYSTEM_LEAK_PATTERNS) {
          assert.equal(
            pattern.test(content),
            false,
            `Built artifact ${rel} matched forbidden leak pattern ${pattern}`,
          );
        }
      }
    };
    visit(distDir);
  });
});
