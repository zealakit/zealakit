import "../register.js";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, describe, it } from "node:test";

import {
  checkProjectStructure,
  scaffoldProject,
  toLegacyProjectReport,
  withDefaultRecipes,
} from "@zealakit/core/internal";

const REPO_ROOT = path.resolve(import.meta.dirname, "../..");
const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "zealakit-game-l10n-"));
after(() => fs.rmSync(tmpRoot, { recursive: true, force: true }));

let seq = 0;
function freshDir(label: string): string {
  const dir = path.join(tmpRoot, `${label}-${++seq}`);
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

const NAMESPACES = ["common", "action", "field", "message", "status", "dialogue"] as const;

describe("game localization (godot & bloom)", () => {
  it("validates freshly scaffolded godot and bloom sharded l10n baselines (en-us + vi-vn) with 0 errors and 0 warnings", async () => {
    const godotDir = await scaffoldProject(
      {
        projectName: "godot-l10n-ok",
        templateId: "godot",
        recipeIds: withDefaultRecipes("game", [], "godot"),
      },
      freshDir("godot-ok"),
    );
    assert.ok(fs.existsSync(path.join(godotDir, "game/locales/en-us.po")));
    assert.ok(fs.existsSync(path.join(godotDir, "game/locales/vi-vn.po")));
    const godotReport = checkProjectStructure(godotDir);
    assert.equal(godotReport.ok, true, JSON.stringify(godotReport.diagnostics, null, 2));
    assert.equal(godotReport.summary.errors, 0);
    assert.equal(godotReport.summary.warnings, 0);

    const bloomDir = await scaffoldProject(
      {
        projectName: "bloom-l10n-ok",
        templateId: "bloom",
        recipeIds: withDefaultRecipes("game", [], "node"),
      },
      freshDir("bloom-ok"),
    );
    for (const locale of ["en-us", "vi-vn"]) {
      for (const ns of NAMESPACES) {
        assert.ok(
          fs.existsSync(path.join(bloomDir, "locales", locale, `${ns}.json`)),
          `Missing locales/${locale}/${ns}.json`,
        );
      }
    }
    const bloomReport = checkProjectStructure(bloomDir);
    assert.equal(bloomReport.ok, true, JSON.stringify(bloomReport.diagnostics, null, 2));
    assert.equal(bloomReport.summary.errors, 0);
    assert.equal(bloomReport.summary.warnings, 0);
  });

  it("supports optional chapter shards (dialogue/ch01.json) and flags missing secondary shard keys as warn", async () => {
    const dir = await scaffoldProject(
      {
        projectName: "bloom-shard",
        templateId: "bloom",
        recipeIds: withDefaultRecipes("game", [], "node"),
      },
      freshDir("bloom-shard"),
    );
    fs.mkdirSync(path.join(dir, "locales/en-us/dialogue"), { recursive: true });
    fs.writeFileSync(
      path.join(dir, "locales/en-us/dialogue/ch01.json"),
      JSON.stringify({ "npc.line1": "Watch out." }),
    );
    const report = checkProjectStructure(dir);
    assert.equal(report.ok, true, "Missing secondary shard key should warn, not hard-fail.");
    assert.ok(
      report.diagnostics.some(
        (d) =>
          d.code === "GAME_L10N_LOCALE_KEY_MISSING" &&
          d.severity === "warn" &&
          d.message.includes("dialogue.ch01.npc.line1"),
      ),
    );
  });

  it("stays backward-compatible with pre-l10n projects and custom non-en-us defaultLocale", async () => {
    const preGodot = await scaffoldProject(
      {
        projectName: "godot-legacy",
        templateId: "godot",
        recipeIds: withDefaultRecipes("game", [], "godot"),
      },
      freshDir("godot-legacy"),
    );
    fs.rmSync(path.join(preGodot, "game/locales"), { recursive: true, force: true });
    fs.rmSync(path.join(preGodot, "game/core/l10n.gd"), { force: true });
    const legacyReport = checkProjectStructure(preGodot);
    assert.equal(legacyReport.ok, true, JSON.stringify(legacyReport.diagnostics, null, 2));

    const customBloom = await scaffoldProject(
      {
        projectName: "bloom-vi-only",
        templateId: "bloom",
        recipeIds: withDefaultRecipes("game", [], "node"),
      },
      freshDir("bloom-vi"),
    );
    const manifestPath = path.join(customBloom, "locales/l10n.json");
    const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf-8")) as Record<string, unknown>;
    manifest.defaultLocale = "vi-vn";
    manifest.supportedLocales = ["vi-vn"];
    manifest.fallbackChains = {};
    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
    fs.rmSync(path.join(customBloom, "locales/en-us"), { recursive: true, force: true });
    const customReport = checkProjectStructure(customBloom);
    assert.equal(customReport.ok, true, JSON.stringify(customReport.diagnostics, null, 2));
  });

  it("rejects mixed-case and underscore locale tags in manifests and filenames with GAME_L10N_LOCALE_TAG_CASE", async () => {
    const dir = await scaffoldProject(
      {
        projectName: "bloom-case-check",
        templateId: "bloom",
        recipeIds: withDefaultRecipes("game", [], "node"),
      },
      freshDir("bloom-case"),
    );
    const manifestPath = path.join(dir, "locales/l10n.json");
    const base = JSON.parse(fs.readFileSync(manifestPath, "utf-8")) as Record<string, unknown>;

    for (const [label, patch] of [
      ["defaultLocale", { defaultLocale: "en-US", supportedLocales: ["en-US"] }],
      ["supportedLocales", { supportedLocales: ["en-us", "vi_VN"] }],
      ["fallbackChains key", { fallbackChains: { "vi-VN": ["vi", "en-us"] } }],
      ["fallbackChains target", { fallbackChains: { "vi-vn": ["en_US"] } }],
      [
        "packs locales",
        { packs: [{ id: "vo-vi", locales: ["vi-VN"], kind: "vo", prefixes: ["assets/audio/"] }] },
      ],
    ] as const) {
      fs.writeFileSync(manifestPath, JSON.stringify({ ...base, ...patch }));
      const report = checkProjectStructure(dir);
      assert.equal(report.ok, false, `Expected failure for ${label}`);
      assert.ok(
        report.diagnostics.some(
          (d) => d.code === "GAME_L10N_LOCALE_TAG_CASE" && d.severity === "error",
        ),
        `Expected GAME_L10N_LOCALE_TAG_CASE for ${label}, got: ${JSON.stringify(report.diagnostics)}`,
      );
    }

    // Restore valid manifest and test mixed-case directory name on disk
    fs.writeFileSync(manifestPath, JSON.stringify(base));
    fs.mkdirSync(path.join(dir, "locales/fr_FR"), { recursive: true });
    const dirCaseReport = checkProjectStructure(dir);
    assert.equal(dirCaseReport.ok, false);
    assert.ok(
      dirCaseReport.diagnostics.some(
        (d) => d.code === "GAME_L10N_LOCALE_TAG_CASE" && d.path === "locales/fr_FR",
      ),
    );
  });

  it("hard-fails on invalid manifests, ReDoS regexes, fallback cycles, empty plurals, and missing default keys", async () => {
    const dir = await scaffoldProject(
      {
        projectName: "bloom-bad-manifest",
        templateId: "bloom",
        recipeIds: withDefaultRecipes("game", [], "node"),
      },
      freshDir("bloom-bad"),
    );
    const manifestPath = path.join(dir, "locales/l10n.json");
    const base = JSON.parse(fs.readFileSync(manifestPath, "utf-8")) as Record<string, unknown>;

    // 1. ReDoS pattern rejected before compiling
    fs.writeFileSync(manifestPath, JSON.stringify({ ...base, keyNamespacePattern: "^(a+)+$" }));
    let report = checkProjectStructure(dir);
    assert.equal(report.ok, false);
    assert.ok(report.diagnostics.some((d) => d.code === "GAME_L10N_MANIFEST_INVALID"));

    // 2. Fallback cycle (and legacy doctor report preserves fix hint)
    fs.writeFileSync(
      manifestPath,
      JSON.stringify({
        ...base,
        fallbackChains: { "vi-vn": ["fr-fr"], "fr-fr": ["vi-vn"] },
      }),
    );
    report = checkProjectStructure(dir);
    assert.equal(report.ok, false);
    assert.ok(report.diagnostics.some((d) => d.code === "GAME_L10N_FALLBACK_INVALID"));
    const legacy = toLegacyProjectReport(report);
    const recipeCheck = legacy.checks.find((c) => c.id === "recipe-files");
    assert.equal(recipeCheck?.status, "fail");
    assert.ok(recipeCheck?.fix && recipeCheck.fix.length > 0);

    // 3. supportedLocales cap (> 64)
    const manyLocales = Array.from({ length: 65 }, (_, i) => `en-x${i}`);
    manyLocales[0] = "en-us";
    fs.writeFileSync(manifestPath, JSON.stringify({ ...base, supportedLocales: manyLocales }));
    report = checkProjectStructure(dir);
    assert.equal(report.ok, false);
    assert.ok(report.diagnostics.some((d) => d.code === "GAME_L10N_MANIFEST_INVALID"));

    // 4. Path traversal in text.dir
    fs.writeFileSync(
      manifestPath,
      JSON.stringify({ ...base, text: { format: "json", dir: "../outside" } }),
    );
    report = checkProjectStructure(dir);
    assert.equal(report.ok, false);
    assert.ok(report.diagnostics.some((d) => d.code === "GAME_L10N_UNSAFE_PATH"));

    // 5. Empty plural form (`one: ""`) in field.json fails default-locale completeness
    fs.writeFileSync(manifestPath, JSON.stringify(base));
    fs.writeFileSync(
      path.join(dir, "locales/en-us/field.json"),
      JSON.stringify({ tick: { one: "", other: "Ticks: {count}" } }),
    );
    report = checkProjectStructure(dir);
    assert.equal(report.ok, false);
    assert.ok(
      report.diagnostics.some(
        (d) => d.code === "GAME_L10N_DEFAULT_KEY_MISSING" && d.severity === "error",
      ),
    );
  });

  it("checks Godot gettext msgctxt domains, #~ obsolete fuzzy reset, and brace-safe VO remap", async () => {
    const dir = await scaffoldProject(
      {
        projectName: "godot-po-check",
        templateId: "godot",
        recipeIds: withDefaultRecipes("game", [], "godot"),
      },
      freshDir("godot-po"),
    );

    // Obsolete #~ fuzzy entry must NOT leak onto `common:title`; `field:score` is fuzzy; `status:poison.hud` missing.
    fs.writeFileSync(
      path.join(dir, "game/locales/vi-vn.po"),
      [
        'msgid ""',
        'msgstr ""',
        '"Language: vi-vn\\n"',
        '"Plural-Forms: nplurals=1; plural=0;\\n"',
        "",
        "#, fuzzy",
        '#~ msgid "old.key"',
        '#~ msgstr "Old"',
        "",
        'msgctxt "common"',
        'msgid "title"',
        'msgstr "Khởi đầu Godot"',
        "",
        'msgctxt "action"',
        'msgid "play"',
        'msgstr "Chơi"',
        "",
        "#, fuzzy",
        'msgctxt "field"',
        'msgid "score"',
        'msgid_plural "score_plural"',
        'msgstr[0] "Điểm: %d"',
        "",
        'msgctxt "message"',
        'msgid "ready"',
        'msgstr "Sẵn sàng"',
        "",
        'msgctxt "status"',
        'msgid "poison.name"',
        'msgstr "Trúng độc"',
        "",
        'msgctxt "dialogue"',
        'msgid "intro.greet"',
        'msgstr "Chào mừng."',
        "",
      ].join("\n"),
    );

    const projectGodotPath = path.join(dir, "game/project.godot");
    fs.writeFileSync(
      projectGodotPath,
      `${fs.readFileSync(projectGodotPath, "utf-8")}\nlocale/translation_remaps={"res://ui/{hero}.png": PackedStringArray("res://ui/vi_{hero}.png:vi"), "res://locales/audio/en-us/intro.ogg": PackedStringArray("res://locales/audio/vi-vn/intro.ogg:vi")}\n`,
    );

    const report = checkProjectStructure(dir);
    assert.equal(report.ok, true, "Secondary gaps and remap warnings should not hard-fail.");
    const secondaryWarnings = report.diagnostics.filter(
      (d) => d.code === "GAME_L10N_LOCALE_KEY_MISSING",
    );
    assert.ok(secondaryWarnings.some((d) => d.message.includes("status:poison.hud")));
    const fuzzyWarn = secondaryWarnings.find((d) => d.message.includes("fuzzy"));
    assert.ok(fuzzyWarn?.message.includes("field:score"));
    assert.equal(fuzzyWarn?.message.includes("common:title"), false);
    assert.ok(
      report.diagnostics.some(
        (d) => d.code === "GAME_L10N_GODOT_VO_REMAP" && d.severity === "warn",
      ),
    );
  });

  it("hard-fails on text LFS rules including [attr] macros and nested .gitattributes, while allowing -filter unset", async () => {
    const dir = await scaffoldProject(
      {
        projectName: "godot-lfs-bad",
        templateId: "godot",
        recipeIds: withDefaultRecipes("game", [], "godot"),
      },
      freshDir("godot-lfs"),
    );

    fs.writeFileSync(
      path.join(dir, ".gitattributes"),
      "[attr]binlfs filter=lfs diff=lfs merge=lfs -text\n*.po binlfs\n",
    );
    let report = checkProjectStructure(dir);
    assert.equal(report.ok, false);
    assert.ok(report.diagnostics.some((d) => d.code === "GAME_L10N_TEXT_IN_LFS"));

    fs.writeFileSync(path.join(dir, ".gitattributes"), "*.po filter=lfs -filter -merge\n");
    report = checkProjectStructure(dir);
    assert.equal(
      report.diagnostics.some((d) => d.code === "GAME_L10N_TEXT_IN_LFS"),
      false,
    );

    fs.writeFileSync(
      path.join(dir, "game/locales/.gitattributes"),
      "* filter=lfs diff=lfs merge=lfs -text\n",
    );
    report = checkProjectStructure(dir);
    assert.equal(report.ok, false);
    assert.ok(report.diagnostics.some((d) => d.code === "GAME_L10N_TEXT_IN_LFS"));
  });

  it("rejects ancestor directory symlinks for locales/ with SEC_GAME_SYMLINK", async () => {
    const external = freshDir("external-locales");
    fs.writeFileSync(path.join(external, "l10n.json"), "{}");

    const dir = await scaffoldProject(
      {
        projectName: "bloom-symlink-locales",
        templateId: "bloom",
        recipeIds: withDefaultRecipes("game", [], "node"),
      },
      freshDir("bloom-symlink"),
    );
    fs.rmSync(path.join(dir, "locales"), { recursive: true, force: true });
    fs.symlinkSync(external, path.join(dir, "locales"));

    const report = checkProjectStructure(dir);
    assert.equal(report.ok, false);
    assert.ok(
      report.diagnostics.some((d) => d.code === "SEC_GAME_SYMLINK" && d.severity === "error"),
    );
  });

  it("validates optional cuesManifest overrides and blocks traversal paths", async () => {
    const dir = await scaffoldProject(
      {
        projectName: "bloom-cues",
        templateId: "bloom",
        recipeIds: withDefaultRecipes("game", [], "node"),
      },
      freshDir("bloom-cues"),
    );
    const manifestPath = path.join(dir, "locales/l10n.json");
    const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf-8")) as Record<string, unknown>;
    (manifest.media as Record<string, unknown>).cuesManifest = "locales/cues.json";
    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));

    fs.writeFileSync(
      path.join(dir, "locales/cues.json"),
      JSON.stringify([{ id: "dlg.ch01.intro", vo: "ch01/intro.ogg", subtitle: "ch01/intro.vtt" }]),
    );
    let report = checkProjectStructure(dir);
    assert.equal(report.ok, true);
    assert.ok(
      report.diagnostics.some(
        (d) => d.code === "GAME_L10N_MEDIA_OVERRIDE_MISSING" && d.severity === "warn",
      ),
    );

    fs.writeFileSync(
      path.join(dir, "locales/cues.json"),
      JSON.stringify([{ id: "dlg.bad", vo: "../escape.ogg" }]),
    );
    report = checkProjectStructure(dir);
    assert.equal(report.ok, false);
    assert.ok(report.diagnostics.some((d) => d.code === "GAME_L10N_UNSAFE_PATH"));
  });

  it("blocks @bloomengine/* imports inside src/core/l10n/ and skips hardcoded UI-string lint", async () => {
    const dir = await scaffoldProject(
      {
        projectName: "bloom-boundary-l10n",
        templateId: "bloom",
        recipeIds: withDefaultRecipes("game", [], "node"),
      },
      freshDir("bloom-boundary"),
    );

    fs.writeFileSync(
      path.join(dir, "src/engine/hud.ts"),
      'export const debugText = "Player entered dungeon";\n',
    );
    let report = checkProjectStructure(dir);
    assert.equal(report.ok, true);
    assert.equal(
      report.diagnostics.some((d) => d.code.startsWith("GAME_L10N_")),
      false,
    );

    fs.writeFileSync(
      path.join(dir, "src/core/l10n/leak.ts"),
      'import { Colors } from "@bloomengine/engine";\nexport const bad = Colors.White;\n',
    );
    report = checkProjectStructure(dir);
    assert.equal(report.ok, false);
    assert.ok(
      report.diagnostics.some(
        (d) => d.code === "ARCH_DOMAIN_IMPORTS_OUTER" && d.severity === "error",
      ),
    );
  });

  it("runs scaffolded Bloom headless l10n unit tests via tsx", async () => {
    const dir = await scaffoldProject(
      {
        projectName: "bloom-l10n-run",
        templateId: "bloom",
        recipeIds: withDefaultRecipes("game", [], "node"),
      },
      freshDir("bloom-run"),
    );
    const tsxBin = path.join(REPO_ROOT, "node_modules/.bin/tsx");
    const result = spawnSync(tsxBin, ["--test", "tests/sim.test.ts", "tests/l10n.test.ts"], {
      cwd: dir,
      encoding: "utf-8",
    });
    assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
  });

  it("enforces shard caps, byte budgets, symlink checks, exact casing, and PO contextless colons", async () => {
    // 1. Shard file-count DoS cap (> 256)
    const capDir = await scaffoldProject(
      {
        projectName: "bloom-shard-cap",
        templateId: "bloom",
        recipeIds: withDefaultRecipes("game", [], "node"),
      },
      freshDir("bloom-shard-cap"),
    );
    const shardDir = path.join(capDir, "locales/en-us/dialogue");
    fs.mkdirSync(shardDir, { recursive: true });
    for (let i = 0; i <= 256; i += 1) {
      fs.writeFileSync(path.join(shardDir, `s${i}.json`), JSON.stringify({ a: "b" }));
    }
    let report = checkProjectStructure(capDir);
    assert.equal(report.ok, false);
    assert.ok(report.diagnostics.some((d) => d.code === "SEC_SCAN_TRUNCATED"));

    // 2. Default-locale total byte budget (> 16 MiB inside loadJsonNamespaceCatalog)
    const byteDir = await scaffoldProject(
      {
        projectName: "bloom-byte-cap",
        templateId: "bloom",
        recipeIds: withDefaultRecipes("game", [], "node"),
      },
      freshDir("bloom-byte-cap"),
    );
    const byteShardDir = path.join(byteDir, "locales/en-us/dialogue");
    fs.mkdirSync(byteShardDir, { recursive: true });
    const bigPayload = JSON.stringify({ k: "x".repeat(900 * 1024) });
    for (let i = 0; i < 20; i += 1) {
      fs.writeFileSync(path.join(byteShardDir, `big${i}.json`), bigPayload);
    }
    report = checkProjectStructure(byteDir);
    assert.equal(report.ok, false);
    assert.ok(report.diagnostics.some((d) => d.code === "SEC_SCAN_TRUNCATED"));

    // 3. Unlisted symlink in locales/ and non-.json symlink in shard dir
    const symDir = await scaffoldProject(
      {
        projectName: "bloom-sym",
        templateId: "bloom",
        recipeIds: withDefaultRecipes("game", [], "node"),
      },
      freshDir("bloom-sym"),
    );
    const outsideFile = path.join(freshDir("outside"), "secret.txt");
    fs.writeFileSync(outsideFile, "secret");
    fs.symlinkSync(outsideFile, path.join(symDir, "locales/evil.txt"));
    report = checkProjectStructure(symDir);
    assert.equal(report.ok, false);
    assert.ok(report.diagnostics.some((d) => d.code === "SEC_GAME_SYMLINK"));

    fs.rmSync(path.join(symDir, "locales/evil.txt"));
    const symShardDir = path.join(symDir, "locales/en-us/dialogue");
    fs.mkdirSync(symShardDir, { recursive: true });
    fs.symlinkSync(outsideFile, path.join(symShardDir, "leak.txt"));
    report = checkProjectStructure(symDir);
    assert.equal(report.ok, false);
    assert.ok(report.diagnostics.some((d) => d.code === "SEC_GAME_SYMLINK"));

    // 4. Mixed-case fonts key, uppercase shard filename, non-canonical media dir, and __proto__ key
    const caseDir = await scaffoldProject(
      {
        projectName: "bloom-casing-extra",
        templateId: "bloom",
        recipeIds: withDefaultRecipes("game", [], "node"),
      },
      freshDir("bloom-casing-extra"),
    );
    // Non-locale dirs/files must NOT trigger false positives
    fs.mkdirSync(path.join(caseDir, "locales/UI"), { recursive: true });
    fs.mkdirSync(path.join(caseDir, "locales/VO"), { recursive: true });
    fs.writeFileSync(path.join(caseDir, "locales/vo_cues.json"), JSON.stringify({}));
    report = checkProjectStructure(caseDir);
    assert.equal(report.ok, true, JSON.stringify(report.diagnostics, null, 2));

    const manifestPath = path.join(caseDir, "locales/l10n.json");
    const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf-8")) as Record<string, unknown>;
    manifest.fonts = {
      "ja-JP": {
        path: "assets/locales/fonts/cjk.ttf",
        sizeScale: 1,
        lineHeightScale: 1.2,
        rtl: false,
      },
    };
    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
    report = checkProjectStructure(caseDir);
    assert.equal(report.ok, false);
    assert.ok(report.diagnostics.some((d) => d.code === "GAME_L10N_LOCALE_TAG_CASE"));

    delete manifest.fonts;
    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
    fs.mkdirSync(path.join(caseDir, "locales/en-us/dialogue"), { recursive: true });
    fs.writeFileSync(
      path.join(caseDir, "locales/en-us/dialogue/Ch01.json"),
      JSON.stringify({ hi: "Hi" }),
    );
    report = checkProjectStructure(caseDir);
    assert.equal(report.ok, false);
    assert.ok(report.diagnostics.some((d) => d.code === "GAME_L10N_LOCALE_TAG_CASE"));

    fs.rmSync(path.join(caseDir, "locales/en-us/dialogue/Ch01.json"));
    fs.mkdirSync(path.join(caseDir, "assets/locales/audio/vi_VN"), { recursive: true });
    report = checkProjectStructure(caseDir);
    assert.equal(report.ok, false);
    assert.ok(report.diagnostics.some((d) => d.code === "GAME_L10N_LOCALE_TAG_CASE"));

    fs.rmSync(path.join(caseDir, "assets/locales/audio/vi_VN"), { recursive: true });
    fs.writeFileSync(
      path.join(caseDir, "locales/en-us/common.json"),
      '{"__proto__":{"polluted":true},"title":"Bloom"}',
    );
    report = checkProjectStructure(caseDir);
    assert.equal(report.ok, false);
    assert.ok(report.diagnostics.some((d) => d.code === "GAME_L10N_MANIFEST_INVALID"));

    // 5. Shard-only namespace + declaring both parent and shard + untranslated overwrite
    const shardOnlyDir = await scaffoldProject(
      {
        projectName: "bloom-shard-only",
        templateId: "bloom",
        recipeIds: withDefaultRecipes("game", [], "node"),
      },
      freshDir("bloom-shard-only"),
    );
    const soManifestPath = path.join(shardOnlyDir, "locales/l10n.json");
    const soManifest = JSON.parse(fs.readFileSync(soManifestPath, "utf-8")) as {
      text: { namespaces: string[]; requiredKeys: string[] };
    };
    soManifest.text.namespaces = [...soManifest.text.namespaces, "dialogue/ch01"];
    soManifest.text.requiredKeys = [
      "common.title",
      "field.tick",
      "status.poison.name",
      "dialogue.ch01.hi",
    ];
    fs.writeFileSync(soManifestPath, JSON.stringify(soManifest, null, 2));
    fs.rmSync(path.join(shardOnlyDir, "locales/en-us/dialogue.json"));
    fs.mkdirSync(path.join(shardOnlyDir, "locales/en-us/dialogue"), { recursive: true });
    fs.writeFileSync(
      path.join(shardOnlyDir, "locales/en-us/dialogue/ch01.json"),
      JSON.stringify({ hi: "Hello" }),
    );
    report = checkProjectStructure(shardOnlyDir);
    assert.equal(
      report.diagnostics.some((d) => d.severity === "error"),
      false,
      JSON.stringify(report.diagnostics, null, 2),
    );
    // Untranslated shard overwrite removes translated status
    fs.writeFileSync(
      path.join(shardOnlyDir, "locales/en-us/dialogue.json"),
      JSON.stringify({ "ch01.hi": "Hi" }),
    );
    fs.writeFileSync(
      path.join(shardOnlyDir, "locales/en-us/dialogue/ch01.json"),
      JSON.stringify({ hi: "" }),
    );
    report = checkProjectStructure(shardOnlyDir);
    assert.equal(
      report.diagnostics.some((d) => d.code === "GAME_L10N_DEFAULT_KEY_MISSING"),
      true,
      "Expected empty shard overwrite to clear translated status.",
    );

    // 6. Uppercase extension (.JSON)
    const upperExtDir = await scaffoldProject(
      {
        projectName: "bloom-upper-ext",
        templateId: "bloom",
        recipeIds: withDefaultRecipes("game", [], "node"),
      },
      freshDir("bloom-upper-ext"),
    );
    fs.writeFileSync(
      path.join(upperExtDir, "locales/fr-fr.JSON"),
      JSON.stringify({ "common.title": "Bonjour" }),
    );
    report = checkProjectStructure(upperExtDir);
    assert.equal(report.ok, false);
    assert.ok(report.diagnostics.some((d) => d.code === "GAME_L10N_LOCALE_TAG_CASE"));

    // 7. Contextless PO requiredKeys containing ':'
    const godotColonDir = await scaffoldProject(
      {
        projectName: "godot-colon-key",
        templateId: "godot",
        recipeIds: withDefaultRecipes("game", [], "godot"),
      },
      freshDir("godot-colon-key"),
    );
    const gManifestPath = path.join(godotColonDir, "game/locales/l10n.json");
    const gManifest = JSON.parse(fs.readFileSync(gManifestPath, "utf-8")) as {
      text: { requiredKeys: string[] };
    };
    gManifest.text.requiredKeys.push("Score: %d");
    fs.writeFileSync(gManifestPath, JSON.stringify(gManifest, null, 2));
    const gEnPoPath = path.join(godotColonDir, "game/locales/en-us.po");
    fs.appendFileSync(gEnPoPath, '\nmsgid "Score: %d"\nmsgstr "Score: %d"\n');
    const gPotPath = path.join(godotColonDir, "game/locales/messages.pot");
    fs.appendFileSync(gPotPath, '\nmsgid "Score: %d"\nmsgstr ""\n');
    report = checkProjectStructure(godotColonDir);
    assert.equal(
      report.diagnostics.some((d) => d.code === "GAME_L10N_DEFAULT_KEY_MISSING"),
      false,
      JSON.stringify(report.diagnostics, null, 2),
    );
  });

  it("documents field-vs-common namespace boundary across game/FE skills and docs, syncs byte-identically, and keeps starter common catalogs clean", () => {
    const canonicalGameArch = path.join(REPO_ROOT, "recipes/_shared/game-architecture/SKILL.md");
    const canonicalText = fs.readFileSync(canonicalGameArch, "utf-8");
    assert.match(canonicalText, /Namespace boundary contract \(hard gate\)/);
    assert.match(canonicalText, /field\.email/);
    assert.match(canonicalText, /field\.attack_power/);
    assert.match(canonicalText, /Never.*dump `field` keys into `common`/i);

    for (const mirror of [
      "templates/game/godot/.agents/skills/game-architecture/SKILL.md",
      "templates/game/bloom/.agents/skills/game-architecture/SKILL.md",
    ]) {
      assert.equal(
        fs.readFileSync(path.join(REPO_ROOT, mirror), "utf-8"),
        canonicalText,
        `Synced copy drifted from _shared: ${mirror}`,
      );
    }

    const skillPaths = [
      "templates/game/godot/.agents/skills/game-architecture/SKILL.md",
      "templates/game/bloom/.agents/skills/game-architecture/SKILL.md",
      "templates/game/godot/.agents/skills/godot/SKILL.md",
      "templates/game/bloom/.agents/skills/bloom/SKILL.md",
      "templates/node/vite-react/.agents/skills/project-structure/SKILL.md",
      "templates/node/vite-vue/.agents/skills/project-structure/SKILL.md",
      "templates/node/vite-svelte/.agents/skills/project-structure/SKILL.md",
      "templates/node/react-native/.agents/skills/project-structure/SKILL.md",
      "templates/node/next/.agents/skills/project-structure/SKILL.md",
      "templates/node/nuxt/.agents/skills/project-structure/SKILL.md",
      "templates/node/astro-react-client/.agents/skills/project-structure/SKILL.md",
      "templates/node/astro-react-hybrid/.agents/skills/project-structure/SKILL.md",
    ];
    for (const rel of skillPaths) {
      const text = fs.readFileSync(path.join(REPO_ROOT, rel), "utf-8");
      assert.match(
        text,
        /(?:never|do \*\*not\*\*).*dump(?:ed)? `field` keys?[^.\n]*into `common`/i,
        `Missing explicit field-vs-common hard-gate wording in ${rel}`,
      );
      assert.match(
        text,
        /everything in `common`/i,
        `Missing legacy FE regression guardrail in ${rel}`,
      );
    }

    for (const docRel of [
      "docs/guide/templates-and-recipes/templates-and-recipes.en-US.md",
      "docs/guide/templates-and-recipes/templates-and-recipes.vi-VN.md",
    ]) {
      const docText = fs.readFileSync(path.join(REPO_ROOT, docRel), "utf-8");
      assert.match(docText, /`field`.*`common`/i, `Missing namespace boundary note in ${docRel}`);
      assert.match(
        docText,
        /do not dump `field` into `common`|không dồn `field` vào `common`/i,
        `Missing explicit no-dump guidance in ${docRel}`,
      );
    }

    const fieldTokenRe =
      /(?:^|[._-])(email|password|username|phone|address|placeholder|order_total|attack_power|api_url|score|tick)(?:$|[._-])/;
    const collectKeys = (obj: unknown, out: string[] = []): string[] => {
      if (!obj || typeof obj !== "object" || Array.isArray(obj)) return out;
      for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
        out.push(k.toLowerCase());
        collectKeys(v, out);
      }
      return out;
    };

    const commonFiles: string[] = [];
    const walkCommon = (absDir: string): void => {
      for (const entry of fs.readdirSync(absDir, { withFileTypes: true })) {
        if (entry.name === "node_modules" || entry.name === ".git") continue;
        const full = path.join(absDir, entry.name);
        if (entry.isDirectory()) walkCommon(full);
        else if (entry.isFile() && entry.name === "common.json") {
          commonFiles.push(path.relative(REPO_ROOT, full).split(path.sep).join("/"));
        }
      }
    };
    walkCommon(path.join(REPO_ROOT, "templates"));
    walkCommon(path.join(REPO_ROOT, "recipes"));
    assert.ok(
      commonFiles.length >= 18,
      `Expected >= 18 common.json files, got ${commonFiles.length}`,
    );

    for (const rel of commonFiles) {
      const data = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, rel), "utf-8")) as unknown;
      for (const k of collectKeys(data)) {
        // `forgot_password` in starter nav/page copy is a route/page title, not an input field label.
        if (k === "forgot_password") continue;
        assert.equal(fieldTokenRe.test(k), false, `Field key '${k}' must not live inside ${rel}`);
      }
    }

    // Check Godot PO msgctxt "common" entries too
    const godotPoDir = path.join(REPO_ROOT, "templates/game/godot/game/locales");
    for (const entry of fs.readdirSync(godotPoDir)) {
      if (!entry.endsWith(".po")) continue;
      const poText = fs.readFileSync(path.join(godotPoDir, entry), "utf-8");
      const matches = poText.matchAll(/msgctxt\s+"common"\s*\nmsgid\s+"([^"]+)"/g);
      for (const m of matches) {
        const key = (m[1] ?? "").toLowerCase();
        assert.equal(
          fieldTokenRe.test(key),
          false,
          `Field key '${key}' must not live under msgctxt "common" in ${entry}`,
        );
      }
    }
  });
});
