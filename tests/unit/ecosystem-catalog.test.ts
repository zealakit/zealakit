import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";

import {
  buildScaffoldPlan,
  getAllCatalogPackages,
  getPackageCatalog,
  getRecipe,
  INFO_SCHEMA_VERSION,
  planIsReady,
  queryMetadata,
} from "@zealakit/core/internal";
import { registerGoEcosystem } from "@zealakit/ecosystem-go";
import { RECIPE_LIST, registerNodeEcosystem } from "@zealakit/ecosystem-node";
import { registerPythonEcosystem } from "@zealakit/ecosystem-python";
import { registerRustEcosystem } from "@zealakit/ecosystem-rust";

import { createMcpServer } from "../../internal/mcp/src/server.js";

registerNodeEcosystem();
registerGoEcosystem();
registerPythonEcosystem();
registerRustEcosystem();

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

function semverMajorMinorPatch(v: string): [number, number, number] {
  const core = v.replace(/^[~^>=<]+/, "").split("-", 1)[0] ?? "0.0.0";
  const parts = core.split(".").map((n) => Number.parseInt(n, 10) || 0);
  return [parts[0] ?? 0, parts[1] ?? 0, parts[2] ?? 0];
}

function rangeMatchesVersion(range: string, version: string): boolean {
  const cleanRange = range.replace(/^[~^]/, "");
  if (cleanRange === version) return true;
  const [rmaj, rmin] = semverMajorMinorPatch(range);
  const [vmaj, vmin] = semverMajorMinorPatch(version);
  return rmaj === vmaj && vmin >= rmin;
}

describe("ecosystem package catalog & quill viewer (Plan 32)", () => {
  it("Guard 1: every @zealakit/* package in RECIPE_LIST exists in bundled catalog with compatible version", () => {
    const catalog = getPackageCatalog("node");
    assert.ok(catalog, "node package catalog must be registered");
    assert.ok(catalog.packages.length >= 100);
    const byName = new Map(getAllCatalogPackages("node").map((p) => [p.name, p]));

    for (const recipe of RECIPE_LIST) {
      if (recipe.manifest.ecosystem !== "node") continue;
      const groups: Array<Record<string, string>> = [
        recipe.manifest.packages,
        recipe.manifest.devDependencies,
        ...Object.values(recipe.manifest.overlayPackages ?? {}),
        ...Object.values(recipe.manifest.overlayDevDependencies ?? {}),
      ];
      for (const group of groups) {
        for (const [pkg, range] of Object.entries(group)) {
          if (!pkg.startsWith("@zealakit/")) continue;
          const entry = byName.get(pkg);
          assert.ok(entry, `Recipe '${recipe.id}' references '${pkg}' missing from catalog`);
          assert.ok(
            rangeMatchesVersion(range, entry.version),
            `Recipe '${recipe.id}' pins '${pkg}@${range}', incompatible with catalog '${entry.version}'`,
          );
        }
      }
    }
  });

  it("Guard 2: no stale beta.4, false /internal pin, or (beta.1) hints for stable recipes", () => {
    const recipesDir = path.join(ROOT, "recipes/node");
    for (const dir of fs.readdirSync(recipesDir).sort()) {
      if (!dir.startsWith("zealakit-")) continue;
      const candidates = [
        path.join(recipesDir, dir, "scaffold/agent-entry.md"),
        path.join(recipesDir, dir, ".agents/skills", dir, "SKILL.md"),
      ];
      for (const file of candidates) {
        if (!fs.existsSync(file)) continue;
        const text = fs.readFileSync(file, "utf-8");
        assert.equal(
          /1\.0\.0-beta\.4/.test(text),
          false,
          `Stale 1.0.0-beta.4 found in ${path.relative(ROOT, file)}`,
        );
        if (dir !== "zealakit-ui-engine") {
          assert.equal(
            /@zealakit\/ui-engine\/internal/.test(text),
            false,
            `Stale @zealakit/ui-engine/internal reference in ${path.relative(ROOT, file)}`,
          );
        }
      }
    }

    for (const recipe of RECIPE_LIST) {
      if (recipe.manifest.ecosystem !== "node" || !recipe.id.startsWith("zealakit-")) continue;
      const pkgVersions = Object.values(recipe.manifest.packages);
      if (
        pkgVersions.length > 0 &&
        pkgVersions.every((v) => v.startsWith("^1.0.0") && !v.includes("-"))
      ) {
        assert.equal(
          /\(beta\.1\)/i.test(recipe.hint ?? ""),
          false,
          `Recipe '${recipe.id}' hint still mentions (beta.1) despite stable ^1.0.0`,
        );
      }
    }
  });

  it("Guard 3: zealakit-quill-viewer is decoupled from ui-engine/quill/dompurify and coexists with zealakit-quill", () => {
    const viewer = getRecipe("zealakit-quill-viewer");
    assert.ok(viewer);
    assert.deepEqual(viewer.dependsOn ?? [], []);

    for (const [templateId, expectedAdapter] of [
      ["vite-react", "@zealakit/quill-viewer-react"],
      ["next", "@zealakit/quill-viewer-react"],
      ["astro-react-client", "@zealakit/quill-viewer-react"],
      ["astro-react-hybrid", "@zealakit/quill-viewer-react"],
      ["vite-vue", "@zealakit/quill-viewer-vue"],
      ["nuxt", "@zealakit/quill-viewer-vue"],
      ["vite-svelte", "@zealakit/quill-viewer-svelte"],
    ] as const) {
      const plan = buildScaffoldPlan({
        projectName: `qv-${templateId}`,
        templateId,
        recipeIds: ["zealakit-quill-viewer"],
      });
      assert.ok(planIsReady(plan), `${templateId} plan failed: ${plan.blockers.join("; ")}`);
      assert.ok("@zealakit/quill-viewer" in plan.packages.dependencies);
      assert.ok(expectedAdapter in plan.packages.dependencies);
      assert.equal("@zealakit/ui-engine" in plan.packages.dependencies, false);
      assert.equal("@zealakit/quill" in plan.packages.dependencies, false);
      assert.equal("dompurify" in plan.packages.dependencies, false);
    }

    const both = buildScaffoldPlan({
      projectName: "qv-both",
      templateId: "astro-react-hybrid",
      recipeIds: ["zealakit-quill", "zealakit-quill-viewer"],
    });
    assert.ok(planIsReady(both), `Coexistence failed: ${both.blockers.join("; ")}`);
  });

  it("Guard 4: MCP list_recipes exposes catalog without adding any new top-level MCP tools", async () => {
    const server = createMcpServer({ version: "1.0.0-test", root: ROOT });
    const listResp = (await server.handle({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/list",
    })) as { result: { tools: Array<{ name: string }> } };
    const toolNames = new Set(listResp.result.tools.map((t) => t.name));
    assert.equal(toolNames.has("list_recipes"), true);
    assert.equal(toolNames.has("list_ecosystem_packages"), false);

    const defaultCall = (await server.handle({
      jsonrpc: "2.0",
      id: 2,
      method: "tools/call",
      params: { name: "list_recipes", arguments: {} },
    })) as { result: { content: Array<{ text: string }> } };
    const defaultRecipes = JSON.parse(defaultCall.result.content[0]!.text) as Array<{
      catalogPackages?: unknown[];
    }>;
    assert.equal(
      defaultRecipes.every((r) => r.catalogPackages === undefined),
      true,
      "default list_recipes({}) must omit catalogPackages",
    );

    const viewerCall = (await server.handle({
      jsonrpc: "2.0",
      id: 3,
      method: "tools/call",
      params: {
        name: "list_recipes",
        arguments: { query: "viewer", includeCatalog: true },
      },
    })) as { result: { content: Array<{ text: string }> } };
    const viewerRecipes = JSON.parse(viewerCall.result.content[0]!.text) as Array<{
      id: string;
      catalogPackages?: Array<{
        name: string;
        requiresUiEngine: boolean;
        exports: string[];
      }>;
    }>;
    const qv = viewerRecipes.find((r) => r.id === "zealakit-quill-viewer");
    assert.ok(qv, "query 'viewer' must find zealakit-quill-viewer");
    const coreViewer = qv.catalogPackages?.find((p) => p.name === "@zealakit/quill-viewer");
    assert.ok(coreViewer);
    assert.equal(coreViewer.requiresUiEngine, false);
    assert.ok(coreViewer.exports.includes("./styles.css"));

    const quillCall = (await server.handle({
      jsonrpc: "2.0",
      id: 4,
      method: "tools/call",
      params: {
        name: "list_recipes",
        arguments: { recipeId: "zealakit-quill", includeCatalog: true },
      },
    })) as { result: { content: Array<{ text: string }> } };
    const quillRecipes = JSON.parse(quillCall.result.content[0]!.text) as Array<{
      id: string;
      catalogPackages?: unknown[];
    }>;
    const quillTotal =
      (quillRecipes[0]?.catalogPackages?.length ?? 0) + (qv.catalogPackages?.length ?? 0);
    assert.equal(quillTotal, 35, "quill + quill-viewer catalog entries must equal 35");
  });

  it("Guard 5: keeps INFO_SCHEMA_VERSION = 5 and validates query length & catalog envelope", () => {
    assert.equal(INFO_SCHEMA_VERSION, 5);
    const bad = queryMetadata({ query: "a".repeat(129) });
    assert.equal(bad.ok, false);

    const ok = queryMetadata({ query: "viewer", includeCatalog: true });
    assert.equal(ok.ok, true);
    if (ok.ok) {
      assert.ok(ok.data.catalog);
      assert.ok(ok.data.catalog.totalPackages >= 4);
      const schema = JSON.parse(
        fs.readFileSync(path.join(ROOT, "schema/info.schema.json"), "utf-8"),
      ) as { properties: { data: { properties: Record<string, unknown> } } };
      assert.ok("catalog" in schema.properties.data.properties);
    }
  });
});
