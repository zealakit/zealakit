import "../register.js";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, describe, it } from "node:test";

import {
  auditSkillDirectory,
  buildScaffoldPlan,
  buildStackPlan,
  checkProjectDeps,
  checkProjectStructure,
  ECOSYSTEMS,
  getInfo,
  getTemplate,
  parseStackSpec,
  planProjectDepsUpgrade,
  scaffoldProject,
  SCOPES,
  toLegacyProjectReport,
  withDefaultRecipes,
} from "@zealakit/core/internal";

import { createZealakit, godotEcosystem, nodeEcosystem } from "../../internal/api/src/index.js";
import { createMcpServer } from "../../internal/mcp/src/server.js";
import { godotManifestAdapter } from "../../packages/pack-coding/ecosystems/godot/src/index.js";

const REPO_ROOT = path.resolve(import.meta.dirname, "../..");
const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "zealakit-game-scope-"));
after(() => fs.rmSync(tmpRoot, { recursive: true, force: true }));

let seq = 0;
function freshDir(label: string): string {
  const dir = path.join(tmpRoot, `${label}-${++seq}`);
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

describe("scope: game ecosystem (godot & bloom)", () => {
  it("registers scope: game and ecosystem: godot with both templates", () => {
    assert.ok(SCOPES.includes("game"));
    assert.ok(ECOSYSTEMS.includes("godot"));

    const info = getInfo({ scope: "game" });
    const ids = info.data.templates.map((t) => t.id).sort();
    assert.deepEqual(ids, ["bloom", "godot"]);

    assert.equal(getTemplate("godot")?.ecosystem, "godot");
    assert.equal(getTemplate("godot")?.srcDir, "game");
    assert.equal(getTemplate("bloom")?.ecosystem ?? "node", "node");
    assert.equal(getTemplate("bloom")?.scope, "game");

    // Legacy template aliases resolve cleanly to canonical IDs
    const aliases: Record<string, string> = {
      "game-godot": "godot",
      "game-bloom": "bloom",
      "py-ai-agent": "ai-agent",
      "py-ai-rag": "ai-rag",
      "py-analytics": "analytics",
      "py-ml-inference": "ml-inference",
      "python-worker": "worker",
      "rust-actix-api": "actix-api",
      "rust-axum-api": "axum-api",
      "rust-cli-worker": "cli-worker",
      "rust-edge-linux": "edge-linux",
      "rust-embedded-mcu": "embedded-mcu",
      "rust-esp-app": "esp-app",
      "rust-file-io": "file-io",
      "rust-gpui-app": "gpui-app",
      "rust-tauri-app": "tauri-app",
      "rust-tauri-desktop": "tauri-app",
      "rust-wasm-core": "wasm-core",
    };
    for (const [legacy, canonical] of Object.entries(aliases)) {
      assert.equal(
        getTemplate(legacy)?.id,
        canonical,
        `Legacy alias '${legacy}' must resolve to '${canonical}'`,
      );
    }
  });

  it("blocks scope: game in monorepo mode and permits polyrepo mode", () => {
    const monoGodot = parseStackSpec("game=godot,api=hono", [], { mode: "monorepo" });
    assert.equal(monoGodot.ok, false);
    if (!monoGodot.ok) {
      assert.match(monoGodot.errors.join(" "), /monorepo|polyrepo/i);
    }
    const monoBloom = parseStackSpec("game=bloom,api=hono", [], { mode: "monorepo" });
    assert.equal(monoBloom.ok, false);
    if (!monoBloom.ok) {
      assert.match(monoBloom.errors.join(" "), /monorepo|polyrepo/i);
    }

    const parsed = parseStackSpec("game=godot,api=hono", [], { mode: "polyrepo" });
    assert.equal(parsed.ok, true);
    if (!parsed.ok) return;
    const plan = buildStackPlan("my-game", parsed.members, {
      cwd: freshDir("polyrepo"),
      mode: "polyrepo",
    });
    assert.equal(plan.mode, "polyrepo");
    assert.equal(plan.blockers.length, 0);
    assert.equal(plan.members.length, 2);
  });

  it("keeps both templates 100% text-only, zero .gitkeep, root-only .gitignore, and clean skill audits", () => {
    const binaryExts = new Set([
      ".png",
      ".jpg",
      ".jpeg",
      ".webp",
      ".wav",
      ".ogg",
      ".mp3",
      ".ogv",
      ".glb",
      ".gltf",
      ".ttf",
      ".otf",
    ]);
    for (const relTpl of ["templates/game/godot", "templates/game/bloom"]) {
      const tplDir = path.join(REPO_ROOT, relTpl);
      const walk = (dir: string): void => {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
          const full = path.join(dir, entry.name);
          const rel = path.relative(tplDir, full).split(path.sep).join("/");
          assert.notEqual(entry.name, ".gitkeep", `Unexpected .gitkeep in ${relTpl}/${rel}`);
          if (entry.name === ".gitignore") {
            assert.equal(rel, ".gitignore", `Nested .gitignore forbidden: ${relTpl}/${rel}`);
          }
          if (entry.isDirectory()) {
            walk(full);
          } else {
            const ext = path.extname(entry.name).toLowerCase();
            assert.equal(
              binaryExts.has(ext),
              false,
              `Binary file forbidden in template: ${relTpl}/${rel}`,
            );
          }
        }
      };
      walk(tplDir);

      const skillsDir = path.join(tplDir, ".agents/skills");
      const audit = auditSkillDirectory(skillsDir);
      assert.equal(
        audit.summary.blocked,
        0,
        `Blocking skill findings in ${relTpl}: ${JSON.stringify(audit.findings)}`,
      );
      assert.equal(
        audit.summary.warnings,
        0,
        `Warning skill findings in ${relTpl}: ${JSON.stringify(audit.findings)}`,
      );
    }

    // Shared game-architecture synced (with binding Rule 0) and clean-architecture absent
    const canonicalGameArch = fs.readFileSync(
      path.join(REPO_ROOT, "recipes/_shared/game-architecture/SKILL.md"),
      "utf-8",
    );
    assert.match(canonicalGameArch, /0\. \*\*Strict architecture compliance \(hard gate\):\*\*/);
    for (const [relTpl, skillName] of [
      ["templates/game/godot", "godot"],
      ["templates/game/bloom", "bloom"],
    ] as const) {
      const syncedPath = path.join(REPO_ROOT, relTpl, ".agents/skills/game-architecture/SKILL.md");
      assert.ok(fs.existsSync(syncedPath));
      assert.equal(fs.readFileSync(syncedPath, "utf-8"), canonicalGameArch);
      assert.equal(
        fs.existsSync(path.join(REPO_ROOT, relTpl, ".agents/skills/clean-architecture")),
        false,
      );
      const engineSkill = fs.readFileSync(
        path.join(REPO_ROOT, relTpl, `.agents/skills/${skillName}/SKILL.md`),
        "utf-8",
      );
      assert.match(engineSkill, /Rule 0 of `\.agents\/skills\/game-architecture\/SKILL\.md`/);
    }
  });

  it("keeps upfront skill token budget untouched and within baseline ceiling", () => {
    const manifest = fs.readFileSync(path.join(REPO_ROOT, "skills/manifest.json"), "utf-8");
    const router = fs.readFileSync(path.join(REPO_ROOT, "skills/zealakit/SKILL.md"), "utf-8");
    const estTokens = Math.ceil((manifest.length + router.length) / 4);
    assert.ok(estTokens <= 1100, `Upfront tokens (${estTokens}) exceeded 1100 baseline ceiling.`);
  });

  it("scaffolds godot and passes check with 0 errors and zero web/API false positives", async () => {
    const dir = await scaffoldProject(
      {
        projectName: "godot-demo",
        templateId: "godot",
        recipeIds: withDefaultRecipes("game", [], "godot"),
      },
      freshDir("godot"),
    );

    assert.ok(fs.existsSync(path.join(dir, "game/project.godot")));
    const report = checkProjectStructure(dir);
    assert.equal(report.ok, true, JSON.stringify(report.diagnostics, null, 2));
    assert.equal(report.summary.errors, 0);
    assert.equal(report.summary.warnings, 0, JSON.stringify(report.diagnostics, null, 2));
    assert.equal(
      report.diagnostics.some(
        (d) => d.code === "DEP_INSTALL_MISSING" || d.code === "DEP_MANIFEST_MISSING",
      ),
      false,
    );
  });

  it("detects Godot static security risks (@tool sink, inline script, .gdextension, enabled editor plugin)", async () => {
    const dir = await scaffoldProject(
      {
        projectName: "godot-sec",
        templateId: "godot",
        recipeIds: withDefaultRecipes("game", [], "godot"),
      },
      freshDir("godot-sec"),
    );

    fs.writeFileSync(
      path.join(dir, "game/bad_tool.gd"),
      '@tool\nextends Node\nfunc _ready():\n\tOS.execute("echo", ["hi"])\n',
    );
    fs.writeFileSync(
      path.join(dir, "game/inline.tscn"),
      '[gd_scene format=3]\n[sub_resource type="GDScript" id="1"]\nscript/source = "extends Node"\n',
    );
    fs.writeFileSync(
      path.join(dir, "game/ext.gdextension"),
      '[configuration]\nentry_symbol = "init"\n',
    );
    const godotCfgPath = path.join(dir, "game/project.godot");
    fs.writeFileSync(
      godotCfgPath,
      `${fs.readFileSync(godotCfgPath, "utf-8")}\n[editor_plugins]\nenabled=PackedStringArray("res://addons/demo/plugin.cfg")\n`,
    );

    const report = checkProjectStructure(dir);
    const codes = new Set(report.diagnostics.map((d) => d.code));
    assert.ok(codes.has("SEC_GODOT_TOOL_SINK"));
    assert.ok(codes.has("SEC_GODOT_INLINE_SCRIPT"));
    assert.ok(codes.has("SEC_GODOT_NATIVE_EXTENSION"));
    assert.ok(codes.has("SEC_GODOT_EDITOR_PLUGIN"));
    assert.equal(report.ok, false);
  });

  it("scaffolds bloom and passes check with 0 errors and zero DDD false positives", async () => {
    const dir = await scaffoldProject(
      {
        projectName: "bloom-demo",
        templateId: "bloom",
        recipeIds: withDefaultRecipes("game", [], "node"),
      },
      freshDir("bloom"),
    );

    const report = checkProjectStructure(dir);
    assert.equal(report.ok, true, JSON.stringify(report.diagnostics, null, 2));
    assert.equal(report.summary.errors, 0);
    assert.equal(report.summary.warnings, 0, JSON.stringify(report.diagnostics, null, 2));
    assert.equal(
      report.diagnostics.some(
        (d) => d.code.startsWith("ARCH_DOMAIN_") || d.code.startsWith("ARCH_CORE_"),
      ),
      false,
    );
  });

  it("detects Bloom perry allowlist, stale .perry-cache, src/sim engine import, and 0.5 loadModelAsync warnings", async () => {
    const dir = await scaffoldProject(
      {
        projectName: "bloom-checks",
        templateId: "bloom",
        recipeIds: withDefaultRecipes("game", [], "node"),
      },
      freshDir("bloom-checks"),
    );

    // 1. Remove perry.allow.nativeLibrary
    const pkgPath = path.join(dir, "package.json");
    const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf-8")) as Record<string, unknown>;
    delete pkg.perry;
    fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2));

    // 2. Leak @bloomengine/engine into src/sim/
    fs.writeFileSync(
      path.join(dir, "src/sim/leak.ts"),
      'import { Colors } from "@bloomengine/engine";\nexport const bad = Colors.White;\n',
    );

    // 3. Install fake 0.5.0 metadata & older .perry-cache
    const bloomPkgDir = path.join(dir, "node_modules/@bloomengine/engine");
    fs.mkdirSync(bloomPkgDir, { recursive: true });
    const bloomPkgPath = path.join(bloomPkgDir, "package.json");
    fs.writeFileSync(
      bloomPkgPath,
      JSON.stringify({
        name: "@bloomengine/engine",
        version: "0.5.1",
        exports: { ".": "./index.js" },
      }),
    );
    const cacheDir = path.join(dir, ".perry-cache");
    fs.mkdirSync(cacheDir, { recursive: true });
    const oldTime = new Date(Date.now() - 60_000);
    fs.utimesSync(cacheDir, oldTime, oldTime);

    fs.writeFileSync(
      path.join(dir, "src/engine/loader.ts"),
      'import "@bloomengine/engine/missing-subpath";\nexport function load() { return loadModelAsync("x.glb"); }\n',
    );

    const report = checkProjectStructure(dir);
    const codes = new Set(report.diagnostics.map((d) => d.code));
    assert.ok(codes.has("GAME_BLOOM_PERRY_ALLOWLIST"));
    assert.ok(codes.has("GAME_SIM_IMPORTS_ENGINE"));
    assert.ok(codes.has("GAME_BLOOM_PERRY_CACHE_STALE"));
    assert.ok(codes.has("GAME_BLOOM_SUBPATH_CHECK"));
    assert.equal(report.ok, false);
  });

  it("treats @bloomengine as lockstep, flags native-ffi-toolchain, and marks 0.4->0.5 as high-risk with .perry-cache reset", async () => {
    const dir = freshDir("bloom-deps");
    fs.writeFileSync(
      path.join(dir, "package.json"),
      JSON.stringify({
        name: "bloom-deps-test",
        dependencies: {
          "@bloomengine/engine": "~0.4.16",
          "@bloomengine/jolt-prebuilt": "~0.4.16",
        },
      }),
    );

    const fakeFetch = (async (input: string | URL | Request) => {
      const url =
        typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
      if (url.includes("@bloomengine%2Fengine")) {
        return new Response(
          JSON.stringify({ "dist-tags": { latest: "0.5.1" }, versions: { "0.5.1": {} } }),
          {
            status: 200,
            headers: { "content-type": "application/json" },
          },
        );
      }
      if (url.includes("@bloomengine%2Fjolt-prebuilt")) {
        return new Response(
          JSON.stringify({ "dist-tags": { latest: "0.5.1" }, versions: { "0.5.1": {} } }),
          {
            status: 200,
            headers: { "content-type": "application/json" },
          },
        );
      }
      return new Response("{}", { status: 404 });
    }) as typeof fetch;

    const report = await checkProjectDeps(dir, {
      fetchImpl: fakeFetch,
      persistCache: false,
      cachePath: path.join(freshDir("bloom-cache"), "cache.json"),
    });

    assert.ok(report.lockstepGroups.some((g) => g.id === "lockstep:node:@bloomengine"));
    assert.equal(report.preInstallGate.blocked, true);
    assert.ok(
      report.preInstallGate.findings.some((f) => f.reason.includes("native-ffi-toolchain")),
    );

    const plan = planProjectDepsUpgrade(report);
    const bloomStage = plan.stages.find((s) => s.id.includes("@bloomengine"));
    assert.ok(bloomStage);
    assert.equal(bloomStage.risk, "high");
    assert.match(bloomStage.verificationCommands[0] ?? "", /\.perry-cache/);

    // --only-major keeps @bloomengine 0.4 -> 0.5 breaking minor bump
    const majorOnly = await checkProjectDeps(dir, {
      onlyMajor: true,
      fetchImpl: fakeFetch,
      persistCache: false,
      cachePath: path.join(freshDir("bloom-cache-major"), "cache.json"),
    });
    assert.ok(majorOnly.items.some((i) => i.dependency === "@bloomengine/engine"));

    // Fresh pre-install bloom project still emits native-ffi-toolchain
    const freshBloom = freshDir("bloom-fresh-deps");
    fs.writeFileSync(
      path.join(freshBloom, "package.json"),
      JSON.stringify({
        name: "bloom-fresh",
        dependencies: { "@bloomengine/engine": "~0.4.16" },
        perry: { allow: { nativeLibrary: ["@bloomengine/engine", "@bloomengine/engine/*"] } },
      }),
    );
    const upToDateFetch = (async () =>
      new Response(
        JSON.stringify({ "dist-tags": { latest: "0.4.16" }, versions: { "0.4.16": {} } }),
        {
          status: 200,
          headers: { "content-type": "application/json" },
        },
      )) as typeof fetch;
    const freshReport = await checkProjectDeps(freshBloom, {
      fetchImpl: upToDateFetch,
      persistCache: false,
      cachePath: path.join(freshDir("bloom-cache-fresh"), "cache.json"),
    });
    assert.equal(freshReport.preInstallGate.blocked, true);
    assert.ok(
      freshReport.preInstallGate.findings.some((f) => f.reason.includes("native-ffi-toolchain")),
    );
  });

  it("enforces Goldfish regression fixes across standalone ecosystems, aliases, MCP, nextSteps, and security", async () => {
    // B5: standalone godotEcosystem exposes only godot (never crashes on bloom); nodeEcosystem owns bloom
    const godotOnly = createZealakit({ ecosystems: [godotEcosystem] });
    assert.deepEqual(
      godotOnly.metadata.getTemplates().map((t) => t.id),
      ["godot"],
    );
    const nodeOnly = createZealakit({ ecosystems: [nodeEcosystem] });
    assert.ok(nodeOnly.metadata.getTemplates().some((t) => t.id === "bloom"));

    // B1: bloom player.ts resolves src/sim/game-state.ts through the @/* alias
    const bloomTsconfig = JSON.parse(
      fs.readFileSync(path.join(REPO_ROOT, "templates/game/bloom/tsconfig.json"), "utf-8"),
    ) as { compilerOptions?: { paths?: Record<string, string[]> } };
    assert.deepEqual(bloomTsconfig.compilerOptions?.paths?.["@/*"], ["./src/*"]);
    assert.ok(
      fs
        .readFileSync(
          path.join(REPO_ROOT, "templates/game/bloom/src/features/player/player.ts"),
          "utf-8",
        )
        .includes("@/sim/game-state.js"),
    );

    // B6: legacy aliases canonicalize across info, buildScaffoldPlan, boundaries, and check
    const legacyInfo = getInfo({ templateId: "rust-axum-api" });
    assert.deepEqual(
      legacyInfo.data.templates.map((t) => t.id),
      ["axum-api"],
    );
    const legacyPlan = buildScaffoldPlan(
      { projectName: "legacy-bloom", templateId: "game-bloom", recipeIds: [] },
      freshDir("legacy-plan"),
    );
    assert.equal(legacyPlan.config.templateId, "bloom");

    // B7: godotManifestAdapter.nextSteps omits duplicate cd
    const steps = godotManifestAdapter.nextSteps(
      {
        projectName: "my-game",
        templateId: "godot",
        recipeIds: [],
      },
      { installed: false, packageManager: "pnpm" },
    );
    assert.equal(
      steps.commands.some((cmd) => cmd.startsWith("cd ")),
      false,
    );

    // B4: MCP server lists both godot and bloom
    const mcp = createMcpServer({ root: REPO_ROOT, version: "1.0.0-beta.13" });
    const mcpRes = (await mcp.handle({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: { name: "list_templates", arguments: { scope: "game" } },
    })) as {
      result?: { content?: Array<{ text?: string }> };
    };
    const parsedMcp = JSON.parse(mcpRes.result?.content?.[0]?.text ?? "[]") as Array<{
      id: string;
    }>;
    assert.deepEqual(parsedMcp.map((t) => t.id).sort(), ["bloom", "godot"]);

    // M1 & M3: godot .gitignore ignores .env, doctor legacy report never says node_modules present
    const godotIgnore = fs.readFileSync(
      path.join(REPO_ROOT, "templates/game/godot/.gitignore"),
      "utf-8",
    );
    assert.match(godotIgnore, /^\.env$/m);
    const godotDir = await scaffoldProject(
      { projectName: "godot-doc", templateId: "godot", recipeIds: [] },
      freshDir("godot-doc"),
    );
    const legacyDoc = toLegacyProjectReport(checkProjectStructure(godotDir));
    const depCheck = legacyDoc.checks.find((c) => c.id === "dependencies");
    assert.equal(depCheck?.message, "game/project.godot present.");

    // B6 + B9 + B10: inline .tscn @tool sink, duplicate [editor_plugins], wildcard perry allowlist,
    // dynamic import() in src/sim/ on legacy game-bloom manifest, and symlink fail-closed
    fs.writeFileSync(
      path.join(godotDir, "game/evil_inline.tscn"),
      '[gd_scene format=3]\n[sub_resource type="GDScript" id="1"]\nscript/source = "@tool\\nextends Node\\nfunc _ready():\\n\\tOS.execute(\\"id\\", [])\\n"\n',
    );
    const cfgPath = path.join(godotDir, "game/project.godot");
    fs.writeFileSync(
      cfgPath,
      `${fs.readFileSync(cfgPath, "utf-8")}\n[editor_plugins]\n\n[editor_plugins]\nenabled=PackedStringArray("res://addons/x/plugin.cfg")\n`,
    );
    fs.writeFileSync(path.join(godotDir, "raw.txt"), "payload");
    fs.symlinkSync(path.join(godotDir, "raw.txt"), path.join(godotDir, "game/link.gd"));
    const godotSecReport = checkProjectStructure(godotDir);
    const inlineDiag = godotSecReport.diagnostics.find((d) => d.path === "game/evil_inline.tscn");
    assert.equal(inlineDiag?.severity, "error");
    assert.ok(godotSecReport.diagnostics.some((d) => d.code === "SEC_GODOT_EDITOR_PLUGIN"));
    assert.ok(godotSecReport.diagnostics.some((d) => d.code === "SEC_GAME_SYMLINK"));

    const bloomDir = await scaffoldProject(
      { projectName: "bloom-sec", templateId: "bloom", recipeIds: [] },
      freshDir("bloom-sec"),
    );
    const manifestPath = path.join(bloomDir, "zealakit.json");
    const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf-8")) as { template: string };
    manifest.template = "game-bloom";
    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
    const pkgPath = path.join(bloomDir, "package.json");
    const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf-8")) as {
      perry?: { allow?: { nativeLibrary?: string[] } };
    };
    pkg.perry = { allow: { nativeLibrary: ["*"] } };
    fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2));
    fs.writeFileSync(
      path.join(bloomDir, "src/sim/dyn-leak.ts"),
      'export const load = () => import("@bloomengine/engine");\n',
    );
    const bloomSecReport = checkProjectStructure(bloomDir);
    assert.ok(
      bloomSecReport.diagnostics.some(
        (d) => d.rule === "template-renamed" && d.severity === "info",
      ),
    );
    assert.ok(
      bloomSecReport.diagnostics.some(
        (d) => d.code === "GAME_BLOOM_PERRY_ALLOWLIST" && d.severity === "error",
      ),
    );
    assert.ok(bloomSecReport.diagnostics.some((d) => d.code === "GAME_SIM_IMPORTS_ENGINE"));
  });
});
