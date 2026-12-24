import fs from "node:fs";
import path from "node:path";

import {
  buildPreInstallReport,
  PREINSTALL_UNTRUSTED_NOTICE,
  type PreInstallFinding,
  scanPreInstallText,
} from "../lighthouse/preinstall-gate.js";
import { sanitizeExcerpt } from "../security/excerpt.js";
import { DEPS_ADAPTERS, getDepsAdapter } from "./adapters.js";
import {
  depsCacheKey,
  isDepsCacheEntryFresh,
  readDepsCache,
  resolveDepsCachePath,
  sanitizeVersion,
  writeDepsCache,
} from "./cache.js";
import { readBoundedJson } from "./http-cache.js";
import { checkReactNativeDirectory } from "./rn-directory.js";
import { classifyUpdate, DEFAULT_DEPS_TTL_MS, parseSemver } from "./semver.js";
import type {
  DependencyRecord,
  DepsCacheEntry,
  DepsCheckOptions,
  DepsCheckReport,
  DepsEcosystem,
  DepsPlanReport,
  DepUpdateItem,
  LockstepGroup,
  RegistryPackageInfo,
  UpgradeStage,
} from "./types.js";

const DEFAULT_TIMEOUT_MS = 4000;
const MAX_REGISTRY_RESPONSE_BYTES = 2 * 1024 * 1024;
const MAX_VERSION_DOC_BYTES = 512 * 1024;
const MAX_CONCURRENCY = 6;
const MAX_UNIQUE_DEPS = 500;
const RATE_LIMIT_TRIP_THRESHOLD = 3;

const LOCKSTEP_SCOPES = new Set([
  "@nestjs",
  "@zealakit",
  "@astrojs",
  "@angular",
  "@babel",
  "@mui",
  "@trpc",
  "@prisma",
  "@sveltejs",
  "@vue",
  "@tanstack",
  "@vitest",
  "@testing-library",
  "@bloomengine",
]);

const KNOWN_LOCKSTEP_PAIRS: readonly (readonly [string, readonly string[]])[] = [
  ["react", ["react", "react-dom"]],
  ["prisma", ["prisma", "@prisma/client"]],
  ["vue", ["vue", "@vue/server-renderer"]],
];

type RawMetadataPayload = {
  rawDeprecated?: string | null;
  rawLifecycleScripts?: Record<string, string>;
};

function detectScopes(projectDir: string, requested?: readonly DepsEcosystem[]): DepsEcosystem[] {
  if (requested && requested.length > 0) return [...new Set(requested)];
  return DEPS_ADAPTERS.filter((adapter) => adapter.detect(projectDir)).map(
    (adapter) => adapter.ecosystem,
  );
}

function buildLockstepGroups(records: readonly DependencyRecord[]): {
  groups: LockstepGroup[];
  membership: Map<string, string>;
} {
  const byDep = new Map<string, Set<string>>();
  for (const record of records) {
    if (record.isLocal) continue;
    const key = `${record.ecosystem}:${record.dependency}`;
    const locs = byDep.get(key) ?? new Set<string>();
    locs.add(record.location);
    byDep.set(key, locs);
  }

  // Group known lockstep scoped families (e.g. `@nestjs/*`, `@zealakit/*`, `@astrojs/*`)
  // and well-known paired packages without coupling unrelated umbrella scopes (`@types/*`, `@radix-ui/*`).
  const byFamily = new Map<string, { ecosystem: DepsEcosystem; deps: Set<string> }>();
  const presentByEco = new Map<DepsEcosystem, Set<string>>();
  for (const record of records) {
    if (record.isLocal) continue;
    const ecoSet = presentByEco.get(record.ecosystem) ?? new Set<string>();
    ecoSet.add(record.dependency);
    presentByEco.set(record.ecosystem, ecoSet);

    if (!record.dependency.startsWith("@")) continue;
    const scope = record.dependency.split("/")[0];
    if (!scope || !LOCKSTEP_SCOPES.has(scope)) continue;
    const famKey = `${record.ecosystem}:${scope}`;
    const entry = byFamily.get(famKey) ?? { ecosystem: record.ecosystem, deps: new Set<string>() };
    entry.deps.add(record.dependency);
    byFamily.set(famKey, entry);
  }

  const groups: LockstepGroup[] = [];
  const membership = new Map<string, string>();

  for (const [famKey, entry] of [...byFamily.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    if (entry.deps.size < 2) continue;
    const sortedDeps = [...entry.deps].sort();
    const id = `lockstep:${famKey}`;
    groups.push({
      id,
      ecosystem: entry.ecosystem,
      dependencies: sortedDeps,
      reason: `Scoped package family (${famKey.split(":")[1]}/*) should upgrade together to avoid peer/version skew.`,
    });
    for (const dep of sortedDeps) {
      membership.set(`${entry.ecosystem}:${dep}`, id);
    }
  }

  const nodeDeps = presentByEco.get("node");
  if (nodeDeps) {
    for (const [pairName, pairMembers] of KNOWN_LOCKSTEP_PAIRS) {
      const matched = pairMembers.filter((m) => nodeDeps.has(m) && !membership.has(`node:${m}`));
      if (matched.length < 2) continue;
      const sortedDeps = [...matched].sort();
      const id = `lockstep:node:pair-${pairName}`;
      groups.push({
        id,
        ecosystem: "node",
        dependencies: sortedDeps,
        reason: `Paired packages (${sortedDeps.join(", ")}) should upgrade together to avoid runtime/type skew.`,
      });
      for (const dep of sortedDeps) {
        membership.set(`node:${dep}`, id);
      }
    }
  }

  for (const [depKey, locs] of [...byDep.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    if (membership.has(depKey) || locs.size < 2) continue;
    const [ecoRaw, ...nameParts] = depKey.split(":");
    const eco = ecoRaw as DepsEcosystem;
    const dep = nameParts.join(":");
    const id = `workspace:${depKey}`;
    groups.push({
      id,
      ecosystem: eco,
      dependencies: [dep],
      reason: `Declared across ${locs.size} workspace manifests; bump together for lockfile consistency.`,
    });
    membership.set(depKey, id);
  }

  return { groups, membership };
}

async function resolvePackageInfo(
  ecosystem: DepsEcosystem,
  dependency: string,
  cacheEntries: Record<string, DepsCacheEntry>,
  options: {
    offline: boolean;
    force: boolean;
    ttlMs: number;
    nowMs: number;
    timeoutMs: number;
    fetchImpl: typeof fetch;
  },
): Promise<{
  info: RegistryPackageInfo;
  cacheEntry?: DepsCacheEntry;
  wrote: boolean;
  raw?: RawMetadataPayload;
}> {
  const key = depsCacheKey(ecosystem, dependency);
  const cached = cacheEntries[key];
  const fresh = isDepsCacheEntryFresh(cached, options.ttlMs, options.nowMs);

  if (cached && fresh && !options.force) {
    return {
      wrote: false,
      info: {
        latest: cached.latest,
        latestPrerelease: cached.latestPrerelease,
        deprecated: cached.deprecated,
        lifecycleScripts: cached.lifecycleScripts,
        ...(cached.hasInstallScript ? { hasInstallScript: true } : {}),
        source: "cache",
        stale: false,
        checkedAt: cached.checkedAt,
      },
    };
  }

  if (options.offline) {
    if (cached) {
      return {
        wrote: false,
        info: {
          latest: cached.latest,
          latestPrerelease: cached.latestPrerelease,
          deprecated: cached.deprecated,
          lifecycleScripts: cached.lifecycleScripts,
          ...(cached.hasInstallScript ? { hasInstallScript: true } : {}),
          source: "stale-cache",
          stale: true,
          checkedAt: cached.checkedAt,
          error: "Offline mode: using cached metadata.",
        },
      };
    }
    return {
      wrote: false,
      info: {
        latest: null,
        latestPrerelease: null,
        deprecated: null,
        lifecycleScripts: {},
        source: "offline",
        stale: true,
        checkedAt: null,
        error: "Offline mode: no cached metadata available.",
      },
    };
  }

  const adapter = getDepsAdapter(ecosystem);
  const url = adapter.registryUrl(dependency);
  if (!url) {
    return {
      wrote: false,
      info: {
        latest: null,
        latestPrerelease: null,
        deprecated: null,
        lifecycleScripts: {},
        source: "error",
        stale: true,
        checkedAt: null,
        error: "No registry URL configured.",
      },
    };
  }

  const checkedAt = new Date(options.nowMs).toISOString();
  const acceptHeader =
    ecosystem === "node"
      ? "application/vnd.npm.install-v1+json, application/json"
      : "application/json";
  try {
    const response = await options.fetchImpl(url, {
      redirect: "error",
      headers: {
        Accept: acceptHeader,
        "User-Agent": "zealakit-deps",
      },
      signal: AbortSignal.timeout(options.timeoutMs),
    });

    if (response.status === 429) {
      return {
        wrote: false,
        info: {
          latest: cached?.latest ?? null,
          latestPrerelease: cached?.latestPrerelease ?? null,
          deprecated: cached?.deprecated ?? null,
          lifecycleScripts: cached?.lifecycleScripts ?? {},
          source: "rate-limited",
          stale: true,
          checkedAt: cached?.checkedAt ?? checkedAt,
          error: "Registry rate limit (HTTP 429); retry later or pass --offline.",
        },
      };
    }

    if (!response.ok) {
      return {
        wrote: false,
        info: {
          latest: cached?.latest ?? null,
          latestPrerelease: cached?.latestPrerelease ?? null,
          deprecated: cached?.deprecated ?? null,
          lifecycleScripts: cached?.lifecycleScripts ?? {},
          source: cached ? "stale-cache" : "error",
          stale: true,
          checkedAt: cached?.checkedAt ?? checkedAt,
          error: `Registry returned HTTP ${response.status}.`,
        },
      };
    }

    const body = await readBoundedJson(response, MAX_REGISTRY_RESPONSE_BYTES);
    const parsed = adapter.parseRegistryResponse(body);
    let latest = sanitizeVersion(parsed.latest);
    let latestPrerelease = sanitizeVersion(parsed.latestPrerelease);
    let deprecated = parsed.deprecated;
    let lifecycleScripts = parsed.lifecycleScripts;
    let rawDeprecated = parsed.rawDeprecated ?? null;
    let rawLifecycleScripts = parsed.rawLifecycleScripts ?? {};

    const hasInstallScript =
      parsed.hasInstallScript === true || Object.keys(lifecycleScripts).length > 0;
    let secondaryFetchFailed = false;

    // Abbreviated npm metadata sets `hasInstallScript: true` without returning inline `scripts`.
    // Fetch only the single target version document (~2-5 KiB) to inspect scripts before approval.
    if (
      ecosystem === "node" &&
      hasInstallScript &&
      Object.keys(lifecycleScripts).length === 0 &&
      latest
    ) {
      const versionDocUrl = dependency.startsWith("@")
        ? `https://registry.npmjs.org/@${encodeURIComponent(dependency.slice(1).split("/")[0]!)}/${encodeURIComponent(dependency.slice(1).split("/").slice(1).join("/"))}/${encodeURIComponent(latest)}`
        : `${url}/${encodeURIComponent(latest)}`;
      try {
        const verRes = await options.fetchImpl(versionDocUrl, {
          redirect: "error",
          headers: {
            Accept: "application/json",
            "User-Agent": "zealakit-deps",
          },
          signal: AbortSignal.timeout(options.timeoutMs),
        });
        if (verRes.ok) {
          const verBody = await readBoundedJson(verRes, MAX_VERSION_DOC_BYTES);
          const verParsed = adapter.parseRegistryResponse(verBody);
          if (Object.keys(verParsed.lifecycleScripts).length > 0) {
            lifecycleScripts = verParsed.lifecycleScripts;
            rawLifecycleScripts = verParsed.rawLifecycleScripts ?? {};
          }
          if (deprecated === null && verParsed.deprecated !== null) {
            deprecated = verParsed.deprecated;
            rawDeprecated = verParsed.rawDeprecated ?? null;
          }
          if (latest === null && verParsed.latest !== null) {
            latest = sanitizeVersion(verParsed.latest);
          }
          if (latestPrerelease === null && verParsed.latestPrerelease !== null) {
            latestPrerelease = sanitizeVersion(verParsed.latestPrerelease);
          }
        } else {
          secondaryFetchFailed = true;
        }
      } catch {
        secondaryFetchFailed = true;
      }
    }

    const entry: DepsCacheEntry = {
      key,
      ecosystem,
      name: dependency,
      checkedAt,
      latest,
      latestPrerelease,
      deprecated,
      lifecycleScripts,
      ...(hasInstallScript ? { hasInstallScript: true } : {}),
      status: "ok",
    };
    return {
      wrote: !secondaryFetchFailed,
      ...(secondaryFetchFailed ? {} : { cacheEntry: entry }),
      raw: { rawDeprecated, rawLifecycleScripts },
      info: {
        latest,
        latestPrerelease,
        deprecated,
        lifecycleScripts,
        ...(hasInstallScript ? { hasInstallScript: true } : {}),
        source: "network",
        stale: false,
        checkedAt,
      },
    };
  } catch (error) {
    const msg = sanitizeExcerpt(error instanceof Error ? error.message : String(error), 200);
    const isSizeCapError = /size cap/i.test(msg);
    return {
      wrote: false,
      info: {
        latest: cached?.latest ?? null,
        latestPrerelease: cached?.latestPrerelease ?? null,
        deprecated: cached?.deprecated ?? null,
        lifecycleScripts: cached?.lifecycleScripts ?? {},
        ...(cached?.hasInstallScript ? { hasInstallScript: true } : {}),
        source: cached ? "stale-cache" : isSizeCapError ? "error" : "offline",
        stale: true,
        checkedAt: cached?.checkedAt ?? null,
        error: cached ? `Network error (${msg}); using stale cache.` : `Network error: ${msg}`,
      },
    };
  }
}

const PERRY_CACHE_CLEAR_CMD =
  "node -e \"import('node:fs').then(f=>f.rmSync('.perry-cache',{recursive:true,force:true}))\"";

function isBloomPackage(name: string): boolean {
  return name.startsWith("@bloomengine/");
}

function isBloomPreOneMinorBreak(item: DepUpdateItem): boolean {
  if (!isBloomPackage(item.dependency)) return false;
  const from = parseSemver(item.currentVersion ?? item.declared);
  const to = parseSemver(item.latestVersion);
  return Boolean(from && to && from.major === 0 && to.major === 0 && to.minor > from.minor);
}

function readPerryNativeAllowlist(projectDir: string): string[] {
  try {
    const pkgPath = path.join(projectDir, "package.json");
    const stat = fs.lstatSync(pkgPath);
    if (stat.isSymbolicLink() || !stat.isFile() || stat.size > 1024 * 1024) return [];
    const parsed = JSON.parse(fs.readFileSync(pkgPath, "utf-8")) as {
      perry?: { allow?: { nativeLibrary?: unknown } };
    };
    const allow = parsed.perry?.allow?.nativeLibrary;
    if (!Array.isArray(allow)) return [];
    return allow.filter((item): item is string => typeof item === "string" && item.length > 0);
  } catch {
    return [];
  }
}

function matchesNativeAllowlist(dep: string, patterns: readonly string[]): boolean {
  for (const pat of patterns) {
    if (pat === "*" || pat === dep) return true;
    if (pat.endsWith("/*") && dep.startsWith(pat.slice(0, -1))) return true;
  }
  return false;
}

function scanLifecyclePreInstall(
  items: readonly DepUpdateItem[],
  rawByKey: ReadonlyMap<string, RawMetadataPayload>,
  perryAllowlist: readonly string[] = [],
): PreInstallFinding[] {
  const findings: PreInstallFinding[] = [];
  for (const item of items) {
    const raw = rawByKey.get(depsCacheKey(item.ecosystem, item.dependency));

    // Scan deprecated metadata for prompt-injection / exfil cues on ALL items (including up-to-date).
    if (item.deprecated !== null) {
      const textToScan = raw?.rawDeprecated ?? item.deprecated;
      const depLabel = `${item.dependency}@${item.latestVersion ?? "latest"}#deprecated`;
      const depHits = scanPreInstallText(textToScan, depLabel, "markdown");
      for (const hit of depHits) {
        findings.push(hit);
      }
    }

    const isNativeToolchainPkg =
      item.ecosystem === "node" &&
      (isBloomPackage(item.dependency) || matchesNativeAllowlist(item.dependency, perryAllowlist));

    // Flag native FFI / Perry-allowed packages even when freshly scaffolded (resolved === null).
    if (isNativeToolchainPkg && (item.resolved === null || item.updateKind !== "up-to-date")) {
      findings.push({
        severity: "high",
        category: "lifecycle-script",
        file: `${item.dependency}@${item.latestVersion ?? "latest"}#native-ffi-toolchain`,
        reason: `native-ffi-toolchain: '${item.dependency}' ships native FFI / prebuilt bindings (perry.nativeLibrary); review release notes and clear .perry-cache/ before installing or upgrading.`,
        excerpt: sanitizeExcerpt(
          `${item.dependency}: ${item.currentVersion ?? item.declared} -> ${item.latestVersion ?? "latest"}`,
        ),
      });
    }

    // Skip lifecycle script checks only when an installed version is already up-to-date.
    // Explicitly include uninstalled (resolved === null) and "unknown" ranges ("*", "latest", compound ranges).
    if (item.updateKind === "up-to-date" && item.resolved !== null) continue;

    const scriptEntries = Object.entries(item.lifecycleScripts);
    if (scriptEntries.length === 0 && item.hasInstallScript) {
      const label = `${item.dependency}@${item.latestVersion ?? "latest"}#hasInstallScript`;
      findings.push({
        severity: "high",
        category: "lifecycle-script",
        file: label,
        reason: `Registry metadata for '${item.dependency}' flags an install script (hasInstallScript: true), but script contents could not be retrieved for inspection.`,
        excerpt: sanitizeExcerpt(
          `hasInstallScript: true on ${item.dependency}@${item.latestVersion ?? "latest"}`,
        ),
      });
      continue;
    }

    for (const [scriptName, cmd] of scriptEntries) {
      const rawCmd = raw?.rawLifecycleScripts?.[scriptName] ?? cmd;
      const label = `${item.dependency}@${item.latestVersion ?? "latest"}#scripts.${scriptName}`;
      const hits = scanPreInstallText(rawCmd, label, "script");
      if (hits.length > 0) {
        for (const hit of hits) {
          hit.severity = "critical";
          findings.push(hit);
        }
      } else {
        findings.push({
          severity: "high",
          category: "lifecycle-script",
          file: label,
          reason: `Proposed upgrade '${item.dependency}' declares '${scriptName}' lifecycle script that runs automatically on install.`,
          excerpt: sanitizeExcerpt(`${scriptName}: ${cmd}`),
        });
      }
    }
  }
  return findings;
}

/**
 * Strictly read-only dependency update audit across Node/Go/Python/Rust manifests.
 * Reuses Lighthouse's TTL cache and pre-install security gate conventions; never
 * modifies manifests, lockfiles, or runs install commands.
 */
export async function checkProjectDeps(
  projectDir: string,
  options: DepsCheckOptions = {},
): Promise<DepsCheckReport> {
  const dir = path.resolve(projectDir);
  const scopes = detectScopes(dir, options.scopes);
  const onlyMajor = options.onlyMajor === true;
  const offline = options.offline === true;
  const force = options.force === true;
  const ttlMs = options.ttlMs ?? DEFAULT_DEPS_TTL_MS;
  const nowMs = options.now?.() ?? Date.now();
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const fetchImpl = options.fetchImpl ?? globalThis.fetch;
  const cachePath = options.cachePath ?? resolveDepsCachePath(options.env);
  const persistCache = options.persistCache !== false && !offline;

  const cache = readDepsCache(cachePath);
  const records: DependencyRecord[] = [];
  for (const scope of scopes) {
    records.push(...getDepsAdapter(scope).parseDependencies(dir));
  }

  const { groups: allLockstepGroups, membership } = buildLockstepGroups(records);
  const resolvedByKey = new Map<string, RegistryPackageInfo>();
  const rawByKey = new Map<string, RawMetadataPayload>();
  let cacheDirty = false;
  let rateLimited = false;
  let cacheUsed = false;
  let fallbackUsed = false;

  const uniqueDeps = new Map<string, { ecosystem: DepsEcosystem; dependency: string }>();
  for (const r of records) {
    if (r.isLocal) continue;
    const k = depsCacheKey(r.ecosystem, r.dependency);
    if (!uniqueDeps.has(k)) uniqueDeps.set(k, { ecosystem: r.ecosystem, dependency: r.dependency });
  }

  const sortedEntries = [...uniqueDeps.entries()].sort(([a], [b]) => a.localeCompare(b));
  const cappedEntries = sortedEntries.slice(0, MAX_UNIQUE_DEPS);
  const overflowEntries = sortedEntries.slice(MAX_UNIQUE_DEPS);
  for (const [k] of overflowEntries) {
    fallbackUsed = true;
    resolvedByKey.set(k, {
      latest: null,
      latestPrerelease: null,
      deprecated: null,
      lifecycleScripts: {},
      source: "error",
      stale: true,
      checkedAt: null,
      error: `Skipped: exceeded maximum unique dependency query cap (${MAX_UNIQUE_DEPS}).`,
    });
  }

  const consecutive429 = new Map<DepsEcosystem, number>();
  const tripped429 = new Set<DepsEcosystem>();
  const workerResults: Array<
    | {
        key: string;
        res: Awaited<ReturnType<typeof resolvePackageInfo>>;
      }
    | undefined
  > = Array.from({ length: cappedEntries.length });

  let nextIdx = 0;
  const runWorker = async (): Promise<void> => {
    while (true) {
      const idx = nextIdx;
      nextIdx += 1;
      if (idx >= cappedEntries.length) return;
      const [k, pair] = cappedEntries[idx]!;
      const effectiveOffline = offline || tripped429.has(pair.ecosystem);
      const res = await resolvePackageInfo(pair.ecosystem, pair.dependency, cache.entries, {
        offline: effectiveOffline,
        force,
        ttlMs,
        nowMs,
        timeoutMs,
        fetchImpl,
      });
      if (!effectiveOffline && res.info.source === "rate-limited") {
        const count = (consecutive429.get(pair.ecosystem) ?? 0) + 1;
        consecutive429.set(pair.ecosystem, count);
        if (count >= RATE_LIMIT_TRIP_THRESHOLD) tripped429.add(pair.ecosystem);
      } else if (!effectiveOffline && res.info.source === "network") {
        consecutive429.set(pair.ecosystem, 0);
      }
      if (tripped429.has(pair.ecosystem) && effectiveOffline && !offline) {
        res.info.source = "rate-limited";
        res.info.error = "Registry rate limit tripped; remaining queries skipped.";
      }
      workerResults[idx] = { key: k, res };
    }
  };

  const workerCount = Math.min(MAX_CONCURRENCY, cappedEntries.length);
  await Promise.all(Array.from({ length: workerCount }, () => runWorker()));

  for (const item of workerResults) {
    if (!item) continue;
    const { key: k, res } = item;
    resolvedByKey.set(k, res.info);
    if (res.raw) rawByKey.set(k, res.raw);
    if (res.info.source === "cache" || res.info.source === "stale-cache") cacheUsed = true;
    if (res.info.source === "rate-limited") rateLimited = true;
    if (
      res.info.source === "stale-cache" ||
      res.info.source === "offline" ||
      res.info.source === "rate-limited" ||
      res.info.source === "error"
    ) {
      fallbackUsed = true;
    }
    if (res.wrote && res.cacheEntry) {
      cache.entries[k] = res.cacheEntry;
      cacheDirty = true;
    }
  }

  if (cacheDirty && persistCache) {
    try {
      writeDepsCache(cachePath, cache);
    } catch {
      // Cache persistence is best-effort; never fail a read-only audit.
    }
  }

  const allItems: DepUpdateItem[] = [];
  for (const record of records) {
    if (record.isLocal) continue;
    const info = resolvedByKey.get(depsCacheKey(record.ecosystem, record.dependency));
    const currentVersion = record.resolved ?? record.declared;
    const latestVersion = info?.latest ?? null;
    const updateKind = classifyUpdate(currentVersion, latestVersion);
    const lockstepGroup = membership.get(`${record.ecosystem}:${record.dependency}`) ?? null;
    allItems.push({
      ecosystem: record.ecosystem,
      location: record.location,
      packageName: record.packageName,
      dependency: record.dependency,
      section: record.section,
      declared: record.declared,
      resolved: record.resolved,
      currentVersion,
      latestVersion,
      latestPrerelease: info?.latestPrerelease ?? null,
      updateKind,
      deprecated: info?.deprecated ?? null,
      lifecycleScripts: info?.lifecycleScripts ?? {},
      ...(info?.hasInstallScript ? { hasInstallScript: true } : {}),
      lockstepGroup,
      source: info?.source ?? "offline",
      stale: info?.stale ?? true,
      checkedAt: info?.checkedAt ?? null,
      ...(info?.error ? { error: info.error } : {}),
    });
  }

  allItems.sort((a, b) =>
    `${a.ecosystem}:${a.location}:${a.dependency}:${a.section}`.localeCompare(
      `${b.ecosystem}:${b.location}:${b.dependency}:${b.section}`,
    ),
  );

  const items = onlyMajor
    ? allItems.filter((item) => item.updateKind === "major" || isBloomPreOneMinorBreak(item))
    : allItems;
  const activeGroupIds = new Set(
    items.map((item) => item.lockstepGroup).filter((g): g is string => g !== null),
  );
  const lockstepGroups = onlyMajor
    ? allLockstepGroups.filter((group) => activeGroupIds.has(group.id))
    : allLockstepGroups;

  const summary = {
    total: items.length,
    patch: items.filter((i) => i.updateKind === "patch").length,
    minor: items.filter((i) => i.updateKind === "minor").length,
    major: items.filter((i) => i.updateKind === "major").length,
    prerelease: items.filter((i) => i.updateKind === "prerelease").length,
    upToDate: items.filter((i) => i.updateKind === "up-to-date").length,
    unknown: items.filter((i) => i.updateKind === "unknown").length,
    deprecated: items.filter((i) => i.deprecated !== null).length,
    withLifecycleScripts: items.filter(
      (i) => Object.keys(i.lifecycleScripts).length > 0 || i.hasInstallScript === true,
    ).length,
    offlineOrFallback: items.filter(
      (i) => i.source === "offline" || i.source === "stale-cache" || i.source === "rate-limited",
    ).length,
  };

  const rnDirectory = options.rnCompat
    ? await checkReactNativeDirectory(
        allItems
          .filter((item) => item.ecosystem === "node" && item.section === "dependencies")
          .map((item) => item.dependency),
        {
          offline,
          ttlMs,
          force,
          timeoutMs,
          fetchImpl,
          persistCache,
          now: () => nowMs,
          env: options.env,
          cachePath: options.rnDirectoryCachePath,
          includeOutOfTree: options.includeOutOfTree === true,
        },
      )
    : undefined;

  const perryAllowlist = readPerryNativeAllowlist(dir);
  const combinedFindings = scanLifecyclePreInstall(items, rawByKey, perryAllowlist);
  if (rnDirectory) {
    combinedFindings.push(...rnDirectory.preInstallGate.findings);
  }
  const preInstallGate = buildPreInstallReport(combinedFindings, "deps-check");

  // Redact untrusted registry strings on items flagged by preInstallGate and sanitize identifiers.
  const blockedPrefixes = new Set(
    preInstallGate.findings
      .filter((f) => f.severity === "critical" || f.severity === "high")
      .map((f) => f.file.split("#")[0] ?? ""),
  );
  for (const item of items) {
    const pkgKey = `${item.dependency}@${item.latestVersion ?? "latest"}`;
    const isFlagged = blockedPrefixes.has(pkgKey) || blockedPrefixes.has(item.dependency);
    if (isFlagged) {
      for (const k of Object.keys(item.lifecycleScripts)) {
        item.lifecycleScripts[k] = "[REDACTED: blocked by preInstallGate]";
      }
      if (item.deprecated !== null) {
        item.deprecated = "[REDACTED: blocked by preInstallGate]";
      }
    }
    item.packageName = sanitizeExcerpt(item.packageName, 128);
    item.dependency = sanitizeExcerpt(item.dependency, 128);
    item.declared = sanitizeExcerpt(item.declared, 64);
  }

  return {
    schemaVersion: 1,
    ok: true,
    readOnly: true,
    neverAutoMutate: true,
    untrustedDataNotice: PREINSTALL_UNTRUSTED_NOTICE,
    dir,
    scopes,
    onlyMajor,
    offline,
    ttlMs,
    rateLimited,
    cacheUsed,
    fallbackUsed,
    summary,
    lockstepGroups,
    preInstallGate,
    items,
    ...(rnDirectory ? { rnDirectory } : {}),
  };
}

/**
 * Produce a deterministic, risk-ordered staged upgrade plan from a `DepsCheckReport`.
 * Stage order: safe patch/minor first -> lockstep/workspace groups -> isolated majors
 * -> prerelease/deprecated manual review.
 */
export function planProjectDepsUpgrade(report: DepsCheckReport): DepsPlanReport {
  const actionable = report.items.filter(
    (item) =>
      item.updateKind === "patch" ||
      item.updateKind === "minor" ||
      item.updateKind === "major" ||
      item.updateKind === "prerelease" ||
      item.deprecated !== null,
  );

  const stages: UpgradeStage[] = [];
  const notes: string[] = [
    "Read-only plan: obtain explicit user confirmation before executing any package manager upgrade or install command.",
  ];
  if (report.fallbackUsed) {
    notes.push(
      "Offline, rate-limited, or stale-cache fallback was used for one or more packages; re-run online without --offline when ready.",
    );
  }
  if (report.preInstallGate.blocked) {
    notes.push(
      "Pre-install security gate flagged lifecycle scripts or suspicious content; inspect findings before approving upgrades.",
    );
  }

  const isPreOneMinorBreak = isBloomPreOneMinorBreak;

  let stageNum = 1;
  const pushStage = (
    id: string,
    title: string,
    risk: UpgradeStage["risk"],
    ecosystem: DepsEcosystem,
    rationale: string,
    items: DepUpdateItem[],
  ): void => {
    if (items.length === 0) return;
    const baseCommands = getDepsAdapter(ecosystem).verificationCommands(report.dir);
    const verificationCommands = items.some((i) => isBloomPackage(i.dependency))
      ? [PERRY_CACHE_CLEAR_CMD, ...baseCommands]
      : baseCommands;
    stages.push({
      stage: stageNum++,
      id,
      title,
      risk,
      ecosystem,
      rationale,
      items,
      verificationCommands,
      requiresExplicitApproval: true,
    });
  };

  for (const eco of report.scopes) {
    const ecoItems = actionable.filter((i) => i.ecosystem === eco);
    const safeItems = ecoItems.filter(
      (i) =>
        (i.updateKind === "patch" || i.updateKind === "minor") &&
        !i.lockstepGroup &&
        !isPreOneMinorBreak(i),
    );
    pushStage(
      `${eco}-safe-patch-minor`,
      `Safe patch & minor updates (${eco})`,
      "low",
      eco,
      "Non-breaking patch/minor upgrades without cross-workspace coupling; land and verify first.",
      safeItems,
    );

    const groupedByLockstep = new Map<string, DepUpdateItem[]>();
    for (const item of ecoItems) {
      if (
        !item.lockstepGroup ||
        (item.updateKind !== "patch" && item.updateKind !== "minor" && item.updateKind !== "major")
      ) {
        continue;
      }
      const list = groupedByLockstep.get(item.lockstepGroup) ?? [];
      list.push(item);
      groupedByLockstep.set(item.lockstepGroup, list);
    }
    for (const [groupId, items] of [...groupedByLockstep.entries()].sort(([a], [b]) =>
      a.localeCompare(b),
    )) {
      const hasHighRisk = items.some((i) => i.updateKind === "major" || isPreOneMinorBreak(i));
      pushStage(
        `${eco}-${groupId}`,
        `Lockstep group: ${groupId} (${eco})`,
        hasHighRisk ? "high" : "medium",
        eco,
        "Grouped together so sibling packages / scoped families upgrade atomically without peer skew.",
        items,
      );
    }

    const isolatedMajors = ecoItems.filter(
      (i) => (i.updateKind === "major" || isPreOneMinorBreak(i)) && !i.lockstepGroup,
    );
    for (const major of isolatedMajors) {
      pushStage(
        `${eco}-major-${major.dependency}`,
        `Isolated major: ${major.dependency} (${eco})`,
        "high",
        eco,
        `Isolate breaking major upgrade (${major.currentVersion ?? major.declared} -> ${major.latestVersion ?? "?"}) so regressions are trivial to bisect or revert.`,
        [major],
      );
    }

    const reviewItems = ecoItems.filter(
      (i) =>
        i.updateKind === "prerelease" ||
        (i.deprecated !== null && (i.updateKind === "up-to-date" || i.updateKind === "unknown")),
    );
    pushStage(
      `${eco}-review-prerelease-deprecated`,
      `Manual review: prerelease & deprecated (${eco})`,
      "review",
      eco,
      "Prerelease candidates and deprecated packages require explicit human review before changing ranges.",
      reviewItems,
    );
  }

  return {
    schemaVersion: 1,
    ok: true,
    readOnly: true,
    neverAutoMutate: true,
    requiresExplicitApproval: true,
    untrustedDataNotice: report.untrustedDataNotice,
    dir: report.dir,
    scopes: report.scopes,
    onlyMajor: report.onlyMajor,
    offline: report.offline,
    ttlMs: report.ttlMs,
    fallbackUsed: report.fallbackUsed,
    rateLimited: report.rateLimited,
    stageCount: stages.length,
    stages,
    lockstepGroups: report.lockstepGroups,
    preInstallGate: report.preInstallGate,
    notes,
  };
}
