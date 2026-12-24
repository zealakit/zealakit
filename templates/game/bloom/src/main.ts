import { initWindow, runGame } from "@bloomengine/engine";
import {
  createL10n,
  mergeNamespaceCatalog,
  type L10nManifest,
  type LocaleCatalog,
} from "./core/l10n/index.js";
import {
  createBloomStoragePort,
  detectPreferredLocales,
  loadBloomJsonFile,
} from "./engine/l10n-adapter.js";
import { renderFrame } from "./engine/renderer.js";
import { advanceGameState, createInitialState } from "./sim/game-state.js";

const WIDTH = 800;
const HEIGHT = 600;

const DEFAULT_NAMESPACES = ["common", "action", "field", "message", "status", "dialogue"];

const DEFAULT_MANIFEST: L10nManifest = {
  schemaVersion: 1,
  defaultLocale: "en-us",
  supportedLocales: ["en-us", "vi-vn"],
  fallbackChains: { "vi-vn": ["vi", "en-us"] },
  separateAudioLocale: true,
  text: {
    format: "json",
    dir: "locales",
    namespaces: DEFAULT_NAMESPACES,
    requiredKeys: ["common.title", "field.tick", "status.poison.name", "dialogue.intro.greet"],
  },
};

const DEFAULT_CATALOG: LocaleCatalog = {
  "common.title": "Bloom Starter",
  "field.tick": { one: "Tick: {count}", other: "Ticks: {count}" },
  "status.poison.name": "Poison",
  "dialogue.intro.greet": "Welcome.",
};

const BCP47_RE = /^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/;
const NS_RE = /^[a-z][a-z0-9_]*(?:\/[a-z0-9_]+)*$/;
const FORBIDDEN_KEYS = new Set(["__proto__", "constructor", "prototype"]);

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isSafeRelPath(relPath: string): boolean {
  if (relPath.length === 0 || relPath.startsWith("/") || relPath.includes("\\")) return false;
  if (relPath.includes("\0") || relPath.includes(":") || /[\r\n\u2028\u2029]/.test(relPath)) {
    return false;
  }
  return relPath.split("/").every((seg) => seg !== "..");
}

function normalizeTag(raw: string): string {
  return raw.trim().replace(/_/g, "-").toLowerCase();
}

function isValidManifest(raw: unknown): raw is L10nManifest {
  if (!isPlainRecord(raw)) return false;
  if (typeof raw.defaultLocale !== "string") return false;
  const defTag = normalizeTag(raw.defaultLocale);
  if (!BCP47_RE.test(defTag) || FORBIDDEN_KEYS.has(defTag)) return false;
  if (!Array.isArray(raw.supportedLocales) || raw.supportedLocales.length === 0) return false;
  if (!raw.supportedLocales.every((l) => typeof l === "string")) return false;
  if (!isPlainRecord(raw.text) || typeof raw.text.dir !== "string") return false;
  if (!isSafeRelPath(raw.text.dir)) return false;
  return true;
}

const rawManifest = loadBloomJsonFile<unknown>("locales/l10n.json");
const manifest: L10nManifest = isValidManifest(rawManifest) ? rawManifest : DEFAULT_MANIFEST;
const textDir = manifest.text.dir.replace(/\/+$/, "");
const catalogs = Object.create(null) as Record<string, LocaleCatalog>;

for (const locale of manifest.supportedLocales) {
  const tag = normalizeTag(locale);
  if (!BCP47_RE.test(tag) || FORBIDDEN_KEYS.has(tag)) continue;
  const namespaces = manifest.text.namespaces;
  if (Array.isArray(namespaces) && namespaces.length > 0) {
    const merged = Object.create(null) as LocaleCatalog;
    let loadedAny = false;
    for (const ns of namespaces) {
      if (typeof ns !== "string" || !NS_RE.test(ns) || !isSafeRelPath(ns)) continue;
      const entries = loadBloomJsonFile<unknown>(`${textDir}/${tag}/${ns}.json`);
      if (isPlainRecord(entries)) {
        mergeNamespaceCatalog(ns, entries as LocaleCatalog, merged);
        loadedAny = true;
      }
    }
    if (loadedAny) catalogs[tag] = merged;
  } else {
    const loaded = loadBloomJsonFile<unknown>(`${textDir}/${tag}.json`);
    if (isPlainRecord(loaded)) {
      const safe = Object.create(null) as LocaleCatalog;
      mergeNamespaceCatalog("", loaded as LocaleCatalog, safe);
      catalogs[tag] = safe;
    }
  }
}

const defaultTag = normalizeTag(manifest.defaultLocale);
if (BCP47_RE.test(defaultTag) && !FORBIDDEN_KEYS.has(defaultTag) && !Object.hasOwn(catalogs, defaultTag)) {
  catalogs[defaultTag] = DEFAULT_CATALOG;
}

const l10n = createL10n({
  manifest,
  catalogs,
  storage: createBloomStoragePort(),
  preferredLocales: detectPreferredLocales(),
});

let state = createInitialState(WIDTH, HEIGHT);

initWindow(WIDTH, HEIGHT, l10n.t("common.title"));
runGame((dt: number) => {
  state = advanceGameState(state, dt);
  renderFrame(state, l10n);
});
