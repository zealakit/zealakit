import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";

import { dispatchSatelliteCli } from "@zealakit/core/internal";

import { createMcpServer } from "../../internal/mcp/src/server.js";
import { analyzeUxDocument } from "../../packages/pack-uxui/src/index.js";
import { stagePackCoding } from "../../scripts/stage-pack-coding.js";

const REPO_ROOT = path.resolve(import.meta.dirname, "../..");

describe("Plan 05: @zealakit/zlk-pack-uxui & @zealakit/zlk-pack-coding satellites", () => {
  it("enforces zero cross-satellite deps and keeps @zealakit/zlk-sdk external", () => {
    const uxuiPkg = JSON.parse(
      fs.readFileSync(path.join(REPO_ROOT, "packages/pack-uxui/package.json"), "utf-8"),
    ) as {
      license: string;
      dependencies: Record<string, string>;
      zealakitPack: { protocolVersion: number; id: string };
    };
    assert.equal(uxuiPkg.license, "Apache-2.0");
    assert.equal(uxuiPkg.zealakitPack.protocolVersion, 1);
    assert.equal(uxuiPkg.zealakitPack.id, "uxui");
    assert.deepEqual(Object.keys(uxuiPkg.dependencies), ["@zealakit/zlk-sdk"]);

    const codingPkg = JSON.parse(
      fs.readFileSync(path.join(REPO_ROOT, "packages/pack-coding/package.json"), "utf-8"),
    ) as {
      license: string;
      dependencies: Record<string, string>;
      zealakitPack: { protocolVersion: number; id: string };
    };
    assert.equal(codingPkg.license, "Apache-2.0 AND MIT");
    assert.equal(codingPkg.zealakitPack.protocolVersion, 1);
    assert.equal(codingPkg.zealakitPack.id, "coding");
    assert.deepEqual(Object.keys(codingPkg.dependencies), ["@zealakit/zlk-sdk"]);
  });

  it("emits DOC_UX_CATALOG_UNAVAILABLE when no catalog snapshot is passed to @zealakit/zlk-pack-uxui", () => {
    const doc = [
      "---",
      "schemaVersion: 1",
      "docType: ux-spec",
      "id: UX-01",
      "title: Demo",
      "status: active",
      "surfaceMode: read",
      "primitives: [@zealakit/datagrid]",
      "---",
      "",
      "## Overview & Surface Context",
      "## Design Tokens",
      "## Component & Slot Map",
      "## State Matrix",
      "- default, loading, error, responsive",
      "## Accessibility & Keyboard",
      "## Microcopy & Flows",
    ].join("\n");

    const withoutCatalog = analyzeUxDocument({ relativePath: "docs/product/ux.md", content: doc });
    assert.ok(withoutCatalog.diagnostics.some((d) => d.code === "DOC_UX_CATALOG_UNAVAILABLE"));

    const withCatalog = analyzeUxDocument({
      relativePath: "docs/product/ux.md",
      content: doc,
      knownPrimitives: new Set(["@zealakit/datagrid"]),
    });
    assert.equal(
      withCatalog.diagnostics.some((d) => d.code === "DOC_UX_CATALOG_UNAVAILABLE"),
      false,
    );
    assert.equal(
      withCatalog.diagnostics.some((d) => d.code === "DOC_UX_PRIMITIVE_UNKNOWN"),
      false,
    );
  });

  it("dispatches built pack-uxui and pack-coding CLI entrypoints via Satellite Router", async () => {
    const tmpStore = fs.mkdtempSync(path.join(os.tmpdir(), "zealakit-sat-store-"));
    try {
      const stagePack = (pkgDir: string, pkgName: string) => {
        const dest = path.join(tmpStore, "node_modules", pkgName);
        fs.mkdirSync(dest, { recursive: true });
        fs.copyFileSync(
          path.join(REPO_ROOT, pkgDir, "package.json"),
          path.join(dest, "package.json"),
        );
        fs.cpSync(path.join(REPO_ROOT, pkgDir, "dist"), path.join(dest, "dist"), {
          recursive: true,
        });
      };
      stagePack("packages/pack-uxui", "@zealakit/zlk-pack-uxui");
      stagePack("packages/pack-coding", "@zealakit/zlk-pack-coding");
      // Also stage @zealakit/zlk-sdk so ESM imports resolve cleanly inside the temp store.
      const sdkDest = path.join(tmpStore, "node_modules", "@zealakit/zlk-sdk");
      fs.mkdirSync(sdkDest, { recursive: true });
      fs.copyFileSync(
        path.join(REPO_ROOT, "packages/sdk/package.json"),
        path.join(sdkDest, "package.json"),
      );
      fs.cpSync(path.join(REPO_ROOT, "packages/sdk/dist"), path.join(sdkDest, "dist"), {
        recursive: true,
      });

      const uxuiRes = await dispatchSatelliteCli("uxui", ["--json"], {
        userToolsDir: tmpStore,
      });
      assert.equal(uxuiRes.dispatched, true);
      if (uxuiRes.dispatched) {
        assert.equal(uxuiRes.result.exitCode, 0, uxuiRes.result.stderr);
        const body = JSON.parse(uxuiRes.result.stdout) as { ok: boolean; mode: string };
        assert.equal(body.ok, true);
        assert.equal(body.mode, "text-only");
      }

      const codingRes = await dispatchSatelliteCli("coding", ["--json"], {
        userToolsDir: tmpStore,
      });
      assert.equal(codingRes.dispatched, true);
      if (codingRes.dispatched) {
        assert.equal(codingRes.result.exitCode, 0, codingRes.result.stderr);
        const body = JSON.parse(codingRes.result.stdout) as {
          ok: boolean;
          tool: { ecosystems: string[] };
        };
        assert.equal(body.ok, true);
        assert.deepEqual(body.tool.ecosystems, ["node", "go", "python", "rust", "godot"]);
      }
    } finally {
      fs.rmSync(tmpStore, { recursive: true, force: true });
    }
  });

  it("stages pack-coding assets with zero symlinks and cleans up completely", () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "zealakit-stage-test-"));
    try {
      const staged = path.join(tmp, ".staged");
      const addRes = stagePackCoding("add", staged);
      assert.equal(addRes.exists, true);
      assert.ok(fs.existsSync(path.join(staged, "templates/LICENSE")));
      assert.ok(fs.existsSync(path.join(staged, "recipes/LICENSE")));
      assert.ok(fs.existsSync(path.join(staged, "LICENSE")));
      assert.ok(fs.existsSync(path.join(staged, "NOTICE")));
      assert.equal(fs.existsSync(path.join(staged, "templates/go/gin-api/.env")), false);
      assert.equal(fs.existsSync(path.join(staged, "templates/go/gin-api/_env")), true);
      assert.equal(fs.existsSync(path.join(staged, "templates/go/gin-api/.env.example")), true);
      assert.equal(fs.existsSync(path.join(staged, "templates/node/react-native/.npmrc")), false);
      assert.equal(fs.existsSync(path.join(staged, "templates/node/react-native/_npmrc")), true);
      assert.equal(
        fs.existsSync(path.join(staged, "templates/python/fastapi-api/.pytest_cache")),
        false,
      );
      assert.equal(
        fs.existsSync(path.join(staged, "templates/python/fastapi-api/src/app/__pycache__")),
        false,
      );

      const rmRes = stagePackCoding("remove", staged);
      assert.equal(rmRes.exists, false);
      for (const entry of ["templates", "recipes", "LICENSE", "NOTICE"]) {
        assert.equal(fs.existsSync(path.join(staged, entry)), false);
      }
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it("advertises MCP capabilities.tools.listChanged: true", async () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "zealakit-mcp-cap-"));
    try {
      const server = createMcpServer({ root: tmp, version: "1.0.0-beta.12" });
      const res = (await server.handle({
        jsonrpc: "2.0",
        id: 1,
        method: "initialize",
        params: {
          protocolVersion: "2025-03-26",
          capabilities: {},
          clientInfo: { name: "test", version: "1" },
        },
      })) as { result: { capabilities: { tools: { listChanged?: boolean } } } };
      assert.equal(res.result.capabilities.tools.listChanged, true);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});
