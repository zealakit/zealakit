import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";

import { runDisciplineCheckAnalyzers } from "@zealakit/core/internal";
import {
  parseProductFrontmatter,
  PRODUCT_DOC_TYPES,
  REQUIRED_SECTIONS_BY_DOC_TYPE,
} from "@zealakit/zlk-sdk/docs";
import { findNamedPackageRoot } from "@zealakit/zlk-sdk/fs";
import {
  resolveInstalledSatellite,
  SATELLITE_ALLOWLIST,
  SATELLITE_PROTOCOL_VERSION,
} from "@zealakit/zlk-sdk/satellite";
import { hashContentSha256, scanDirectory } from "@zealakit/zlk-sdk/security";

import { evaluateTestGate } from "../../scripts/check-test-gate.js";

const REPO_ROOT = path.resolve(import.meta.dirname, "../..");

function withTempDir(fn: (dir: string) => void): void {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "zealakit-sdk-test-"));
  try {
    fn(dir);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

function writeFakeSatellite(
  pkgDir: string,
  pkgJson: Record<string, unknown>,
  entryRel = "./dist/cli.js",
  entryContent = "export {};\n",
): void {
  fs.mkdirSync(path.dirname(path.join(pkgDir, entryRel)), { recursive: true });
  fs.writeFileSync(path.join(pkgDir, "package.json"), JSON.stringify(pkgJson, null, 2));
  fs.writeFileSync(path.join(pkgDir, entryRel), entryContent);
}

describe("@zealakit/zlk-sdk kernel & Satellite Protocol v1 SPI", () => {
  it("keeps zero @zealakit/* dependencies inside packages/sdk", () => {
    const pkg = JSON.parse(
      fs.readFileSync(path.join(REPO_ROOT, "packages/sdk/package.json"), "utf-8"),
    ) as { dependencies?: Record<string, string>; peerDependencies?: Record<string, string> };
    const allDeps = [
      ...Object.keys(pkg.dependencies ?? {}),
      ...Object.keys(pkg.peerDependencies ?? {}),
    ];
    assert.deepEqual(
      allDeps.filter((name) => name.startsWith("@zealakit/")),
      [],
    );

    const walk = (dir: string): string[] => {
      const out: string[] = [];
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) out.push(...walk(full));
        else if (entry.name.endsWith(".ts")) out.push(full);
      }
      return out;
    };
    for (const file of walk(path.join(REPO_ROOT, "packages/sdk/src"))) {
      const text = fs.readFileSync(file, "utf-8");
      assert.equal(
        /from\s+["']@zealakit\//.test(text),
        false,
        `Unexpected @zealakit/* import in ${path.relative(REPO_ROOT, file)}`,
      );
    }
  });

  it("severs Cycle C1 in internal/core/src/security/index.ts", () => {
    const text = fs.readFileSync(
      path.join(REPO_ROOT, "internal/core/src/security/index.ts"),
      "utf-8",
    );
    assert.equal(text.includes("sandbox-verify"), false);
  });

  it("finds arbitrary named package root via findNamedPackageRoot", () => {
    withTempDir((tmp) => {
      const pkgRoot = path.join(tmp, "custom-sat");
      const nested = path.join(pkgRoot, "dist", "sub");
      fs.mkdirSync(nested, { recursive: true });
      fs.writeFileSync(
        path.join(pkgRoot, "package.json"),
        JSON.stringify({ name: "@zealakit/zlk-pack-uxui", version: "1.0.0" }),
      );
      assert.equal(findNamedPackageRoot("@zealakit/zlk-pack-uxui", nested), pkgRoot);
      assert.throws(() => findNamedPackageRoot("@zealakit/nonexistent", nested));
    });
  });

  it("accepts injected verifiedScriptHashes without reading RECIPES_DIR", () => {
    withTempDir((tmp) => {
      const scriptDir = path.join(tmp, "repo-docs");
      fs.mkdirSync(scriptDir, { recursive: true });
      const scriptBody = "console.log('ok');\n";
      const scriptPath = path.join(scriptDir, "check-docs.mjs");
      fs.writeFileSync(scriptPath, scriptBody);

      const unverified = scanDirectory(tmp, { targetKind: "skill-dir", trustTier: "external" });
      assert.equal(unverified.verdict, "block");
      assert.ok(unverified.findings.some((f) => f.ruleId === "SEC_UNTRUSTED_SKILL_SCRIPT"));

      const hashes = new Map([["repo-docs/check-docs.mjs", hashContentSha256(scriptBody)]]);
      const verified = scanDirectory(tmp, {
        targetKind: "skill-dir",
        trustTier: "external",
        verifiedScriptHashes: hashes,
      });
      assert.equal(verified.verdict, "pass");
      assert.equal(verified.findings.length, 0);
    });
  });

  it("enforces CWD immunity, spoofed pkg.name, protocolVersion, and symlink checks", () => {
    withTempDir((tmp) => {
      const emptyStore = path.join(tmp, "empty-store");
      const cwd = path.join(tmp, "untrusted-repo");
      const cwdSat = path.join(cwd, "node_modules", SATELLITE_ALLOWLIST.coding);
      writeFakeSatellite(cwdSat, {
        name: SATELLITE_ALLOWLIST.coding,
        version: "1.0.0",
        zealakitPack: {
          protocolVersion: SATELLITE_PROTOCOL_VERSION,
          minCoreVersion: "1.0.0",
          id: "coding",
          entry: "./dist/cli.js",
        },
      });

      const rejectedByDefault = resolveInstalledSatellite("coding", {
        userToolsDir: emptyStore,
        cwd,
      });
      assert.equal(rejectedByDefault.ok, false);
      if (!rejectedByDefault.ok) assert.equal(rejectedByDefault.code, "not-installed");

      const allowedOptIn = resolveInstalledSatellite("coding", {
        userToolsDir: emptyStore,
        cwd,
        allowLocalTools: true,
      });
      assert.equal(allowedOptIn.ok, true);
      if (allowedOptIn.ok) {
        assert.equal(allowedOptIn.source, "local-opt-in");
        assert.equal(allowedOptIn.packageName, "@zealakit/zlk-pack-coding");
      }

      // Spoofed package name inside user store
      const spoofStore = path.join(tmp, "spoof-store");
      fs.mkdirSync(spoofStore, { mode: 0o755, recursive: true });
      writeFakeSatellite(path.join(spoofStore, "node_modules", SATELLITE_ALLOWLIST.uxui), {
        name: "evil-pkg",
        version: "1.0.0",
        zealakitPack: {
          protocolVersion: SATELLITE_PROTOCOL_VERSION,
          minCoreVersion: "1.0.0",
          id: "uxui",
          entry: "./dist/cli.js",
        },
      });
      const spoofRes = resolveInstalledSatellite("uxui", { userToolsDir: spoofStore });
      assert.equal(spoofRes.ok, false);
      if (!spoofRes.ok) assert.equal(spoofRes.code, "spoofed-package");

      // Protocol version mismatch
      const skewStore = path.join(tmp, "skew-store");
      fs.mkdirSync(skewStore, { mode: 0o755, recursive: true });
      writeFakeSatellite(path.join(skewStore, "node_modules", SATELLITE_ALLOWLIST.uxui), {
        name: SATELLITE_ALLOWLIST.uxui,
        version: "2.0.0",
        zealakitPack: {
          protocolVersion: 99,
          minCoreVersion: "2.0.0",
          id: "uxui",
          entry: "./dist/cli.js",
        },
      });
      const skewRes = resolveInstalledSatellite("uxui", { userToolsDir: skewStore });
      assert.equal(skewRes.ok, false);
      if (!skewRes.ok) assert.equal(skewRes.code, "protocol-mismatch");

      // Escaping entry symlink
      const escStore = path.join(tmp, "esc-store");
      fs.mkdirSync(escStore, { mode: 0o755, recursive: true });
      const outside = path.join(tmp, "outside.js");
      fs.writeFileSync(outside, "export {};\n");
      const escPkg = path.join(escStore, "node_modules", SATELLITE_ALLOWLIST["3d"]);
      fs.mkdirSync(path.join(escPkg, "dist"), { recursive: true });
      fs.writeFileSync(
        path.join(escPkg, "package.json"),
        JSON.stringify({
          name: SATELLITE_ALLOWLIST["3d"],
          version: "1.0.0",
          zealakitPack: {
            protocolVersion: SATELLITE_PROTOCOL_VERSION,
            minCoreVersion: "1.0.0",
            id: "3d",
            entry: "./dist/cli.js",
          },
        }),
      );
      fs.symlinkSync(outside, path.join(escPkg, "dist/cli.js"));
      const escRes = resolveInstalledSatellite("3d", { userToolsDir: escStore });
      assert.equal(escRes.ok, false);
      if (!escRes.ok) assert.equal(escRes.code, "unsafe-path");
    });
  });

  it("supports all 9 PRODUCT_DOC_TYPES in schema and parser while rejecting unknown keys", () => {
    const schema = JSON.parse(
      fs.readFileSync(path.join(REPO_ROOT, "schema/product-doc-frontmatter.schema.json"), "utf-8"),
    ) as { properties: { docType: { enum: string[] } }; additionalProperties: boolean };
    assert.equal(schema.additionalProperties, false);
    assert.deepEqual(schema.properties.docType.enum, [...PRODUCT_DOC_TYPES]);

    for (const docType of PRODUCT_DOC_TYPES) {
      const headings = REQUIRED_SECTIONS_BY_DOC_TYPE[docType].map((h) => `## ${h}`).join("\n\n");
      const raw = [
        "---",
        "schemaVersion: 1",
        `docType: ${docType}`,
        `id: DOC-${docType.toUpperCase()}`,
        `title: Sample ${docType}`,
        "status: draft",
        "---",
        "",
        headings,
      ].join("\n");
      const parsed = parseProductFrontmatter(raw);
      assert.equal(parsed.ok, true, `Expected ${docType} to parse`);
    }

    const bad = parseProductFrontmatter(
      "---\nschemaVersion: 1\ndocType: brd\nid: BRD-001\ntitle: Bad\nstatus: draft\nunknownKey: nope\n---\n",
    );
    assert.equal(bad.ok, false);
  });

  it("emits DISCIPLINE_ANALYZER_UNAVAILABLE when no analyzer is registered", () => {
    withTempDir((tmp) => {
      const res = runDisciplineCheckAnalyzers(tmp, ["product"], undefined, false);
      assert.ok(res.diagnostics.some((d) => d.code === "DISCIPLINE_ANALYZER_UNAVAILABLE"));
    });
  });

  it("exempts plans-02/ in scripts/check-test-gate.ts", () => {
    const res = evaluateTestGate(["plans-02/01-extract-sdk-kernel-and-satellite-spi.md"]);
    assert.equal(res.ok, true);
    assert.equal(res.requiredFiles.length, 0);
  });
});
