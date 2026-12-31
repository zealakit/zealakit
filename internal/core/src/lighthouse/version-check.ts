import { sanitizeExcerpt } from "../security/excerpt.js";
import {
  DEFAULT_LIGHTHOUSE_POLICY,
  isCacheEntryFresh,
  readToolCache,
  resolveToolCachePath,
  writeToolCache,
} from "./cache.js";
import { listExternalTools } from "./tools-catalog.js";
import type {
  ExternalToolEntry,
  LighthouseDoctorSummary,
  LighthousePolicy,
  ReleaseSource,
  ToolCacheEntry,
  ToolCacheFile,
  ToolUpgradeReport,
  ToolVersionCheckResult,
} from "./types.js";

export type VersionCheckOptions = {
  policy?: Partial<LighthousePolicy>;
  cachePath?: string;
  env?: NodeJS.ProcessEnv;
  fetchImpl?: typeof fetch;
  force?: boolean;
  offline?: boolean;
  persistCache?: boolean;
  timeoutMs?: number;
  now?: () => number;
};

const SAFE_VERSION_RE = /^[A-Za-z0-9._+-]{1,64}$/;
const SAFE_GH_SEGMENT_RE = /^[A-Za-z0-9_.-]+$/;
const SAFE_NPM_PACKAGE_RE = /^(?:@[a-z0-9-~][a-z0-9-._~]*\/)?[a-z0-9-~][a-z0-9-._~]*$/i;
const MAX_TOOL_CHECK_CONCURRENCY = 4;

function isSafeGhSegment(segment: string): boolean {
  return (
    SAFE_GH_SEGMENT_RE.test(segment) && segment !== "." && segment !== ".." && segment.length <= 100
  );
}

function sanitizeVersionTag(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return SAFE_VERSION_RE.test(trimmed) ? trimmed : null;
}

function sanitizeReleaseUrl(value: unknown, source: ReleaseSource): string | null {
  if (typeof value !== "string") return null;
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== "https:" || parsed.username || parsed.password || parsed.port) {
      return null;
    }
    if (source.kind === "npm") {
      return parsed.hostname === "www.npmjs.com" ? parsed.toString() : null;
    }
    if (parsed.hostname !== "github.com") return null;
    const prefix = `/${source.owner}/${source.repo}`.toLowerCase();
    const lowerPath = parsed.pathname.toLowerCase();
    return lowerPath === prefix || lowerPath.startsWith(`${prefix}/`) ? parsed.toString() : null;
  } catch {
    return null;
  }
}

const DEFAULT_TIMEOUT_MS = 3000;

function mergePolicy(partial?: Partial<LighthousePolicy>): LighthousePolicy {
  return {
    ttlDays: partial?.ttlDays ?? DEFAULT_LIGHTHOUSE_POLICY.ttlDays,
    mode: partial?.mode ?? DEFAULT_LIGHTHOUSE_POLICY.mode,
    checkInDoctor: partial?.checkInDoctor ?? DEFAULT_LIGHTHOUSE_POLICY.checkInDoctor,
  };
}

function buildResultFromCache(
  tool: ExternalToolEntry,
  cached: ToolCacheEntry | undefined,
  ttlDays: number,
  nowMs: number,
  source: ToolVersionCheckResult["source"],
  overrideStatus?: ToolVersionCheckResult["status"],
  overrideError?: string,
): ToolVersionCheckResult {
  const fresh = isCacheEntryFresh(cached, ttlDays, nowMs);
  return {
    id: tool.id,
    name: tool.name,
    category: tool.category,
    repoUrl: tool.repoUrl,
    latestVersion: cached?.latestVersion ?? null,
    releaseUrl: cached?.releaseUrl ?? null,
    checkedAt: cached?.checkedAt ?? null,
    source,
    stale: !fresh,
    status: overrideStatus ?? cached?.status ?? "offline",
    upgradeHint: tool.upgradeHint,
    ...((overrideError ?? cached?.error) ? { error: overrideError ?? cached?.error } : {}),
  };
}

async function fetchJsonWithTimeout(
  url: string,
  fetchImpl: typeof fetch,
  timeoutMs: number,
  acceptHeader: string,
  etag?: string,
): Promise<{ status: number; etag?: string; body: unknown }> {
  const headers: Record<string, string> = {
    Accept: acceptHeader,
    "User-Agent": "zealakit-lighthouse",
  };
  if (etag) headers["If-None-Match"] = etag;
  const response = await fetchImpl(url, {
    redirect: "error",
    headers,
    signal: AbortSignal.timeout(timeoutMs),
  });
  const nextEtag = response.headers.get("etag") ?? undefined;
  if (response.status === 304) {
    return { status: 304, etag: nextEtag ?? etag, body: null };
  }
  if (!response.ok) {
    return { status: response.status, etag: nextEtag, body: null };
  }
  const maxBytes = 512 * 1024;
  const contentLength = Number(response.headers.get("content-length") ?? "");
  if (Number.isFinite(contentLength) && contentLength > maxBytes) {
    throw new Error("Upstream version response exceeded size cap (512 KiB).");
  }
  let rawText: string;
  if (response.body && typeof response.body.getReader === "function") {
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    const chunks: string[] = [];
    let totalBytes = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        try {
          await reader.cancel();
        } catch {
          // Ignore stream cancel errors
        }
        throw new Error("Upstream version response exceeded size cap (512 KiB).");
      }
      chunks.push(decoder.decode(value, { stream: true }));
    }
    chunks.push(decoder.decode());
    rawText = chunks.join("");
  } else {
    rawText = await response.text();
    if (Buffer.byteLength(rawText, "utf8") > maxBytes) {
      throw new Error("Upstream version response exceeded size cap (512 KiB).");
    }
  }
  const body = JSON.parse(rawText) as unknown;
  return { status: response.status, etag: nextEtag, body };
}

async function queryReleaseSource(
  source: ReleaseSource,
  fetchImpl: typeof fetch,
  timeoutMs: number,
  etag?: string,
): Promise<
  | { kind: "not-modified"; etag?: string }
  | { kind: "ok"; version: string | null; releaseUrl: string | null; etag?: string }
  | { kind: "error"; status: "offline" | "error"; message: string }
> {
  if (source.kind === "npm") {
    if (!SAFE_NPM_PACKAGE_RE.test(source.packageName)) {
      return { kind: "error", status: "error", message: "Invalid npm package name." };
    }
    const encodedPkg = source.packageName.startsWith("@")
      ? `@${encodeURIComponent(source.packageName.slice(1))}`
      : encodeURIComponent(source.packageName);
    const url = `https://registry.npmjs.org/${encodedPkg}`;
    const res = await fetchJsonWithTimeout(url, fetchImpl, timeoutMs, "application/json", etag);
    if (res.status === 304) return { kind: "not-modified", etag: res.etag };
    if (res.status < 200 || res.status >= 300 || !res.body || typeof res.body !== "object") {
      return { kind: "error", status: "error", message: `HTTP ${res.status}` };
    }
    const distTags = (res.body as { "dist-tags"?: Record<string, string> })["dist-tags"];
    const tag = source.distTag ?? "latest";
    const version = sanitizeVersionTag(distTags?.[tag] ?? distTags?.latest ?? null);
    return {
      kind: "ok",
      version,
      releaseUrl: sanitizeReleaseUrl(`https://www.npmjs.com/package/${source.packageName}`, source),
      etag: res.etag,
    };
  }

  if (!isSafeGhSegment(source.owner) || !isSafeGhSegment(source.repo)) {
    return { kind: "error", status: "error", message: "Invalid GitHub owner/repo identifier." };
  }
  const encodedOwner = encodeURIComponent(source.owner);
  const encodedRepo = encodeURIComponent(source.repo);
  let fellBackFromReleases = false;

  if (source.kind === "github-release") {
    const latestUrl = `https://api.github.com/repos/${encodedOwner}/${encodedRepo}/releases/latest`;
    const res = await fetchJsonWithTimeout(
      latestUrl,
      fetchImpl,
      timeoutMs,
      "application/vnd.github+json",
      etag,
    );
    if (res.status === 304) return { kind: "not-modified", etag: res.etag };
    if (res.status >= 200 && res.status < 300 && res.body && typeof res.body === "object") {
      const data = res.body as { tag_name?: unknown; name?: unknown; html_url?: unknown };
      const version = sanitizeVersionTag(
        typeof data.tag_name === "string"
          ? data.tag_name
          : typeof data.name === "string"
            ? data.name
            : null,
      );
      const releaseUrl = sanitizeReleaseUrl(data.html_url, source);
      return { kind: "ok", version, releaseUrl, etag: res.etag };
    }
    if (res.status !== 404) {
      return { kind: "error", status: "error", message: `GitHub API HTTP ${res.status}` };
    }
    fellBackFromReleases = true;
  }

  // Fallback to tags when no GitHub Release exists (or source.kind === "github-tag").
  // Never reuse or persist a `/tags` ETag for `/releases/latest` to avoid cross-endpoint mismatch.
  const tagsUrl = `https://api.github.com/repos/${encodedOwner}/${encodedRepo}/tags?per_page=1`;
  const tagsRes = await fetchJsonWithTimeout(
    tagsUrl,
    fetchImpl,
    timeoutMs,
    "application/vnd.github+json",
    fellBackFromReleases ? undefined : etag,
  );
  if (tagsRes.status === 304) {
    return { kind: "not-modified", etag: fellBackFromReleases ? undefined : tagsRes.etag };
  }
  if (tagsRes.status >= 200 && tagsRes.status < 300 && Array.isArray(tagsRes.body)) {
    const first = tagsRes.body[0] as { name?: unknown } | undefined;
    const version = sanitizeVersionTag(first && typeof first.name === "string" ? first.name : null);
    return {
      kind: "ok",
      version,
      releaseUrl: sanitizeReleaseUrl(
        `https://github.com/${encodedOwner}/${encodedRepo}/tags`,
        source,
      ),
      etag: fellBackFromReleases ? undefined : tagsRes.etag,
    };
  }
  return { kind: "error", status: "error", message: `GitHub tags HTTP ${tagsRes.status}` };
}

export async function checkExternalToolVersion(
  tool: ExternalToolEntry,
  options: VersionCheckOptions & { cache?: ToolCacheFile } = {},
): Promise<{ result: ToolVersionCheckResult; entry: ToolCacheEntry | null }> {
  const policy = mergePolicy(options.policy);
  const nowMs = (options.now ?? Date.now)();
  const env = options.env ?? process.env;
  const cachePath = options.cachePath ?? resolveToolCachePath(env);
  const cache = options.cache ?? readToolCache(cachePath);
  const cached = cache.entries[tool.id];

  if (!options.force && isCacheEntryFresh(cached, policy.ttlDays, nowMs)) {
    return {
      result: buildResultFromCache(tool, cached, policy.ttlDays, nowMs, "cache"),
      entry: null,
    };
  }

  const offlineRequested = options.offline === true || env.ZEALAKIT_OFFLINE === "1";
  if (offlineRequested) {
    return {
      result: buildResultFromCache(
        tool,
        cached,
        policy.ttlDays,
        nowMs,
        "offline-fallback",
        "offline",
        "Offline mode enabled",
      ),
      entry: null,
    };
  }

  const fetchImpl = options.fetchImpl ?? globalThis.fetch;
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  try {
    const outcome = await queryReleaseSource(
      tool.releaseSource,
      fetchImpl,
      timeoutMs,
      options.force ? undefined : cached?.etag,
    );
    const checkedAt = new Date(nowMs).toISOString();
    if (outcome.kind === "not-modified") {
      const entry: ToolCacheEntry = {
        id: tool.id,
        kind: "tool",
        checkedAt,
        latestVersion: cached?.latestVersion ?? null,
        releaseUrl: cached?.releaseUrl ?? null,
        ...(outcome.etag ? { etag: outcome.etag } : {}),
        status: "ok",
      };
      return {
        result: buildResultFromCache(tool, entry, policy.ttlDays, nowMs, "network"),
        entry,
      };
    }
    if (outcome.kind === "ok") {
      const entry: ToolCacheEntry = {
        id: tool.id,
        kind: "tool",
        checkedAt,
        latestVersion: outcome.version,
        releaseUrl: outcome.releaseUrl,
        ...(outcome.etag ? { etag: outcome.etag } : {}),
        status: "ok",
      };
      return {
        result: buildResultFromCache(tool, entry, policy.ttlDays, nowMs, "network"),
        entry,
      };
    }
    return {
      result: buildResultFromCache(
        tool,
        cached,
        policy.ttlDays,
        nowMs,
        "offline-fallback",
        outcome.status,
        outcome.message,
      ),
      entry: null,
    };
  } catch (error) {
    const message = sanitizeExcerpt(error instanceof Error ? error.message : String(error), 200);
    return {
      result: buildResultFromCache(
        tool,
        cached,
        policy.ttlDays,
        nowMs,
        "offline-fallback",
        "offline",
        message,
      ),
      entry: null,
    };
  }
}

export async function checkExternalTools(
  tools: readonly ExternalToolEntry[] = listExternalTools(),
  options: VersionCheckOptions = {},
): Promise<ToolUpgradeReport> {
  const policy = mergePolicy(options.policy);
  const env = options.env ?? process.env;
  const cachePath = options.cachePath ?? resolveToolCachePath(env);
  const cache = readToolCache(cachePath);

  const outcomes: Array<
    { result: ToolVersionCheckResult; entry: ToolCacheEntry | null } | undefined
  > = Array.from({ length: tools.length });
  let nextIdx = 0;
  const runWorker = async (): Promise<void> => {
    while (true) {
      const idx = nextIdx;
      nextIdx += 1;
      if (idx >= tools.length) return;
      const tool = tools[idx]!;
      outcomes[idx] = await checkExternalToolVersion(tool, {
        ...options,
        policy,
        cachePath,
        cache,
      });
    }
  };
  await Promise.all(
    Array.from({ length: Math.min(MAX_TOOL_CHECK_CONCURRENCY, tools.length) }, () => runWorker()),
  );

  const results: ToolVersionCheckResult[] = [];
  let dirty = false;
  for (let i = 0; i < tools.length; i += 1) {
    const tool = tools[i]!;
    const { result, entry } = outcomes[i]!;
    results.push(result);
    if (entry) {
      cache.entries[tool.id] = entry;
      dirty = true;
    }
  }

  if (dirty && options.persistCache !== false) {
    try {
      writeToolCache(cachePath, cache);
    } catch {
      // Cache write failure must never fail offline/read-only commands.
    }
  }

  return {
    policy,
    cachePath,
    offlineFallback: results.some((item) => item.source === "offline-fallback"),
    tools: results,
  };
}

export function readDoctorLighthouseSummary(
  options: {
    policy?: Partial<LighthousePolicy>;
    cachePath?: string;
    env?: NodeJS.ProcessEnv;
    now?: () => number;
    tools?: readonly ExternalToolEntry[];
  } = {},
): LighthouseDoctorSummary {
  const policy = mergePolicy(options.policy);
  const env = options.env ?? process.env;
  const nowMs = (options.now ?? Date.now)();
  const cachePath = options.cachePath ?? resolveToolCachePath(env);
  const cache = readToolCache(cachePath);
  const tools = options.tools ?? listExternalTools();

  const summaries = tools.map((tool) => {
    const cached = cache.entries[tool.id];
    return buildResultFromCache(tool, cached, policy.ttlDays, nowMs, "cache");
  });

  return {
    cachePath,
    policy,
    cachedTools: summaries.filter((t) => t.checkedAt !== null).length,
    staleTools: summaries.filter((t) => t.stale).length,
    offlineEntries: summaries.filter((t) => t.status !== "ok" && t.checkedAt !== null).length,
    tools: summaries,
  };
}
