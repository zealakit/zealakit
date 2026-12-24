import assert from "node:assert/strict";
import { test } from "node:test";
import {
  activeCueAt,
  buildFallbackChain,
  createL10n,
  createMemoryStoragePort,
  mergeLocaleNamespaces,
  mergeNamespaceCatalog,
  parseSubtitles,
  resolveFontSpec,
  selectPluralCategory,
  type L10nManifest,
} from "../src/core/l10n/index.js";

const MANIFEST: L10nManifest = {
  schemaVersion: 1,
  defaultLocale: "en-us",
  supportedLocales: ["en-us", "vi-vn"],
  fallbackChains: {
    "vi-vn": ["vi", "en-us"],
    "es-ar": ["es-419"],
    "es-419": ["es-es"],
  },
  separateAudioLocale: true,
  text: {
    format: "json",
    dir: "locales",
    namespaces: ["common", "action", "field", "message", "status", "dialogue"],
    requiredKeys: ["common.title", "field.tick", "status.poison.name", "dialogue.intro.greet"],
  },
  fonts: {
    default: {
      path: "assets/locales/fonts/latin.ttf",
      sizeScale: 1,
      lineHeightScale: 1.25,
      rtl: false,
    },
    "ja-jp": {
      path: "assets/locales/fonts/cjk.ttf",
      sizeScale: 0.95,
      lineHeightScale: 1.4,
      rtl: false,
    },
    "ar-sa": {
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
      locales: ["ja-jp"],
      kind: "vo",
      prefixes: ["assets/locales/audio/ja-jp/"],
      approxBytes: 120000,
    },
  ],
};

test("mergeLocaleNamespaces supports domain namespaces and chapter shards without double prefixing", () => {
  const enCatalog = mergeLocaleNamespaces({
    common: { title: "Bloom" },
    action: { play: "Play" },
    field: { tick: { one: "Tick: {count}", other: "Ticks: {count}" } },
    message: { ready: "Ready" },
    status: { "poison.name": "Poison", "status.poison.hud": "Poisoned" },
    dialogue: { "intro.greet": "Welcome." },
  });
  mergeNamespaceCatalog("dialogue/ch01", { "npc.line1": "Watch out." }, enCatalog);

  assert.equal(enCatalog["common.title"], "Bloom");
  assert.equal(enCatalog["status.poison.name"], "Poison");
  assert.equal(enCatalog["status.poison.hud"], "Poisoned");
  assert.equal(enCatalog["dialogue.intro.greet"], "Welcome.");
  assert.equal(enCatalog["dialogue.ch01.npc.line1"], "Watch out.");
});

test("buildFallbackChain normalizes OS tags to lowercase and walks explicit chains depth-first", () => {
  assert.deepEqual(buildFallbackChain("vi-vn", MANIFEST), ["vi-vn", "vi", "en-us"]);
  assert.deepEqual(buildFallbackChain("vi_VN", MANIFEST), ["vi-vn", "vi", "en-us"]);
  assert.deepEqual(buildFallbackChain("vi-VN", MANIFEST), ["vi-vn", "vi", "en-us"]);
  assert.deepEqual(buildFallbackChain("fr-CA", MANIFEST), ["fr-ca", "fr", "en-us"]);
  assert.deepEqual(buildFallbackChain("es-AR", MANIFEST), [
    "es-ar",
    "es-419",
    "es-es",
    "es",
    "en-us",
  ]);
  assert.deepEqual(buildFallbackChain("ja-JP", MANIFEST, false), ["ja-jp", "ja"]);
});

test("createL10n resolves sharded namespaces across en-us and vi-vn with OS tag normalization and prototype guards", () => {
  const storage = createMemoryStoragePort();
  const missing: string[] = [];
  const l10n = createL10n({
    manifest: MANIFEST,
    storage,
    preferredLocales: ["ja_JP", "vi_VN"],
    onMissingKey: (locale, key) => missing.push(`${locale}:${key}`),
    catalogs: {
      "en-us": mergeLocaleNamespaces({
        common: { title: "Bloom", greet: "Hi {name}" },
        field: { tick: { one: "Tick: {count}", other: "Ticks: {count}" } },
        status: { "poison.name": "Poison", "poison.hud": "Poisoned" },
        dialogue: { "intro.greet": "Welcome." },
      }),
      "vi-vn": mergeLocaleNamespaces({
        common: { title: "Bloom VN" },
        field: { tick: { other: "Nhịp: {count}" } },
        status: { "poison.name": "Trúng độc" },
        dialogue: { "intro.greet": "Chào mừng." },
      }),
    },
  });

  // Auto-selected vi-vn after normalizing vi_VN and skipping unsupported ja_JP
  assert.equal(l10n.getTextLocale(), "vi-vn");
  assert.equal(l10n.t("status.poison.name"), "Trúng độc");
  // Missing secondary key falls back cleanly to en-us
  assert.equal(l10n.t("status.poison.hud"), "Poisoned");
  assert.equal(l10n.t("dialogue.intro.greet"), "Chào mừng.");
  assert.equal(l10n.tn("field.tick", 1), "Nhịp: 1");
  // Prototype keys never leak or crash
  assert.equal(l10n.t("toString"), "[missing:toString]");
  assert.equal(l10n.t("constructor"), "[missing:constructor]");
  assert.equal(l10n.t("common.greet", { name: "Ada" }), "Hi Ada");
  assert.equal(l10n.t("common.greet"), "Hi {name}");
  assert.equal(
    l10n.t("common.greet", { toString: "ignored" } as unknown as Record<string, string>),
    "Hi {name}",
  );
  // Invalid locale input falls back safely to defaultLocale
  assert.equal(l10n.setAudioLocale("../../secret"), "en-us");
  assert.equal(l10n.setTextLocale("vi-VN"), "vi-vn");
  assert.equal(l10n.t("common.title"), "Bloom VN");
  assert.equal(l10n.t("ui.missing"), "[missing:ui.missing]");
  assert.deepEqual(missing, ["vi-vn:toString", "vi-vn:constructor", "vi-vn:ui.missing"]);

  const existing = new Set([
    "assets/locales/audio/en-us/ch01/intro.ogg",
    "assets/locales/subtitles/vi-vn/ch01/intro.vtt",
  ]);
  assert.equal(
    l10n.resolveMediaPath("audio", "ch01/intro.ogg", (p) => existing.has(p)),
    "assets/locales/audio/en-us/ch01/intro.ogg",
  );
  assert.equal(
    l10n.resolveMediaPath("subtitles", "ch01/intro.vtt", (p) => existing.has(p)),
    "assets/locales/subtitles/vi-vn/ch01/intro.vtt",
  );
  assert.equal(
    l10n.resolveMediaPath("audio", "../secret.ogg", () => true),
    null,
  );
  assert.equal(
    l10n.resolveMediaPath("audio", "file:///etc/passwd", () => true),
    null,
  );

  const reloaded = createL10n({ manifest: MANIFEST, storage, catalogs: {} });
  assert.equal(reloaded.getTextLocale(), "vi-vn");
  assert.equal(reloaded.getAudioLocale(), "en-us");
});

test("selectPluralCategory matches CLDR rules for floats, Infinity, Slavic, Arabic, and French", () => {
  assert.equal(selectPluralCategory("en-us", Number.POSITIVE_INFINITY), "other");
  assert.equal(selectPluralCategory("ar-sa", 0), "zero");
  assert.equal(selectPluralCategory("ar-sa", 1.5), "other");
  assert.equal(selectPluralCategory("ar-sa", 2), "two");
  assert.equal(selectPluralCategory("pl-pl", 21), "many");
  assert.equal(selectPluralCategory("pl-pl", 22), "few");
  assert.equal(selectPluralCategory("cs-cz", 1.5), "many");
  assert.equal(selectPluralCategory("cs-cz", 5), "other");
  assert.equal(selectPluralCategory("sr-rs", 5), "other");
  assert.equal(selectPluralCategory("fr-fr", 0.5), "one");
  assert.equal(selectPluralCategory("vi-vn", 1), "other");
});

test("resolveFontSpec normalizes tags, ignores prototype keys, and packs lookup works", () => {
  assert.equal(
    resolveFontSpec(["ja_JP", "en_US"], MANIFEST.fonts).path,
    "assets/locales/fonts/cjk.ttf",
  );
  assert.equal(resolveFontSpec(["ar-SA", "en-US"], MANIFEST.fonts).rtl, true);
  assert.equal(
    resolveFontSpec(["toString"], MANIFEST.fonts).path,
    "assets/locales/fonts/latin.ttf",
  );

  const l10n = createL10n({ manifest: MANIFEST, catalogs: {} });
  assert.equal(l10n.getPacksForLocale("ja_JP").length, 1);
  assert.equal(l10n.getPacksForLocale("en-us").length, 0);
});

test("mergeNamespaceCatalog guards against prototype pollution and malformed inputs", () => {
  const malicious = JSON.parse(
    '{"__proto__":{"polluted":"yes"},"constructor":"bad","prototype":"bad","ok":"OK"}',
  ) as Record<string, string>;
  const merged = mergeNamespaceCatalog("", malicious);
  assert.equal(Object.getPrototypeOf(merged), null);
  assert.equal(({} as Record<string, unknown>).polluted, undefined);
  assert.equal(Object.hasOwn(merged, "__proto__"), false);
  assert.equal(Object.hasOwn(merged, "constructor"), false);
  assert.equal(Object.hasOwn(merged, "prototype"), false);
  assert.equal(merged.ok, "OK");

  const withWeirdNs = mergeNamespaceCatalog("/dialogue//ch01...", { "npc.hi": "Hi" });
  assert.equal(withWeirdNs["dialogue.ch01.npc.hi"], "Hi");

  const nonObject = mergeNamespaceCatalog("common", "abc" as unknown as Record<string, string>);
  assert.equal(Object.keys(nonObject).length, 0);

  const localeMap = JSON.parse(
    '{"__proto__":{"x":"1"},"common":{"ok":"OK"}}',
  ) as Record<string, Record<string, string>>;
  const safeMerged = mergeLocaleNamespaces(localeMap);
  assert.equal(Object.getPrototypeOf(safeMerged), null);
  assert.equal(safeMerged["common.ok"], "OK");
});

test("createL10n falls back safely on null or empty secondary values without throwing", () => {
  const l10n = createL10n({
    manifest: MANIFEST,
    preferredLocales: ["vi-vn"],
    catalogs: {
      "en-us": mergeLocaleNamespaces({
        common: { title: "Bloom" },
        field: { tick: { one: "Tick: {count}", other: "Ticks: {count}" } },
      }),
      "vi-vn": mergeLocaleNamespaces({
        common: { title: null as unknown as string },
        field: { tick: { other: "   " } },
      }),
    },
  });

  assert.equal(l10n.getTextLocale(), "vi-vn");
  assert.equal(l10n.t("common.title"), "Bloom");
  assert.equal(l10n.tn("field.tick", 1), "Tick: 1");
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
