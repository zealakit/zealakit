import * as bloom from "@bloomengine/engine";
import {
  createMemoryStoragePort,
  type FontSpec,
  type LocalePackSpec,
  type LocaleStoragePort,
} from "../core/l10n/index.js";

// Runtime feature detection keeps this adapter valid on both npm ~0.4.16 and 0.5.x.
const api = bloom as unknown as Record<string, unknown>;

type BloomFontHandle = unknown;

function isSafeAssetPath(relPath: string): boolean {
  if (relPath.length === 0 || relPath.startsWith("/") || relPath.includes("\\")) return false;
  if (relPath.includes("\0") || relPath.includes(":") || /[\r\n\u2028\u2029]/.test(relPath)) {
    return false;
  }
  return relPath.split("/").every((seg) => seg !== "..");
}

export function createBloomStoragePort(): LocaleStoragePort {
  const kvGet = api.kvGet;
  const kvSet = api.kvSet;
  if (typeof kvGet === "function" && typeof kvSet === "function") {
    return {
      get(key: string): string {
        try {
          const value = (kvGet as (k: string) => unknown)(key);
          return typeof value === "string" ? value : "";
        } catch {
          return "";
        }
      },
      set(key: string, value: string): void {
        try {
          (kvSet as (k: string, v: string) => unknown)(key, value);
        } catch {
          // Ignore storage write errors at runtime.
        }
      },
    };
  }
  return createMemoryStoragePort();
}

export function detectPreferredLocales(): string[] {
  const getPreferred = api.getPreferredLanguages;
  if (typeof getPreferred === "function") {
    try {
      const result = (getPreferred as () => unknown)();
      if (
        Array.isArray(result) &&
        result.every((item): item is string => typeof item === "string")
      ) {
        return result
          .map((item) => item.trim().replace(/_/g, "-").toLowerCase())
          .filter((item) => item.length > 0);
      }
    } catch {
      return ["en-us"];
    }
  }
  return ["en-us"];
}

export function loadBloomJsonFile<T>(relPath: string): T | null {
  if (!isSafeAssetPath(relPath)) return null;
  const fileExists = api.fileExists;
  const readFile = api.readFile;
  if (typeof fileExists !== "function" || typeof readFile !== "function") return null;
  try {
    if (!(fileExists as (p: string) => unknown)(relPath)) return null;
    const raw = (readFile as (p: string) => unknown)(relPath);
    if (typeof raw !== "string" || raw.length === 0) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function declareLocalePacks(packs: readonly LocalePackSpec[]): number {
  const declareFn = api.assetPackDeclare;
  if (typeof declareFn !== "function") return 0;
  let declared = 0;
  for (const pack of packs) {
    try {
      (declareFn as (id: string, prefixes: string, bytes: number) => unknown)(
        pack.id,
        pack.prefixes.join(","),
        pack.approxBytes ?? 0,
      );
      declared += 1;
    } catch {
      // Skip pack declarations rejected by the host runtime.
    }
  }
  return declared;
}

export function createFontHandleCache(): {
  resolve(spec: FontSpec, baseSize: number): BloomFontHandle | null;
  dispose(): void;
} {
  const cache = new Map<string, BloomFontHandle>();
  const loadFont = api.loadFont;
  const unloadFont = api.unloadFont;

  return {
    resolve(spec: FontSpec, baseSize: number): BloomFontHandle | null {
      if (!spec.path || !isSafeAssetPath(spec.path) || typeof loadFont !== "function") return null;
      const scaledSize = Math.max(1, Math.round(baseSize * spec.sizeScale));
      const cacheKey = `${spec.path}@${scaledSize}`;
      const existing = cache.get(cacheKey);
      if (existing !== undefined) return existing;
      try {
        const loaded = (loadFont as (path: string, size: number) => unknown)(spec.path, scaledSize);
        if (loaded === null || loaded === undefined || loaded === 0) return null;
        cache.set(cacheKey, loaded);
        return loaded;
      } catch {
        return null;
      }
    },
    dispose(): void {
      if (typeof unloadFont === "function") {
        for (const handle of cache.values()) {
          try {
            (unloadFont as (h: unknown) => void)(handle);
          } catch {
            // Best-effort cleanup during teardown.
          }
        }
      }
      cache.clear();
    },
  };
}
