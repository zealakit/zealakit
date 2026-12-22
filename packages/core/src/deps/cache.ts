import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

import { resolveUserConfigDir } from "../lighthouse/cache.js";
import { sanitizeExcerpt } from "../security/excerpt.js";
import { DEFAULT_DEPS_TTL_MS } from "./semver.js";
import type { DepsCacheEntry, DepsCacheFile, DepsEcosystem } from "./types.js";

const DEPS_CACHE_FILE = "deps-cache.json";
const MAX_CACHE_BYTES = 4 * 1024 * 1024;
export const FORBIDDEN_KEYS = new Set(["__proto__", "constructor", "prototype"]);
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

function emptyDepsCache(): DepsCacheFile {
  return { schemaVersion: 1, entries: {} };
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function sanitizeVersion(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (FORBIDDEN_KEYS.has(trimmed)) return null;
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
  let raw: string;
  try {
    const stat = fs.lstatSync(cachePath);
    if (stat.isSymbolicLink() || !stat.isFile() || stat.size > MAX_CACHE_BYTES) {
      return emptyDepsCache();
    }
    raw = fs.readFileSync(cachePath, "utf-8");
  } catch {
    return emptyDepsCache();
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return emptyDepsCache();
  }
  if (!isPlainObject(parsed) || parsed.schemaVersion !== 1 || !isPlainObject(parsed.entries)) {
    return emptyDepsCache();
  }
  const entries: Record<string, DepsCacheEntry> = {};
  for (const [key, value] of Object.entries(parsed.entries)) {
    if (FORBIDDEN_KEYS.has(key)) continue;
    const entry = sanitizeEntry(key, value);
    if (entry) entries[key] = entry;
  }
  return { schemaVersion: 1, entries };
}

export function writeDepsCache(cachePath: string, cache: DepsCacheFile): void {
  const dir = path.dirname(cachePath);
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  const tmpPath = `${cachePath}.tmp.${process.pid}.${crypto.randomBytes(12).toString("hex")}`;
  try {
    fs.writeFileSync(tmpPath, `${JSON.stringify(cache, null, 2)}\n`, {
      encoding: "utf-8",
      flag: "wx",
      mode: 0o600,
    });
    fs.renameSync(tmpPath, cachePath);
  } catch (error) {
    try {
      fs.rmSync(tmpPath, { force: true });
    } catch {
      // Best-effort cleanup
    }
    throw error;
  }
}

export function isDepsCacheEntryFresh(
  entry: DepsCacheEntry | undefined,
  ttlMs: number = DEFAULT_DEPS_TTL_MS,
  nowMs: number = Date.now(),
): boolean {
  if (!entry || entry.status !== "ok") return false;
  const checkedMs = Date.parse(entry.checkedAt);
  if (!Number.isFinite(checkedMs)) return false;
  const age = nowMs - checkedMs;
  return age >= -60_000 && age < ttlMs;
}
