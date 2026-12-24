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

describe("game localization (godot & bloom)", () => {
  it("validates freshly scaffolded godot and bloom l10n baselines with 0 errors and 0 warnings", async () => {
    const godotDir = await scaffoldProject(
      {
        projectName: "godot-l10n-ok",
        templateId: "godot",
        recipeIds: withDefaultRecipes("game", [], "godot"),
      },
      freshDir("godot-ok"),
    );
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
    const bloomReport = checkProjectStructure(bloomDir);
    assert.equal(bloomReport.ok, true, JSON.stringify(bloomReport.diagnostics, null, 2));
    assert.equal(bloomReport.summary.errors, 0);
    assert.equal(bloomReport.summary.warnings, 0);
  });

  it("stays backward-compatible with pre-l10n projects and custom non-en-US defaultLocale", async () => {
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
    manifest.defaultLocale = "vi-VN";
    manifest.supportedLocales = ["vi-VN"];
    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
    fs.rmSync(path.join(customBloom, "locales/en-US.json"));
    fs.writeFileSync(
      path.join(customBloom, "locales/vi-VN.json"),
      JSON.stringify({ "ui.title": "Xin chào", "hud.tick": { other: "Nhịp: {count}" } }),
    );
    const customReport = checkProjectStructure(customBloom);
    assert.equal(customReport.ok, true, JSON.stringify(customReport.diagnostics, null, 2));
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
        fallbackChains: { "vi-VN": ["fr-FR"], "fr-FR": ["vi-VN"] },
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
    manyLocales[0] = "en-US";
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

    // 5. Empty plural form (`one: ""`) fails default-locale completeness
    fs.writeFileSync(manifestPath, JSON.stringify(base));
    fs.writeFileSync(
      path.join(dir, "locales/en-US.json"),
      JSON.stringify({ "ui.title": "Only", "hud.tick": { one: "", other: "Ticks: {count}" } }),
    );
    report = checkProjectStructure(dir);
    assert.equal(report.ok, false);
    assert.ok(
      report.diagnostics.some(
        (d) => d.code === "GAME_L10N_DEFAULT_KEY_MISSING" && d.severity === "error",
      ),
    );
  });

  it("checks Godot gettext .po/.pot parity, msgctxt collisions, #~ obsolete fuzzy reset, and brace-safe VO remap", async () => {
    const dir = await scaffoldProject(
      {
        projectName: "godot-po-check",
        templateId: "godot",
        recipeIds: withDefaultRecipes("game", [], "godot"),
      },
      freshDir("godot-po"),
    );

    const manifestPath = path.join(dir, "game/locales/l10n.json");
    const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf-8")) as Record<string, unknown>;
    manifest.supportedLocales = ["en-US", "vi-VN"];
    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));

    // Obsolete #~ fuzzy entry must NOT leak onto `ui.title`; `hud.score` is genuinely fuzzy.
    fs.writeFileSync(
      path.join(dir, "game/locales/vi_VN.po"),
      [
        'msgid ""',
        'msgstr ""',
        '"Language: vi_VN\\n"',
        '"Plural-Forms: nplurals=1; plural=0;\\n"',
        "",
        "#, fuzzy",
        '#~ msgid "old.key"',
        '#~ msgstr "Old"',
        "",
        'msgid "ui.title"',
        'msgstr "Khởi đầu Godot"',
        "",
        "#, fuzzy",
        'msgid "hud.score"',
        'msgid_plural "hud.score_plural"',
        'msgstr[0] "Điểm: %d"',
        "",
      ].join("\n"),
    );

    // Put a `{hero}` brace inside a string literal before the audio remap.
    const projectGodotPath = path.join(dir, "game/project.godot");
    fs.writeFileSync(
      projectGodotPath,
      `${fs.readFileSync(projectGodotPath, "utf-8")}\nlocale/translation_remaps={"res://ui/{hero}.png": PackedStringArray("res://ui/vi_{hero}.png:vi"), "res://locales/audio/en-US/intro.ogg": PackedStringArray("res://locales/audio/vi-VN/intro.ogg:vi")}\n`,
    );

    const report = checkProjectStructure(dir);
    assert.equal(report.ok, true, "Secondary gaps and remap warnings should not hard-fail.");
    const secondaryWarnings = report.diagnostics.filter(
      (d) => d.code === "GAME_L10N_LOCALE_KEY_MISSING",
    );
    assert.ok(secondaryWarnings.some((d) => d.message.includes("ui.menu.play")));
    const fuzzyWarn = secondaryWarnings.find((d) => d.message.includes("fuzzy"));
    assert.ok(fuzzyWarn?.message.includes("hud.score"));
    assert.equal(fuzzyWarn?.message.includes("ui.title"), false);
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

    // 1. Direct & macro LFS rules
    fs.writeFileSync(
      path.join(dir, ".gitattributes"),
      "[attr]binlfs filter=lfs diff=lfs merge=lfs -text\n*.po binlfs\n",
    );
    let report = checkProjectStructure(dir);
    assert.equal(report.ok, false);
    assert.ok(report.diagnostics.some((d) => d.code === "GAME_L10N_TEXT_IN_LFS"));

    // 2. Unset with -filter should NOT trigger false positive
    fs.writeFileSync(path.join(dir, ".gitattributes"), "*.po filter=lfs -filter -merge\n");
    report = checkProjectStructure(dir);
    assert.equal(
      report.diagnostics.some((d) => d.code === "GAME_L10N_TEXT_IN_LFS"),
      false,
    );

    // 3. Nested game/locales/.gitattributes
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

    // Hardcoded UI strings / logs must NOT trigger any l10n warning or error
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

    // Engine import inside src/core/l10n/ must fail closed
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
});
