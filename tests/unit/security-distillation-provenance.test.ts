import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";

const REPO_ROOT = path.resolve(import.meta.dirname, "../..");

describe("Plan 08a/08b: distillation provenance & copyright gate", () => {
  it("keeps blocked/incompatible licenses, home paths, and external reference leaks out of shipped trees", () => {
    const ledgerPath = path.join(
      REPO_ROOT,
      "plans-02/08a-security-hardening-and-core-distillation.md",
    );
    if (fs.existsSync(ledgerPath)) {
      const ledger = fs.readFileSync(ledgerPath, "utf-8");
      assert.match(ledger, /### 2\.1 Distillation & Provenance Ledger/);
    }

    const scanRoots = [
      "packages",
      "internal",
      "plugins",
      "skills",
      ".agents",
      "scripts",
      "docs",
      "templates",
      "recipes",
      "schema",
    ];
    const rootFiles = ["README.md", "README_DEV.md", "AGENTS.md", "NOTICE", "package.json"];
    const forbiddenMentions = [
      "zzz-temp-refs",
      "zzz-temp-game-refs",
      "godot-master",
      "bloom-engine-main",
      "sculta-main",
      "anything2explainer-main",
      "PolyForm Noncommercial",
      "woopsocial",
      "caveman",
      "elephant-goldfish-model",
      "Business Source License",
    ];
    const localHomePathRe = /(?:\/Users\/|\/home\/[a-z0-9._-]+\/|[A-Za-z]:\\Users\\)/i;
    const forbiddenTokenRe = /(?:\/egm\b|\bAGPL\b|\bgoldfish\b|\belephant\b|\begm\b)/i;

    const walk = (dir: string, out: string[] = []): string[] => {
      if (!fs.existsSync(dir)) return out;
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        if (
          entry.name === "node_modules" ||
          entry.name === "dist" ||
          entry.name === ".staged" ||
          entry.name === ".nuxt" ||
          entry.name === ".next" ||
          entry.name === ".svelte-kit" ||
          entry.name === ".godot" ||
          entry.name === ".perry-cache"
        ) {
          continue;
        }
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full, out);
        else if (
          /\.(?:ts|tsx|js|jsx|mjs|cjs|json|md|sh|gd|tscn|tres|godot|cfg|gdextension|py|go|rs|toml|yaml|yml|vue|svelte|astro|po|pot|srt|vtt|csv)$/i.test(
            entry.name,
          ) ||
          entry.name === ".gitattributes"
        ) {
          out.push(full);
        }
      }
      return out;
    };

    const filesToScan = [
      ...rootFiles.map((f) => path.join(REPO_ROOT, f)).filter((p) => fs.existsSync(p)),
      ...scanRoots.flatMap((root) => walk(path.join(REPO_ROOT, root))),
    ];
    for (const file of filesToScan) {
      const rel = path.relative(REPO_ROOT, file);
      const text = fs.readFileSync(file, "utf-8");
      for (const needle of forbiddenMentions) {
        assert.equal(
          text.toLowerCase().includes(needle.toLowerCase()),
          false,
          `Forbidden reference '${needle}' found in ${rel}`,
        );
      }
      assert.equal(localHomePathRe.test(text), false, `Local home path leak found in ${rel}`);
      assert.equal(
        forbiddenTokenRe.test(text),
        false,
        `Forbidden command/license token found in ${rel}`,
      );
    }
  });

  it("validates Apache-2.0 / Apache-2.0 AND MIT licenses and satellite LICENSE/NOTICE files", () => {
    const expected: Record<string, string> = {
      "package.json": "Apache-2.0 AND MIT",
      "packages/sdk/package.json": "Apache-2.0",
      "packages/pack-uxui/package.json": "Apache-2.0",
      "packages/pack-coding/package.json": "Apache-2.0 AND MIT",
      "packages/pack-multimedia/package.json": "Apache-2.0",
      "packages/pack-3d/package.json": "Apache-2.0",
      "packages/cli/package.json": "Apache-2.0",
      "internal/core/package.json": "Apache-2.0",
      "internal/discipline-product/package.json": "Apache-2.0",
      "packages/pack-coding/ecosystems/go/package.json": "Apache-2.0",
      "packages/pack-coding/ecosystems/godot/package.json": "Apache-2.0",
      "packages/pack-coding/ecosystems/node/package.json": "Apache-2.0",
      "packages/pack-coding/ecosystems/python/package.json": "Apache-2.0",
      "packages/pack-coding/ecosystems/rust/package.json": "Apache-2.0",
    };
    for (const [rel, license] of Object.entries(expected)) {
      const pkg = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, rel), "utf-8")) as {
        license?: string;
      };
      assert.equal(pkg.license, license, `Unexpected license in ${rel}`);
    }

    const rootLicense = fs.readFileSync(path.join(REPO_ROOT, "LICENSE"), "utf-8");
    for (const pkgDir of [
      "packages/sdk",
      "packages/pack-uxui",
      "packages/pack-multimedia",
      "packages/pack-3d",
    ]) {
      const pkgLicense = path.join(REPO_ROOT, pkgDir, "LICENSE");
      const pkgNotice = path.join(REPO_ROOT, pkgDir, "NOTICE");
      assert.ok(fs.existsSync(pkgLicense), `Missing ${pkgDir}/LICENSE`);
      assert.ok(fs.existsSync(pkgNotice), `Missing ${pkgDir}/NOTICE`);
      assert.equal(
        fs.readFileSync(pkgLicense, "utf-8"),
        rootLicense,
        `${pkgDir}/LICENSE must match root Apache-2.0 LICENSE`,
      );
      const pkgJson = JSON.parse(
        fs.readFileSync(path.join(REPO_ROOT, pkgDir, "package.json"), "utf-8"),
      ) as { files?: string[] };
      assert.ok(pkgJson.files?.includes("LICENSE"), `${pkgDir}/package.json files missing LICENSE`);
      assert.ok(pkgJson.files?.includes("NOTICE"), `${pkgDir}/package.json files missing NOTICE`);
    }
  });
});
