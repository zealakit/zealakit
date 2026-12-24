import assert from "node:assert/strict";
import { test } from "node:test";
import {
  activeCueAt,
  buildFallbackChain,
  createL10n,
  createMemoryStoragePort,
  parseSubtitles,
  resolveFontSpec,
  selectPluralCategory,
  type L10nManifest,
} from "../src/core/l10n/index.js";

const MANIFEST: L10nManifest = {
  schemaVersion: 1,
  defaultLocale: "en-US",
  supportedLocales: ["en-US", "vi-VN"],
  fallbackChains: {
    "vi-VN": ["vi", "en-US"],
    "es-AR": ["es-419"],
    "es-419": ["es-ES"],
  },
  separateAudioLocale: true,
  text: {
    format: "json",
    dir: "locales",
    requiredKeys: ["ui.title", "hud.tick"],
  },
  fonts: {
    default: {
      path: "assets/locales/fonts/latin.ttf",
      sizeScale: 1,
      lineHeightScale: 1.25,
      rtl: false,
    },
    "ja-JP": {
      path: "assets/locales/fonts/cjk.ttf",
      sizeScale: 0.95,
      lineHeightScale: 1.4,
      rtl: false,
    },
    "ar-SA": {
      path: "assets/locales/fonts/arabic.ttf",
      sizeScale: 1,
      lineHeightScale: 1.35,
      rtl: true,
    },
  },
  media: {
    voDir: "assets/locales/audio",
    subtitleFormat: "vtt",
    subtitleDir: "assets/locales/subtitles",
    textureDir: "assets/locales/textures",
    cuesManifest: null,
  },
  packs: [
    {
      id: "vo-ja-jp",
      locales: ["ja-JP"],
      kind: "vo",
      prefixes: ["assets/locales/audio/ja-JP/"],
      approxBytes: 120000,
    },
  ],
};

test("buildFallbackChain walks explicit chains depth-first before generic parent strip", () => {
  assert.deepEqual(buildFallbackChain("vi-VN", MANIFEST), ["vi-VN", "vi", "en-US"]);
  assert.deepEqual(buildFallbackChain("vi_VN", MANIFEST), ["vi-VN", "vi", "en-US"]);
  assert.deepEqual(buildFallbackChain("fr-CA", MANIFEST), ["fr-CA", "fr", "en-US"]);
  assert.deepEqual(buildFallbackChain("es-AR", MANIFEST), [
    "es-AR",
    "es-419",
    "es-ES",
    "es",
    "en-US",
  ]);
  assert.deepEqual(buildFallbackChain("ja-JP", MANIFEST, false), ["ja-JP", "ja"]);
});

test("createL10n skips unsupported preferred locales, keeps split locales, and blocks prototype keys", () => {
  const storage = createMemoryStoragePort();
  const missing: string[] = [];
  const l10n = createL10n({
    manifest: MANIFEST,
    storage,
    preferredLocales: ["ja-JP", "vi-VN"],
    onMissingKey: (locale, key) => missing.push(`${locale}:${key}`),
    catalogs: {
      "en-US": {
        "ui.title": "Bloom",
        "hud.tick": { one: "Tick: {count}", other: "Ticks: {count}" },
        "ui.greet": "Hi {name}",
      },
      "vi-VN": {
        "ui.title": "Bloom VN",
        "hud.tick": { other: "Nhịp: {count}" },
      },
    },
  });

  // Auto-selected vi-VN after skipping unsupported ja-JP
  assert.equal(l10n.getTextLocale(), "vi-VN");
  assert.equal(l10n.tn("hud.tick", 1), "Nhịp: 1");
  // Prototype keys never leak or crash
  assert.equal(l10n.t("toString"), "[missing:toString]");
  assert.equal(l10n.t("constructor"), "[missing:constructor]");
  assert.equal(l10n.t("ui.greet", { name: "Ada" }), "Hi Ada");
  assert.equal(l10n.t("ui.greet"), "Hi {name}");
  assert.equal(
    l10n.t("ui.greet", { toString: "ignored" } as unknown as Record<string, string>),
    "Hi {name}",
  );
  // Invalid locale input falls back safely to defaultLocale
  assert.equal(l10n.setAudioLocale("../../secret"), "en-US");
  l10n.setTextLocale("vi-VN");
  assert.equal(l10n.t("ui.title"), "Bloom VN");
  assert.equal(l10n.t("ui.missing"), "[missing:ui.missing]");
  assert.deepEqual(missing, ["vi-VN:toString", "vi-VN:constructor", "vi-VN:ui.missing"]);

  const existing = new Set([
    "assets/locales/audio/en-US/ch01/intro.ogg",
    "assets/locales/subtitles/vi-VN/ch01/intro.vtt",
  ]);
  assert.equal(
    l10n.resolveMediaPath("audio", "ch01/intro.ogg", (p) => existing.has(p)),
    "assets/locales/audio/en-US/ch01/intro.ogg",
  );
  assert.equal(
    l10n.resolveMediaPath("subtitles", "ch01/intro.vtt", (p) => existing.has(p)),
    "assets/locales/subtitles/vi-VN/ch01/intro.vtt",
  );
  assert.equal(
    l10n.resolveMediaPath("audio", "../secret.ogg", () => true),
    null,
  );
  assert.equal(
    l10n.resolveMediaPath("audio", "file:///etc/passwd", () => true),
    null,
  );

  // Re-create from storage to confirm persistence
  const reloaded = createL10n({ manifest: MANIFEST, storage, catalogs: {} });
  assert.equal(reloaded.getTextLocale(), "vi-VN");
  assert.equal(reloaded.getAudioLocale(), "en-US");
});

test("selectPluralCategory matches CLDR rules for floats, Infinity, Slavic, Arabic, and French", () => {
  assert.equal(selectPluralCategory("en-US", Number.POSITIVE_INFINITY), "other");
  assert.equal(selectPluralCategory("ar-SA", 0), "zero");
  assert.equal(selectPluralCategory("ar-SA", 1.5), "other");
  assert.equal(selectPluralCategory("ar-SA", 2), "two");
  assert.equal(selectPluralCategory("pl-PL", 21), "many");
  assert.equal(selectPluralCategory("pl-PL", 22), "few");
  assert.equal(selectPluralCategory("cs-CZ", 1.5), "many");
  assert.equal(selectPluralCategory("cs-CZ", 5), "other");
  assert.equal(selectPluralCategory("sr-RS", 5), "other");
  assert.equal(selectPluralCategory("fr-FR", 0.5), "one");
  assert.equal(selectPluralCategory("vi-VN", 1), "other");
});

test("resolveFontSpec ignores prototype keys and packs lookup works", () => {
  assert.equal(
    resolveFontSpec(["ja-JP", "en-US"], MANIFEST.fonts).path,
    "assets/locales/fonts/cjk.ttf",
  );
  assert.equal(resolveFontSpec(["ar-SA", "en-US"], MANIFEST.fonts).rtl, true);
  assert.equal(
    resolveFontSpec(["toString"], MANIFEST.fonts).path,
    "assets/locales/fonts/latin.ttf",
  );

  const l10n = createL10n({ manifest: MANIFEST, catalogs: {} });
  assert.equal(l10n.getPacksForLocale("ja-JP").length, 1);
  assert.equal(l10n.getPacksForLocale("en-US").length, 0);
});

test("parseSubtitles handles whitespace blank lines, NOTE_01 cue IDs, CR endings, and >=100h timestamps", () => {
  const vtt =
    "\uFEFFWEBVTT\r\n   \r\nNOTE_01\r\n00:00:01.000 --> 00:00:03.500\r\nXin chào!\r\n \r\n100:00:04.000 --> 100:00:06.000\r\nLine 2\r\n";
  const vttCues = parseSubtitles(vtt);
  assert.equal(vttCues.length, 2);
  assert.equal(activeCueAt(vttCues, 2.0)?.text, "Xin chào!");
  assert.equal(activeCueAt(vttCues, 3.8), undefined);
  assert.equal(activeCueAt(vttCues, 360005)?.text, "Line 2");

  const srt = `1\r00:00:00,500 --> 00:00:02,000\rHello world\r`;
  const srtCues = parseSubtitles(srt);
  assert.equal(srtCues.length, 1);
  assert.equal(activeCueAt(srtCues, 1.0)?.text, "Hello world");
});
