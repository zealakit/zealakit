import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import {
  LIGHTHOUSE_TTL_PRESETS,
  type LighthousePolicy,
  type ToolCacheEntry,
  type ToolCacheFile,
  UPGRADE_POLICY_MODES,
  type UpgradePolicyMode,
} from "./types.js";

export const DEFAULT_LIGHTHOUSE_POLICY: LighthousePolicy = {
  ttlDays: 7,
  mode: "notify",
  checkInDoctor: true,
};

const TOOL_CACHE_FILE = "tool-cache.json";
const FORBIDDEN_KEYS = new Set(["__proto__", "constructor", "prototype"]);
const DAY_MS = 86_400_000;

/** `$ZEALAKIT_CONFIG_DIR`, else `$XDG_CONFIG_HOME/zealakit`, else `~/.config/zealakit`. */
export function resolveUserConfigDir(env: NodeJS.ProcessEnv = process.env): string {
  if (env.ZEALAKIT_CONFIG_DIR) return env.ZEALAKIT_CONFIG_DIR;
  const base = env.XDG_CONFIG_HOME || path.join(os.homedir(), ".config");
  return path.join(base, "zealakit");
}

export function resolveToolCachePath(env: NodeJS.ProcessEnv = process.env): string {
  return path.join(resolveUserConfigDir(env), TOOL_CACHE_FILE);
}

function emptyCache(): ToolCacheFile {
  return { schemaVersion: 1, entries: {} };
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function sanitizeCacheEntry(id: string, raw: unknown): ToolCacheEntry | null {
  if (!isPlainObject(raw)) return null;
  if (typeof raw.checkedAt !== "string") return null;
  const kind =
    raw.kind === "tool" || raw.kind === "skill" || raw.kind === "kit" ? raw.kind : "tool";
  const status =
    raw.status === "ok" || raw.status === "offline" || raw.status === "error"
      ? raw.status
      : "error";
  return {
    id,
    kind,
    checkedAt: raw.checkedAt,
    latestVersion: typeof raw.latestVersion === "string" ? raw.latestVersion : null,
    releaseUrl: typeof raw.releaseUrl === "string" ? raw.releaseUrl : null,
    ...(typeof raw.etag === "string" ? { etag: raw.etag } : {}),
    status,
    ...(typeof raw.error === "string" ? { error: raw.error } : {}),
  };
}

export function readToolCache(cachePath: string = resolveToolCachePath()): ToolCacheFile {
  let raw: string;
  try {
    raw = fs.readFileSync(cachePath, "utf-8");
  } catch {
    return emptyCache();
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return emptyCache();
  }
  if (!isPlainObject(parsed) || parsed.schemaVersion !== 1 || !isPlainObject(parsed.entries)) {
    return emptyCache();
  }
  const entries: Record<string, ToolCacheEntry> = {};
  for (const [key, value] of Object.entries(parsed.entries)) {
    if (FORBIDDEN_KEYS.has(key)) continue;
    const entry = sanitizeCacheEntry(key, value);
    if (entry) entries[key] = entry;
  }
  return { schemaVersion: 1, entries };
}

export function writeToolCache(cachePath: string, cache: ToolCacheFile): void {
  const dir = path.dirname(cachePath);
  fs.mkdirSync(dir, { recursive: true });
  const tmpPath = `${cachePath}.tmp.${process.pid}.${Date.now()}`;
  fs.writeFileSync(tmpPath, `${JSON.stringify(cache, null, 2)}\n`, "utf-8");
  fs.renameSync(tmpPath, cachePath);
}

export function isCacheEntryFresh(
  entry: ToolCacheEntry | undefined,
  ttlDays: number = DEFAULT_LIGHTHOUSE_POLICY.ttlDays,
  nowMs: number = Date.now(),
): boolean {
  if (!entry || entry.status !== "ok") return false;
  const checkedMs = Date.parse(entry.checkedAt);
  if (!Number.isFinite(checkedMs)) return false;
  const ttlMs = Math.max(1, ttlDays) * DAY_MS;
  return nowMs - checkedMs < ttlMs;
}

export function isValidTtlDays(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= 365;
}

export function isUpgradePolicyMode(value: unknown): value is UpgradePolicyMode {
  return typeof value === "string" && (UPGRADE_POLICY_MODES as readonly string[]).includes(value);
}

export function formatTtlPresets(): string {
  return LIGHTHOUSE_TTL_PRESETS.join(", ");
}
