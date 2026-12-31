import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { sanitizeExcerpt } from "../security/excerpt.js";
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
const MAX_TOOL_CACHE_BYTES = 4 * 1024 * 1024;
const FORBIDDEN_KEYS = new Set(["__proto__", "constructor", "prototype"]);
const DAY_MS = 86_400_000;

/** `$ZEALAKIT_CONFIG_DIR`, else `$XDG_CONFIG_HOME/zealakit`, else `<homeDir>/.config/zealakit`. */
export function resolveUserConfigDir(
  env: NodeJS.ProcessEnv = process.env,
  homeDir: string = os.homedir(),
): string {
  if (env.ZEALAKIT_CONFIG_DIR) return env.ZEALAKIT_CONFIG_DIR;
  const base = env.XDG_CONFIG_HOME || path.join(homeDir, ".config");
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

const SAFE_VERSION_RE = /^[A-Za-z0-9._+-]{1,64}$/;
const SAFE_ETAG_RE = /^(?:W\/)?"[\x21\x23-\x7e]{1,256}"$/;

function sanitizeCachedUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== "https:" || parsed.username || parsed.password || parsed.port) {
      return null;
    }
    return parsed.hostname === "github.com" || parsed.hostname === "www.npmjs.com"
      ? parsed.toString()
      : null;
  } catch {
    return null;
  }
}

function sanitizeCacheEntry(id: string, raw: unknown): ToolCacheEntry | null {
  if (!isPlainObject(raw)) return null;
  if (typeof raw.checkedAt !== "string") return null;
  const hasControlChar = Array.from(raw.checkedAt).some((ch) => {
    const code = ch.charCodeAt(0);
    return code < 0x20 || code === 0x7f;
  });
  if (raw.checkedAt.length > 64 || hasControlChar || !Number.isFinite(Date.parse(raw.checkedAt))) {
    return null;
  }
  const kind =
    raw.kind === "tool" || raw.kind === "skill" || raw.kind === "kit" ? raw.kind : "tool";
  const status =
    raw.status === "ok" || raw.status === "offline" || raw.status === "error"
      ? raw.status
      : "error";
  const latestVersion =
    typeof raw.latestVersion === "string" && SAFE_VERSION_RE.test(raw.latestVersion.trim())
      ? raw.latestVersion.trim()
      : null;
  const etag = typeof raw.etag === "string" && SAFE_ETAG_RE.test(raw.etag) ? raw.etag : undefined;
  return {
    id,
    kind,
    checkedAt: raw.checkedAt,
    latestVersion,
    releaseUrl: sanitizeCachedUrl(raw.releaseUrl),
    ...(etag ? { etag } : {}),
    status,
    ...(typeof raw.error === "string" ? { error: sanitizeExcerpt(raw.error, 200) } : {}),
  };
}

export function readToolCache(cachePath: string = resolveToolCachePath()): ToolCacheFile {
  let raw: string;
  try {
    const stat = fs.lstatSync(cachePath);
    if (stat.isSymbolicLink() || !stat.isFile() || stat.size > MAX_TOOL_CACHE_BYTES) {
      return emptyCache();
    }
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

export function isCacheEntryFresh(
  entry: ToolCacheEntry | undefined,
  ttlDays: number = DEFAULT_LIGHTHOUSE_POLICY.ttlDays,
  nowMs: number = Date.now(),
): boolean {
  if (!entry || entry.status !== "ok") return false;
  const checkedMs = Date.parse(entry.checkedAt);
  if (!Number.isFinite(checkedMs)) return false;
  const age = nowMs - checkedMs;
  const ttlMs = Math.max(1, ttlDays) * DAY_MS;
  return age >= -60_000 && age < ttlMs;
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
