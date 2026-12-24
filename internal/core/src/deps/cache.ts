import path from "node:path";

import { resolveUserConfigDir } from "../lighthouse/cache.js";
import { sanitizeExcerpt } from "../security/excerpt.js";
import {
  FORBIDDEN_KEYS,
  isPlainObject,
  isTimestampFresh,
  readVersionedJsonCache,
  writeAtomicJsonCache,
} from "./http-cache.js";
import { DEFAULT_DEPS_TTL_MS } from "./semver.js";
import type { DepsCacheEntry, DepsCacheFile, DepsEcosystem } from "./types.js";

const DEPS_CACHE_FILE = "deps-cache.json";
export { FORBIDDEN_KEYS };
export const SAFE_VERSION_RE = /^[A-Za-z0-9._+-]{1,64}$/;
export const LIFECYCLE_SCRIPT_KEYS = new Set([
  "preinstall",
  "install",
  "postinstall",
  "prepare",
  "preprepare",
  "postprepare",
]);

export function resolveDepsCachePath(env: NodeJS.ProcessEnv = process.env): string {
  return path.join(resolveUserConfigDir(env), DEPS_CACHE_FILE);
}

export function depsCacheKey(ecosystem: DepsEcosystem, name: string): string {
  return `${ecosystem}:${name}`;
}

export function sanitizeVersion(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (trimmed === "." || trimmed === ".." || FORBIDDEN_KEYS.has(trimmed)) return null;
  return SAFE_VERSION_RE.test(trimmed) ? trimmed : null;
}

function sanitizeLifecycleScripts(value: unknown): Record<string, string> {
  if (!isPlainObject(value)) return {};
  const result: Record<string, string> = {};
  for (const [k, v] of Object.entries(value)) {
    if (FORBIDDEN_KEYS.has(k) || !LIFECYCLE_SCRIPT_KEYS.has(k) || typeof v !== "string") continue;
    result[k] = sanitizeExcerpt(v, 300);
  }
  return result;
}

function sanitizeEntry(key: string, raw: unknown): DepsCacheEntry | null {
  if (!isPlainObject(raw)) return null;
  const eco = raw.ecosystem;
  if (eco !== "node" && eco !== "go" && eco !== "python" && eco !== "rust") return null;
  if (typeof raw.name !== "string" || raw.name.length === 0 || raw.name.length > 200) return null;
  if (key !== depsCacheKey(eco, raw.name)) return null;
  if (typeof raw.checkedAt !== "string" || !Number.isFinite(Date.parse(raw.checkedAt))) return null;
  const status =
    raw.status === "ok" ||
    raw.status === "offline" ||
    raw.status === "rate-limited" ||
    raw.status === "error"
      ? raw.status
      : "error";
  return {
    key,
    ecosystem: eco,
    name: raw.name,
    checkedAt: raw.checkedAt,
    latest: sanitizeVersion(raw.latest),
    latestPrerelease: sanitizeVersion(raw.latestPrerelease),
    deprecated: typeof raw.deprecated === "string" ? sanitizeExcerpt(raw.deprecated, 240) : null,
    lifecycleScripts: sanitizeLifecycleScripts(raw.lifecycleScripts),
    ...(raw.hasInstallScript === true ? { hasInstallScript: true } : {}),
    status,
    ...(typeof raw.error === "string" ? { error: sanitizeExcerpt(raw.error, 200) } : {}),
  };
}

export function readDepsCache(cachePath: string = resolveDepsCachePath()): DepsCacheFile {
  return readVersionedJsonCache(cachePath, sanitizeEntry);
}

export function writeDepsCache(cachePath: string, cache: DepsCacheFile): void {
  writeAtomicJsonCache(cachePath, cache);
}

export function isDepsCacheEntryFresh(
  entry: DepsCacheEntry | undefined,
  ttlMs: number = DEFAULT_DEPS_TTL_MS,
  nowMs: number = Date.now(),
): boolean {
  if (!entry || entry.status !== "ok") return false;
  return isTimestampFresh(entry.checkedAt, ttlMs, nowMs);
}
