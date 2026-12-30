import { type FontRegistry, type FontSpec, resolveFontSpec } from "./fonts.js";
import { type PluralCategory, selectPluralCategory } from "./plurals.js";

export type { FontRegistry, FontSpec } from "./fonts.js";
export { DEFAULT_FONT_SPEC, resolveFontSpec } from "./fonts.js";
export type { PluralCategory } from "./plurals.js";
export { selectPluralCategory } from "./plurals.js";
export type { SubtitleCue } from "./subtitles.js";
export { activeCueAt, parseSubtitles } from "./subtitles.js";

export type PluralEntry = Partial<Record<PluralCategory, string>> & { other: string };
export type LocaleCatalog = Record<string, string | PluralEntry>;

export type LocalePackSpec = {
  id: string;
  locales: string[];
  kind: "vo" | "video" | "textures" | "fonts" | "bundle";
  prefixes: string[];
  approxBytes?: number;
  godotPck?: string;
};

export type L10nManifest = {
  schemaVersion: 1;
  defaultLocale: string;
  supportedLocales: string[];
  fallbackChains?: Record<string, string[]>;
  separateAudioLocale: boolean;
  keyNamespacePattern?: string;
  text: {
    format: "po" | "json";
    dir: string;
    templateFile?: string;
    namespaces?: string[];
    requiredKeys?: string[];
  };
  fonts?: FontRegistry;
  media?: {
    voDir: string;
    subtitleFormat: "vtt" | "srt" | "json";
    subtitleDir: string;
    textureDir: string;
    cuesManifest?: string | null;
  };
  packs?: LocalePackSpec[];
};

export type LocaleStoragePort = {
  get(key: string): string;
  set(key: string, value: string): void;
};

export type L10nOptions = {
  manifest: L10nManifest;
  catalogs: Record<string, LocaleCatalog>;
  storage?: LocaleStoragePort;
  preferredLocales?: readonly string[];
  onMissingKey?: (locale: string, key: string) => void;
};

export type L10nMediaKind = "audio" | "subtitles" | "textures";

export const STORAGE_KEY_TEXT_LOCALE = "l10n.textLocale";
export const STORAGE_KEY_AUDIO_LOCALE = "l10n.audioLocale";

const BCP47_RE = /^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/;
const URI_SCHEME_RE = /^[A-Za-z][A-Za-z0-9+.-]*:/;
const FORBIDDEN_KEYS = new Set(["__proto__", "constructor", "prototype"]);

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isValidCatalogEntry(entry: unknown): entry is string | PluralEntry {
  if (typeof entry === "string") return entry.trim().length > 0;
  if (!isPlainRecord(entry) || !Object.hasOwn(entry, "other")) return false;
  return typeof entry.other === "string" && entry.other.trim().length > 0;
}

function normalizeLocale(tag: string): string {
  return tag.trim().replace(/_/g, "-").toLowerCase();
}

function isValidLocale(tag: string): boolean {
  return BCP47_RE.test(tag);
}

function isSafeRelativeAsset(relPath: string): boolean {
  if (relPath.length === 0 || relPath.startsWith("/") || relPath.includes("\\")) return false;
  if (relPath.includes("\0") || relPath.includes("\r") || relPath.includes("\n")) return false;
  if (URI_SCHEME_RE.test(relPath)) return false;
  return relPath.split("/").every((seg) => seg !== "..");
}

function stripTrailingSlashes(dir: string): string {
  let end = dir.length;
  while (end > 0 && dir[end - 1] === "/") end -= 1;
  return dir.slice(0, end);
}

function visitFallbackDfs(
  current: string,
  manifest: L10nManifest,
  result: string[],
  visited: Set<string>,
): void {
  if (!isValidLocale(current) || visited.has(current)) return;
  visited.add(current);
  result.push(current);

  // Traverse explicit chains depth-first before falling back to generic parent strip.
  const chains = manifest.fallbackChains;
  if (chains && Object.hasOwn(chains, current)) {
    const explicit = chains[current];
    if (Array.isArray(explicit)) {
      for (const target of explicit) {
        if (typeof target === "string") {
          visitFallbackDfs(normalizeLocale(target), manifest, result, visited);
        }
      }
    }
  }

  // The configured default is the final implicit fallback.
  if (current === normalizeLocale(manifest.defaultLocale)) return;
  const dashIdx = current.lastIndexOf("-");
  if (dashIdx > 0) {
    visitFallbackDfs(current.slice(0, dashIdx), manifest, result, visited);
  }
}

export function buildFallbackChain(
  locale: string,
  manifest: L10nManifest,
  includeDefault = true,
): string[] {
  const result: string[] = [];
  const visited = new Set<string>();
  visitFallbackDfs(normalizeLocale(locale), manifest, result, visited);

  if (includeDefault) {
    const def = normalizeLocale(manifest.defaultLocale);
    if (isValidLocale(def) && !result.includes(def)) {
      result.push(def);
    }
  }
  return result;
}

function interpolate(template: string, params?: Record<string, string | number>): string {
  if (!params) return template;
  return template.replace(/\{([a-zA-Z0-9_]+)\}/g, (full, name: string) => {
    if (!Object.hasOwn(params, name)) return full;
    const val = params[name];
    return val === undefined ? full : String(val);
  });
}

function pickInitialLocale(
  manifest: L10nManifest,
  preferred: readonly string[] | undefined,
): string {
  const defaultLocale = normalizeLocale(manifest.defaultLocale);
  if (!preferred) return defaultLocale;
  const supportedSet = new Set(manifest.supportedLocales.map(normalizeLocale));
  for (const raw of preferred) {
    for (const candidate of buildFallbackChain(raw, manifest, false)) {
      if (supportedSet.has(candidate)) return candidate;
    }
  }
  return defaultLocale;
}

/**
 * Merge a single namespace JSON object into flat dot-qualified keys
 * (e.g. `{ "poison.name": "Poison" }` under `"status"` -> `{ "status.poison.name": "Poison" }`).
 */
export function mergeNamespaceCatalog(
  namespace: string,
  entries: LocaleCatalog,
  target: LocaleCatalog = Object.create(null) as LocaleCatalog,
): LocaleCatalog {
  if (!isPlainRecord(entries) || !isPlainRecord(target)) return target;
  const nsDot = namespace
    .trim()
    .replace(/\/+/g, ".")
    .replace(/^\.+|\.+$/g, "")
    .replace(/\.{2,}/g, ".");
  if (FORBIDDEN_KEYS.has(nsDot)) return target;
  const prefix = nsDot.length > 0 ? `${nsDot}.` : "";
  for (const key of Object.keys(entries)) {
    if (!Object.hasOwn(entries, key) || FORBIDDEN_KEYS.has(key)) continue;
    const value = entries[key];
    if (value === undefined || value === null) continue;
    const fullKey = prefix.length > 0 && !key.startsWith(prefix) ? `${prefix}${key}` : key;
    if (FORBIDDEN_KEYS.has(fullKey)) continue;
    target[fullKey] = value as string | PluralEntry;
  }
  return target;
}

export function mergeLocaleNamespaces(nsCatalogs: Record<string, LocaleCatalog>): LocaleCatalog {
  const merged = Object.create(null) as LocaleCatalog;
  if (!isPlainRecord(nsCatalogs)) return merged;
  for (const ns of Object.keys(nsCatalogs)) {
    if (!Object.hasOwn(nsCatalogs, ns) || FORBIDDEN_KEYS.has(ns)) continue;
    const entries = nsCatalogs[ns];
    if (isPlainRecord(entries)) mergeNamespaceCatalog(ns, entries as LocaleCatalog, merged);
  }
  return merged;
}

export function createMemoryStoragePort(): LocaleStoragePort {
  const map = new Map<string, string>();
  return {
    get(key: string): string {
      return map.get(key) ?? "";
    },
    set(key: string, value: string): void {
      map.set(key, value);
    },
  };
}

export type L10nRuntime = {
  getTextLocale(): string;
  setTextLocale(locale: string): string;
  getAudioLocale(): string;
  setAudioLocale(locale: string): string;
  getFallbackChain(locale?: string): string[];
  getFontSpec(locale?: string): FontSpec;
  t(key: string, params?: Record<string, string | number>): string;
  tn(key: string, count: number, params?: Record<string, string | number>): string;
  resolveMediaPath(
    kind: L10nMediaKind,
    relativePath: string,
    existsFn: (candidatePath: string) => boolean,
  ): string | null;
  getPacksForLocale(locale: string): LocalePackSpec[];
};

export function createL10n(options: L10nOptions): L10nRuntime {
  const { manifest, catalogs, onMissingKey } = options;
  const storage = options.storage ?? createMemoryStoragePort();
  const defaultLocale = normalizeLocale(manifest.defaultLocale);

  const savedText = normalizeLocale(storage.get(STORAGE_KEY_TEXT_LOCALE));
  const savedAudio = normalizeLocale(storage.get(STORAGE_KEY_AUDIO_LOCALE));
  const detected = pickInitialLocale(manifest, options.preferredLocales);

  let textLocale = isValidLocale(savedText) ? savedText : detected;
  let audioLocale = isValidLocale(savedAudio) ? savedAudio : detected;

  const lookupEntry = (key: string): { locale: string; entry: string | PluralEntry } | undefined => {
    if (FORBIDDEN_KEYS.has(key)) return undefined;
    for (const candidate of buildFallbackChain(textLocale, manifest)) {
      if (!Object.hasOwn(catalogs, candidate)) continue;
      const catalog = catalogs[candidate];
      if (!isPlainRecord(catalog) || !Object.hasOwn(catalog, key)) continue;
      const entry = catalog[key];
      if (isValidCatalogEntry(entry)) return { locale: candidate, entry };
    }
    return undefined;
  };

  return {
    getTextLocale(): string {
      return textLocale;
    },
    setTextLocale(locale: string): string {
      const normalized = normalizeLocale(locale);
      textLocale = isValidLocale(normalized) ? normalized : defaultLocale;
      storage.set(STORAGE_KEY_TEXT_LOCALE, textLocale);
      return textLocale;
    },
    getAudioLocale(): string {
      return audioLocale;
    },
    setAudioLocale(locale: string): string {
      const normalized = normalizeLocale(locale);
      audioLocale = isValidLocale(normalized) ? normalized : defaultLocale;
      storage.set(STORAGE_KEY_AUDIO_LOCALE, audioLocale);
      return audioLocale;
    },
    getFallbackChain(locale?: string): string[] {
      return buildFallbackChain(locale ?? textLocale, manifest);
    },
    getFontSpec(locale?: string): FontSpec {
      return resolveFontSpec(buildFallbackChain(locale ?? textLocale, manifest), manifest.fonts);
    },
    t(key: string, params?: Record<string, string | number>): string {
      const found = lookupEntry(key);
      if (!found) {
        onMissingKey?.(textLocale, key);
        return `[missing:${key}]`;
      }
      const raw = typeof found.entry === "string" ? found.entry : found.entry.other;
      if (typeof raw !== "string") {
        onMissingKey?.(textLocale, key);
        return `[missing:${key}]`;
      }
      return interpolate(raw, params);
    },
    tn(key: string, count: number, params?: Record<string, string | number>): string {
      const found = lookupEntry(key);
      if (!found) {
        onMissingKey?.(textLocale, key);
        return `[missing:${key}]`;
      }
      let raw: unknown;
      if (typeof found.entry === "string") {
        raw = found.entry;
      } else {
        const category = selectPluralCategory(found.locale, count);
        const candidate = Object.hasOwn(found.entry, category) ? found.entry[category] : undefined;
        raw =
          typeof candidate === "string" && candidate.length > 0 ? candidate : found.entry.other;
      }
      if (typeof raw !== "string") {
        onMissingKey?.(textLocale, key);
        return `[missing:${key}]`;
      }
      return interpolate(raw, { count, ...params });
    },
    resolveMediaPath(
      kind: L10nMediaKind,
      relativePath: string,
      existsFn: (candidatePath: string) => boolean,
    ): string | null {
      if (!isSafeRelativeAsset(relativePath)) return null;
      const rawBase =
        kind === "audio"
          ? (manifest.media?.voDir ?? "assets/locales/audio")
          : kind === "subtitles"
            ? (manifest.media?.subtitleDir ?? "assets/locales/subtitles")
            : (manifest.media?.textureDir ?? "assets/locales/textures");
      if (!isSafeRelativeAsset(rawBase)) return null;
      const baseDir = stripTrailingSlashes(rawBase);
      const activeLocale = kind === "audio" ? audioLocale : textLocale;
      for (const candidate of buildFallbackChain(activeLocale, manifest)) {
        const full = `${baseDir}/${candidate}/${relativePath}`;
        if (existsFn(full)) return full;
      }
      return null;
    },
    getPacksForLocale(locale: string): LocalePackSpec[] {
      const target = normalizeLocale(locale);
      return (manifest.packs ?? []).filter((pack) =>
        pack.locales.some((l) => normalizeLocale(l) === target),
      );
    },
  };
}
