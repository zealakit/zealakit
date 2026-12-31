import path from "node:path";

import { resolveUserConfigDir } from "../lighthouse/cache.js";
import {
  buildPreInstallReport,
  PREINSTALL_UNTRUSTED_NOTICE,
  type PreInstallFinding,
  type PreInstallGateReport,
  scanPreInstallText,
} from "../lighthouse/preinstall-gate.js";
import { sanitizeExcerpt } from "../security/excerpt.js";
import {
  DEFAULT_MAX_CACHE_BYTES,
  FORBIDDEN_KEYS,
  isPlainObject,
  isTimestampFresh,
  readBoundedJson,
  readVersionedJsonCache,
  SAFE_NODE_PACKAGE_RE,
  writeAtomicJsonCache,
} from "./http-cache.js";
import { DEFAULT_DEPS_TTL_MS } from "./semver.js";

const RN_DIRECTORY_CACHE_FILE = "rn-directory-cache.json";
const RN_DIRECTORY_API_BASE = "https://reactnative.directory/api/libraries";
const MAX_RESPONSE_BYTES = 2 * 1024 * 1024;
const MAX_PACKAGES = 100;
const MAX_CONCURRENCY = 4;
const MAX_CACHE_ENTRIES = 2000;
const SEARCH_LIMIT = 100;
const NOT_FOUND_TTL_MS = 3_600_000;
const DEFAULT_TIMEOUT_MS = 4000;
const RATE_LIMIT_TRIP_THRESHOLD = 3;
const MAX_ALTERNATIVES = 10;
const MAX_RAW_META_CHARS = 4 * 1024;

const OUT_OF_TREE_PLATFORMS = ["macos", "windows", "tvos", "visionos", "fireos"] as const;
export type RnOutOfTreePlatform = (typeof OUT_OF_TREE_PLATFORMS)[number];

export type RnNewArchStatus = true | false | "new-arch-only" | null;

export type RnDirectorySource =
  | "network"
  | "cache"
  | "stale-cache"
  | "offline"
  | "rate-limited"
  | "not-found"
  | "error";

export type RnDirectoryPackageResult = {
  packageName: string;
  found: boolean;
  platforms: {
    ios: boolean;
    android: boolean;
    web: boolean;
    outOfTree?: Partial<Record<RnOutOfTreePlatform, boolean>>;
  };
  compatibility: {
    newArchitecture: RnNewArchStatus;
    expoGo: boolean | null;
    configPlugin: boolean | null;
    swiftPM: boolean | null;
  };
  maintenance: {
    unmaintained: boolean;
    alternatives: string[];
  };
  source: RnDirectorySource;
  stale: boolean;
  checkedAt: string | null;
  error?: string;
};

export type RnDirectoryCheckReport = {
  schemaVersion: 1;
  ok: true;
  readOnly: true;
  neverAutoInstall: true;
  requiresExplicitApproval: true;
  untrustedDataNotice: string;
  registryUrl: string;
  includeOutOfTree: boolean;
  offline: boolean;
  ttlMs: number;
  cacheUsed: boolean;
  fallbackUsed: boolean;
  rateLimited: boolean;
  summary: {
    total: number;
    found: number;
    notFound: number;
    newArchCompatible: number;
    newArchIncompatible: number;
    expoGoCompatible: number;
    expoGoIncompatible: number;
    withConfigPlugin: number;
    swiftPmReady: number;
    unmaintained: number;
    offlineOrFallback: number;
  };
  preInstallGate: PreInstallGateReport;
  packages: RnDirectoryPackageResult[];
};

export type RnDirectoryCacheEntry = {
  packageName: string;
  checkedAt: string;
  found: boolean;
  platforms: {
    ios: boolean;
    android: boolean;
    web: boolean;
    outOfTree: Partial<Record<RnOutOfTreePlatform, boolean>>;
  };
  compatibility: {
    newArchitecture: RnNewArchStatus;
    expoGo: boolean | null;
    configPlugin: boolean | null;
    swiftPM: boolean | null;
  };
  maintenance: {
    unmaintained: boolean;
    alternatives: string[];
  };
  status: "ok" | "not-found";
};

export type RnDirectoryCheckOptions = {
  includeOutOfTree?: boolean;
  offline?: boolean;
  force?: boolean;
  ttlMs?: number;
  timeoutMs?: number;
  cachePath?: string;
  persistCache?: boolean;
  env?: NodeJS.ProcessEnv;
  fetchImpl?: typeof fetch;
  now?: () => number;
};

export function resolveRnDirectoryCachePath(env: NodeJS.ProcessEnv = process.env): string {
  return path.join(resolveUserConfigDir(env), RN_DIRECTORY_CACHE_FILE);
}

function isSafePackageName(value: string): boolean {
  return value.length > 0 && SAFE_NODE_PACKAGE_RE.test(value) && !FORBIDDEN_KEYS.has(value);
}

function normalizeNewArch(value: unknown): RnNewArchStatus {
  if (value === true || value === false) return value;
  if (value === "new-arch-only") return "new-arch-only";
  return null;
}

function normalizeConfigPlugin(value: unknown): boolean | null {
  if (typeof value === "boolean") return value;
  if (typeof value === "string") return value.trim().length > 0 ? true : null;
  return null;
}

/** Shared extraction helper so scanning and normalization inspect the exact same strings. */
function extractAlternativeStrings(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const raw: string[] = [];
  for (const item of value) {
    if (typeof item !== "string") continue;
    const trimmed = item.trim();
    if (!trimmed) continue;
    raw.push(trimmed.slice(0, MAX_RAW_META_CHARS));
    if (raw.length >= MAX_ALTERNATIVES) break;
  }
  return raw;
}

function normalizeAlternatives(candidates: readonly string[]): string[] {
  const out: string[] = [];
  for (const item of candidates) {
    if (isSafePackageName(item)) {
      out.push(item);
    }
  }
  return out;
}

function sanitizeOutOfTree(raw: unknown): Partial<Record<RnOutOfTreePlatform, boolean>> {
  const result: Partial<Record<RnOutOfTreePlatform, boolean>> = {};
  if (!isPlainObject(raw)) return result;
  for (const key of OUT_OF_TREE_PLATFORMS) {
    if (typeof raw[key] === "boolean") {
      result[key] = raw[key];
    }
  }
  return result;
}

function sanitizeCacheEntry(key: string, raw: unknown): RnDirectoryCacheEntry | null {
  if (!isPlainObject(raw)) return null;
  if (typeof raw.packageName !== "string" || raw.packageName !== key) return null;
  if (!isSafePackageName(raw.packageName)) return null;
  if (typeof raw.checkedAt !== "string" || !Number.isFinite(Date.parse(raw.checkedAt))) return null;
  if (!isPlainObject(raw.platforms) || !isPlainObject(raw.compatibility)) return null;
  const maintenance = isPlainObject(raw.maintenance) ? raw.maintenance : {};
  const status = raw.status === "ok" || raw.status === "not-found" ? raw.status : null;
  if (!status) return null;
  const altCandidates = extractAlternativeStrings(maintenance.alternatives);
  return {
    packageName: raw.packageName,
    checkedAt: raw.checkedAt,
    found: raw.found === true,
    platforms: {
      ios: raw.platforms.ios === true,
      android: raw.platforms.android === true,
      web: raw.platforms.web === true,
      outOfTree: sanitizeOutOfTree(raw.platforms.outOfTree),
    },
    compatibility: {
      newArchitecture: normalizeNewArch(raw.compatibility.newArchitecture),
      expoGo: typeof raw.compatibility.expoGo === "boolean" ? raw.compatibility.expoGo : null,
      configPlugin: normalizeConfigPlugin(raw.compatibility.configPlugin),
      swiftPM: typeof raw.compatibility.swiftPM === "boolean" ? raw.compatibility.swiftPM : null,
    },
    maintenance: {
      unmaintained: maintenance.unmaintained === true,
      alternatives: normalizeAlternatives(altCandidates),
    },
    status,
  };
}

function pruneCacheEntries(
  entries: Record<string, RnDirectoryCacheEntry>,
  nowMs: number,
  ttlMs: number,
): Record<string, RnDirectoryCacheEntry> {
  const ordered = Object.entries(entries)
    .filter(
      ([key, entry]) => isSafePackageName(key) && isTimestampFresh(entry.checkedAt, ttlMs, nowMs),
    )
    .sort(([, a], [, b]) => Date.parse(b.checkedAt) - Date.parse(a.checkedAt))
    .slice(0, MAX_CACHE_ENTRIES);
  const pruned = Object.create(null) as Record<string, RnDirectoryCacheEntry>;
  for (const [key, entry] of ordered) {
    pruned[key] = entry;
  }
  return pruned;
}

function buildSearchUrl(packageName: string): string {
  const url = new URL(RN_DIRECTORY_API_BASE);
  url.searchParams.set("search", packageName);
  url.searchParams.set("limit", String(SEARCH_LIMIT));
  return url.toString();
}

function formatPackageResult(
  entry: RnDirectoryCacheEntry,
  source: RnDirectorySource,
  stale: boolean,
  includeOutOfTree: boolean,
  error?: string,
): RnDirectoryPackageResult {
  const outOfTree = includeOutOfTree ? { ...entry.platforms.outOfTree } : undefined;
  return {
    packageName: entry.packageName,
    found: entry.found,
    platforms: {
      ios: entry.platforms.ios,
      android: entry.platforms.android,
      web: entry.platforms.web,
      ...(includeOutOfTree ? { outOfTree } : {}),
    },
    compatibility: { ...entry.compatibility },
    maintenance: {
      unmaintained: entry.maintenance.unmaintained,
      alternatives: [...entry.maintenance.alternatives],
    },
    source,
    stale,
    checkedAt: entry.checkedAt,
    ...(error ? { error } : {}),
  };
}

function emptyPackageResult(
  packageName: string,
  source: RnDirectorySource,
  includeOutOfTree: boolean,
  checkedAt: string | null,
  error?: string,
): RnDirectoryPackageResult {
  return {
    packageName,
    found: false,
    platforms: {
      ios: false,
      android: false,
      web: false,
      ...(includeOutOfTree ? { outOfTree: {} } : {}),
    },
    compatibility: {
      newArchitecture: null,
      expoGo: null,
      configPlugin: null,
      swiftPM: null,
    },
    maintenance: {
      unmaintained: false,
      alternatives: [],
    },
    source,
    stale: source !== "not-found",
    checkedAt,
    ...(error ? { error } : {}),
  };
}

function scanLibraryMetadata(
  packageName: string,
  record: Record<string, unknown>,
  rawAlternativeCandidates: readonly string[],
): PreInstallFinding[] {
  const chunks: string[] = [];
  if (typeof record.configPlugin === "string") {
    chunks.push(record.configPlugin.slice(0, MAX_RAW_META_CHARS));
  }
  if (typeof record.githubUrl === "string") {
    chunks.push(record.githubUrl.slice(0, MAX_RAW_META_CHARS));
  }
  for (const alt of rawAlternativeCandidates) {
    chunks.push(alt);
  }
  if (chunks.length === 0) return [];
  return scanPreInstallText(chunks.join("\n"), `react-native-directory:${packageName}`, "markdown");
}

function isBlockingFinding(finding: PreInstallFinding): boolean {
  return finding.severity === "critical" || finding.severity === "high";
}

function getCachedEntry(
  entries: Record<string, RnDirectoryCacheEntry>,
  pkg: string,
): RnDirectoryCacheEntry | undefined {
  return Object.hasOwn(entries, pkg) ? entries[pkg] : undefined;
}

/**
 * Strictly read-only, opt-in React Native Directory compatibility lookup.
 * Never vendors `react-native-libraries.json`, never installs packages, and
 * gracefully falls back to stale cache / offline metadata when unreachable.
 */
export async function checkReactNativeDirectory(
  packageNames: readonly string[],
  options: RnDirectoryCheckOptions = {},
): Promise<RnDirectoryCheckReport> {
  const includeOutOfTree = options.includeOutOfTree === true;
  const offline = options.offline === true;
  const force = options.force === true;
  const ttlMs = options.ttlMs ?? DEFAULT_DEPS_TTL_MS;
  const nowMs = options.now?.() ?? Date.now();
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const fetchImpl = options.fetchImpl ?? globalThis.fetch;
  const cachePath = options.cachePath ?? resolveRnDirectoryCachePath(options.env);
  const persistCache = options.persistCache !== false && !offline;

  const uniqueNames = [
    ...new Set(packageNames.map((n) => n.trim()).filter((n) => isSafePackageName(n))),
  ].sort();

  const cappedNames = uniqueNames.slice(0, MAX_PACKAGES);
  const overflowNames = uniqueNames.slice(MAX_PACKAGES);

  const cache = readVersionedJsonCache(cachePath, sanitizeCacheEntry, DEFAULT_MAX_CACHE_BYTES);
  const findings: PreInstallFinding[] = [];
  const results: Array<RnDirectoryPackageResult | undefined> = Array.from({
    length: cappedNames.length,
  });

  let cacheUsed = false;
  let fallbackUsed = false;
  let rateLimited = false;
  let cacheDirty = false;
  let consecutive429 = 0;
  let tripped429 = false;
  let nextIdx = 0;

  const serveCached = (
    cached: RnDirectoryCacheEntry,
    source: RnDirectorySource,
    stale: boolean,
    error?: string,
  ): RnDirectoryPackageResult => {
    cacheUsed = true;
    return formatPackageResult(cached, source, stale, includeOutOfTree, error);
  };

  const runWorker = async (): Promise<void> => {
    while (true) {
      const idx = nextIdx;
      nextIdx += 1;
      if (idx >= cappedNames.length) return;
      const pkg = cappedNames[idx]!;
      const cached = getCachedEntry(cache.entries, pkg);
      const effectiveTtl =
        cached?.status === "not-found" ? Math.min(ttlMs, NOT_FOUND_TTL_MS) : ttlMs;
      const fresh = cached ? isTimestampFresh(cached.checkedAt, effectiveTtl, nowMs) : false;

      if (cached && fresh && !force) {
        results[idx] = serveCached(
          cached,
          cached.status === "not-found" ? "not-found" : "cache",
          false,
        );
        continue;
      }

      if (offline || tripped429) {
        fallbackUsed = true;
        if (tripped429) rateLimited = true;
        results[idx] = cached
          ? serveCached(
              cached,
              tripped429 ? "rate-limited" : "stale-cache",
              true,
              tripped429
                ? "Directory rate limit tripped; using cached metadata."
                : "Offline mode: using cached React Native Directory metadata.",
            )
          : emptyPackageResult(
              pkg,
              tripped429 ? "rate-limited" : "offline",
              includeOutOfTree,
              null,
              tripped429
                ? "Directory rate limit tripped; remaining queries skipped."
                : "Offline mode: no cached React Native Directory metadata available.",
            );
        continue;
      }

      const checkedAt = new Date(nowMs).toISOString();
      try {
        const response = await fetchImpl(buildSearchUrl(pkg), {
          headers: {
            Accept: "application/json",
            "User-Agent": "zealakit-rn-compat",
          },
          redirect: "error",
          signal: AbortSignal.timeout(timeoutMs),
        });

        if (response.status === 429) {
          consecutive429 += 1;
          if (consecutive429 >= RATE_LIMIT_TRIP_THRESHOLD) tripped429 = true;
          rateLimited = true;
          fallbackUsed = true;
          results[idx] = cached
            ? serveCached(
                cached,
                "rate-limited",
                true,
                "Directory rate limit (HTTP 429); using cached metadata.",
              )
            : emptyPackageResult(
                pkg,
                "rate-limited",
                includeOutOfTree,
                checkedAt,
                "Directory rate limit (HTTP 429); retry later or pass --offline.",
              );
          continue;
        }

        if (!response.ok) {
          fallbackUsed = true;
          results[idx] = cached
            ? serveCached(
                cached,
                "stale-cache",
                true,
                `Directory returned HTTP ${response.status}; using cached metadata.`,
              )
            : emptyPackageResult(
                pkg,
                "error",
                includeOutOfTree,
                checkedAt,
                `Directory returned HTTP ${response.status}.`,
              );
          continue;
        }

        consecutive429 = 0;
        const body = await readBoundedJson(response, MAX_RESPONSE_BYTES, "Directory");
        const list =
          isPlainObject(body) && Array.isArray(body.libraries) ? body.libraries : undefined;
        if (!list) {
          fallbackUsed = true;
          results[idx] = cached
            ? serveCached(
                cached,
                "stale-cache",
                true,
                "Malformed directory response; using cached metadata.",
              )
            : emptyPackageResult(
                pkg,
                "error",
                includeOutOfTree,
                checkedAt,
                "Malformed React Native Directory response.",
              );
          continue;
        }

        const matched = list.find(
          (item): item is Record<string, unknown> => isPlainObject(item) && item.npmPkg === pkg,
        );

        if (!matched) {
          const truncated =
            list.length >= SEARCH_LIMIT ||
            (isPlainObject(body) && typeof body.total === "number" && body.total > list.length);
          const entry: RnDirectoryCacheEntry = {
            packageName: pkg,
            checkedAt,
            found: false,
            platforms: { ios: false, android: false, web: false, outOfTree: {} },
            compatibility: {
              newArchitecture: null,
              expoGo: null,
              configPlugin: null,
              swiftPM: null,
            },
            maintenance: { unmaintained: false, alternatives: [] },
            status: "not-found",
          };
          // Do not cache `not-found` for truncated search pages (avoids 7-day false misses).
          if (!truncated) {
            cache.entries[pkg] = entry;
            cacheDirty = true;
          }
          results[idx] = formatPackageResult(entry, "not-found", truncated, includeOutOfTree);
          continue;
        }

        const rawAltCandidates = extractAlternativeStrings(matched.alternatives);
        const metaFindings = scanLibraryMetadata(pkg, matched, rawAltCandidates);
        for (const hit of metaFindings) {
          findings.push(hit);
        }
        const blockedByGate = metaFindings.some(isBlockingFinding);

        const entry: RnDirectoryCacheEntry = {
          packageName: pkg,
          checkedAt,
          found: true,
          platforms: {
            ios: matched.ios === true,
            android: matched.android === true,
            web: matched.web === true,
            outOfTree: sanitizeOutOfTree(matched),
          },
          compatibility: {
            newArchitecture: normalizeNewArch(matched.newArchitecture),
            expoGo: typeof matched.expoGo === "boolean" ? matched.expoGo : null,
            configPlugin: normalizeConfigPlugin(matched.configPlugin),
            swiftPM: typeof matched.swiftPM === "boolean" ? matched.swiftPM : null,
          },
          maintenance: {
            unmaintained: matched.unmaintained === true,
            alternatives: normalizeAlternatives(rawAltCandidates),
          },
          status: "ok",
        };
        // Never persist entries flagged by the pre-install security gate.
        if (!blockedByGate) {
          cache.entries[pkg] = entry;
          cacheDirty = true;
        }
        results[idx] = formatPackageResult(entry, "network", false, includeOutOfTree);
      } catch (error) {
        const msg = sanitizeExcerpt(error instanceof Error ? error.message : String(error), 200);
        const isSizeCapError = /size cap/i.test(msg);
        fallbackUsed = true;
        results[idx] = cached
          ? serveCached(cached, "stale-cache", true, `Network error (${msg}); using stale cache.`)
          : emptyPackageResult(
              pkg,
              isSizeCapError ? "error" : "offline",
              includeOutOfTree,
              null,
              `Network error: ${msg}`,
            );
      }
    }
  };

  const workerCount = Math.min(MAX_CONCURRENCY, cappedNames.length);
  await Promise.all(Array.from({ length: workerCount }, () => runWorker()));

  if (cacheDirty && persistCache) {
    try {
      const pruned = {
        schemaVersion: 1 as const,
        entries: pruneCacheEntries(cache.entries, nowMs, ttlMs),
      };
      writeAtomicJsonCache(cachePath, pruned, DEFAULT_MAX_CACHE_BYTES);
    } catch {
      // Cache persistence is best-effort; never fail a read-only compatibility check.
    }
  }

  const packages: RnDirectoryPackageResult[] = results.filter(
    (item): item is RnDirectoryPackageResult => item !== undefined,
  );
  for (const pkg of overflowNames) {
    fallbackUsed = true;
    packages.push(
      emptyPackageResult(
        pkg,
        "error",
        includeOutOfTree,
        null,
        `Skipped: exceeded maximum package query cap (${MAX_PACKAGES}).`,
      ),
    );
  }

  // Scan ALL emitted package alternatives (including cached/stale-cached entries) so tampered
  // or previously cached entries cannot bypass the pre-install gate.
  for (const pkg of packages) {
    if (pkg.source === "network" || pkg.maintenance.alternatives.length === 0) continue;
    for (const hit of scanPreInstallText(
      pkg.maintenance.alternatives.join("\n"),
      `react-native-directory:${pkg.packageName}#cache`,
      "markdown",
    )) {
      findings.push(hit);
    }
  }

  const summary = {
    total: packages.length,
    found: packages.filter((p) => p.found).length,
    notFound: packages.filter((p) => p.source === "not-found").length,
    newArchCompatible: packages.filter(
      (p) =>
        p.compatibility.newArchitecture === true ||
        p.compatibility.newArchitecture === "new-arch-only",
    ).length,
    newArchIncompatible: packages.filter((p) => p.compatibility.newArchitecture === false).length,
    expoGoCompatible: packages.filter((p) => p.compatibility.expoGo === true).length,
    expoGoIncompatible: packages.filter((p) => p.compatibility.expoGo === false).length,
    withConfigPlugin: packages.filter((p) => p.compatibility.configPlugin === true).length,
    swiftPmReady: packages.filter((p) => p.compatibility.swiftPM === true).length,
    unmaintained: packages.filter((p) => p.maintenance.unmaintained).length,
    offlineOrFallback: packages.filter(
      (p) =>
        p.source === "offline" ||
        p.source === "stale-cache" ||
        p.source === "rate-limited" ||
        p.source === "error",
    ).length,
  };

  const preInstallGate = buildPreInstallReport(findings, "react-native-directory");

  return {
    schemaVersion: 1,
    ok: true,
    readOnly: true,
    neverAutoInstall: true,
    requiresExplicitApproval: true,
    untrustedDataNotice: PREINSTALL_UNTRUSTED_NOTICE,
    registryUrl: RN_DIRECTORY_API_BASE,
    includeOutOfTree,
    offline,
    ttlMs,
    cacheUsed,
    fallbackUsed,
    rateLimited,
    summary,
    preInstallGate,
    packages,
  };
}
