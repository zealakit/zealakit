import fs from "node:fs";
import path from "node:path";

import { runProcessSync } from "../process/run-process.js";
import {
  isExternalSourceAllowed,
  scanExternalRecipeDirectory,
  type SecurityPolicy,
} from "../security/index.js";
import type { RecipeConfig } from "../types.js";
import { loadRecipeDirectory, RECIPE_DATA_FILE } from "./data.js";

export type ExternalSource =
  | { kind: "path"; dir: string }
  | { kind: "github"; owner: string; repo: string; subPath: string; ref?: string };

const GITHUB_NAME = /^[A-Za-z0-9_.-]+$/;
const GITHUB_REF = /^[A-Za-z0-9._/-]+$/;
const SHA_RE = /^[0-9a-f]{40}$/;

function isValidGithubSegment(value: string | undefined): value is string {
  return Boolean(value && value !== "." && value !== ".." && GITHUB_NAME.test(value));
}

/** A `-w` entry is external when it names a path or a `github:` source (built-in ids never do). */
export function isExternalRecipeSpec(spec: string): boolean {
  return (
    spec.startsWith("github:") ||
    spec.startsWith(".") ||
    spec.startsWith("/") ||
    spec.includes("/") ||
    spec.includes("\\") ||
    /^[A-Za-z]:/.test(spec)
  );
}

export type ParsedSpec = { ok: true; source: ExternalSource } | { ok: false; error: string };

export function parseExternalSpec(spec: string, cwd: string): ParsedSpec {
  if (!spec.startsWith("github:")) {
    return { ok: true, source: { kind: "path", dir: path.resolve(cwd, spec) } };
  }
  const [location = "", ...refParts] = spec.slice("github:".length).split("#");
  if (location.includes("\\")) {
    return {
      ok: false,
      error: `'${spec}': backslashes are not allowed in github: source paths.`,
    };
  }
  const ref = refParts.join("#") || undefined;
  const [owner, repo, ...rest] = location.split("/");
  if (!isValidGithubSegment(owner) || !isValidGithubSegment(repo)) {
    return { ok: false, error: `'${spec}' is not a valid github:owner/repo[/path][#ref] source.` };
  }
  if (rest.some((part) => part === ".." || part === "." || part === "")) {
    return {
      ok: false,
      error: `'${spec}': the path inside the repository may not contain '..' or empty segments.`,
    };
  }
  if (ref !== undefined && (!GITHUB_REF.test(ref) || ref.includes(".."))) {
    return { ok: false, error: `'${spec}': invalid git ref.` };
  }
  return { ok: true, source: { kind: "github", owner, repo, subPath: rest.join("/"), ref } };
}

export type InspectedExternalSpec =
  | { kind: "path"; spec: string; dir: string; requiresNetwork: false }
  | {
      kind: "github";
      spec: string;
      owner: string;
      repo: string;
      ref: string;
      cached: boolean;
      cachePath?: string;
      requiresNetwork: boolean;
    }
  | { kind: "invalid"; spec: string; error: string; requiresNetwork: false };

/** Inspect a spec without performing any network request or tar extraction. */
export function inspectExternalSpec(
  spec: string,
  options: { cwd: string; cacheDir: string },
): InspectedExternalSpec {
  const parsed = parseExternalSpec(spec, options.cwd);
  if (!parsed.ok) {
    return { kind: "invalid", spec, error: parsed.error, requiresNetwork: false };
  }
  const { source } = parsed;
  if (source.kind === "path") {
    return { kind: "path", spec, dir: source.dir, requiresNetwork: false };
  }
  const ref = source.ref ?? "HEAD";
  const isPinnedSha = SHA_RE.test(ref);
  const cachePath = isPinnedSha
    ? path.join(options.cacheDir, "github", source.owner, source.repo, ref)
    : undefined;
  const cached = Boolean(cachePath && fs.existsSync(cachePath));
  return {
    kind: "github",
    spec,
    owner: source.owner,
    repo: source.repo,
    ref,
    cached,
    ...(cachePath ? { cachePath } : {}),
    requiresNetwork: !cached,
  };
}

export type FetchLike = (
  url: string,
  init?: {
    redirect?: "error" | "follow" | "manual";
    headers?: Record<string, string>;
    signal?: AbortSignal;
  },
) => Promise<{
  ok: boolean;
  status: number;
  headers?: { get(name: string): string | null };
  body?: ReadableStream<Uint8Array> | null;
  text(): Promise<string>;
  arrayBuffer(): Promise<ArrayBuffer>;
}>;

export type ResolveExternalOptions = {
  cwd: string;
  /** Allow unsafe external recipe entries/transforms/scripts (CLI `--allow-unsafe-recipe` only). */
  allowUnsafeRecipe?: boolean;
  /** Security policy for source allowlisting and hash-bound waivers. */
  securityPolicy?: SecurityPolicy;
  /** Where downloaded GitHub tarballs are cached (under the zealakit config dir). */
  cacheDir: string;
  fetch?: FetchLike;
  /** Allow network fetch and tarball extraction for `github:` sources (default: true). */
  allowNetwork?: boolean;
  /** Optional expected SHA-256 treeHash from `zealakit.json` to verify cached recipes. */
  expectedTreeHash?: string;
  /** HTTP timeout in milliseconds (default: 15000). */
  timeoutMs?: number;
  /** Max compressed archive size in bytes (default: 16 MiB). */
  maxArchiveBytes?: number;
  /** Max decompressed archive size in bytes (default: 32 MiB). */
  maxExtractedBytes?: number;
  /** Max entry count in archive (default: 2000). */
  maxEntries?: number;
};

export type ResolveExternalResult =
  | { ok: true; recipe: RecipeConfig; securityWarnings?: string[] }
  | { ok: false; errors: string[] };

const DEFAULT_TIMEOUT_MS = 15_000;
const DEFAULT_MAX_ARCHIVE_BYTES = 16 * 1024 * 1024;
const DEFAULT_MAX_EXTRACTED_BYTES = 32 * 1024 * 1024;
const DEFAULT_MAX_ENTRIES = 2000;

/**
 * Archive entries that are links, special files, absolute paths, Windows paths, or climb out of the archive.
 * `names` comes from `tar -tzf`, `verbose` from `tar -tvzf` (first column = entry type).
 */
export function unsafeArchiveEntries(names: string, verbose: string): string[] {
  const lineSplit = process.platform === "win32" ? /\r?\n/ : "\n";
  const bad: string[] = [];
  for (const name of names.split(lineSplit).filter(Boolean)) {
    if (
      name.includes("\r") ||
      name.startsWith("/") ||
      name.includes("\\") ||
      /^[A-Za-z]:/.test(name) ||
      name.split(/[\\/]/).includes("..")
    ) {
      bad.push(name);
    }
  }
  for (const line of verbose.split(lineSplit).filter(Boolean)) {
    const kind = line[0];
    if (kind === "l" || kind === "h") {
      bad.push(`${line.trim()} (link)`);
    } else if (kind === "p" || kind === "b" || kind === "c" || kind === "s") {
      bad.push(`${line.trim()} (special)`);
    } else if (kind !== "-" && kind !== "d") {
      bad.push(`${line.trim()} (unsupported entry type '${kind ?? ""}')`);
    }
  }
  return bad;
}

/** Check entry count and reported decompressed byte total from `tar -tvzf` output. */
export function checkArchiveBudget(
  names: string,
  verbose: string,
  maxEntries: number,
  maxExtractedBytes: number,
): string | undefined {
  const entries = names.split(/\r?\n/).filter(Boolean);
  if (entries.length > maxEntries) {
    return `Archive exceeds maximum entry count (${entries.length} > ${maxEntries}).`;
  }
  let totalBytes = 0;
  for (const line of verbose.split(/\r?\n/).filter(Boolean)) {
    // GNU tar: `-rw-r--r-- root/root 1234 2026-12-04 10:00 file` (3rd token)
    // BSD/macOS bsdtar: `-rw-r--r-- 0 root wheel 1234 Dec 4 10:00 file` (5th token)
    const match =
      line.match(/^\S+\s+\S+\/\S+\s+(\d+)\s+/) ?? line.match(/^\S+\s+\d+\s+\S+\s+\S+\s+(\d+)\s+/);
    if (!match) {
      // Fail closed for any unparseable listing line so every entry is accounted for.
      return `Could not verify archive entry size in listing: ${line.trim()}`;
    }
    totalBytes += Number(match[1]);
    if (totalBytes > maxExtractedBytes) {
      return `Archive exceeds maximum decompressed size (${totalBytes} > ${maxExtractedBytes} bytes).`;
    }
  }
  return undefined;
}

function measureExtractedTree(dir: string, maxEntries: number, maxBytes: number): string | undefined {
  let entries = 0;
  let bytes = 0;
  const stack = [dir];
  while (stack.length > 0) {
    const current = stack.pop()!;
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      entries += 1;
      if (entries > maxEntries) {
        return `Extracted archive exceeds maximum entry count (${maxEntries}).`;
      }
      const full = path.join(current, entry.name);
      const stat = fs.lstatSync(full);
      if (stat.isSymbolicLink()) {
        return `Extracted archive contains a symbolic link (${path.relative(dir, full)}).`;
      }
      if (!stat.isDirectory() && !stat.isFile()) {
        return `Extracted archive contains an unsupported file type (${path.relative(dir, full)}).`;
      }
      if (stat.isDirectory()) {
        stack.push(full);
      } else {
        bytes += stat.size;
        if (bytes > maxBytes) {
          return `Extracted archive exceeds maximum decompressed size (${maxBytes} bytes).`;
        }
      }
    }
  }
  return undefined;
}

async function readBoundedResponseBuffer(
  response: Awaited<ReturnType<FetchLike>>,
  maxArchiveBytes: number,
): Promise<{ ok: true; buffer: Buffer } | { ok: false; error: string }> {
  const contentLength = response.headers?.get?.("content-length");
  if (contentLength !== null && contentLength !== undefined) {
    const declared = Number(contentLength);
    if (Number.isFinite(declared) && declared > maxArchiveBytes) {
      return {
        ok: false,
        error: `Archive download exceeds maximum allowed size (${declared} > ${maxArchiveBytes} bytes).`,
      };
    }
  }

  if (response.body) {
    const reader = response.body.getReader();
    const chunks: Uint8Array[] = [];
    let total = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          total += value.byteLength;
          if (total > maxArchiveBytes) {
            await reader.cancel().catch(() => {});
            return {
              ok: false,
              error: `Archive download exceeds maximum allowed size (${total} > ${maxArchiveBytes} bytes).`,
            };
          }
          chunks.push(value);
        }
      }
    } finally {
      reader.releaseLock();
    }
    return { ok: true, buffer: Buffer.concat(chunks, total) };
  }

  const buffer = Buffer.from(await response.arrayBuffer());
  if (buffer.byteLength > maxArchiveBytes) {
    return {
      ok: false,
      error: `Archive download exceeds maximum allowed size (${buffer.byteLength} > ${maxArchiveBytes} bytes).`,
    };
  }
  return { ok: true, buffer };
}

async function readBoundedResponseText(
  response: Awaited<ReturnType<FetchLike>>,
  maxBytes: number,
): Promise<{ ok: true; text: string } | { ok: false; error: string }> {
  if (response.body) {
    const res = await readBoundedResponseBuffer(response, maxBytes);
    if (!res.ok) return res;
    return { ok: true, text: res.buffer.toString("utf-8") };
  }
  const text = await response.text();
  if (Buffer.byteLength(text, "utf-8") > maxBytes) {
    return {
      ok: false,
      error: `Response exceeds maximum allowed size (${maxBytes} bytes).`,
    };
  }
  return { ok: true, text };
}

async function downloadAndExtract(
  owner: string,
  repo: string,
  sha: string,
  subPath: string,
  destination: string,
  fetchImpl: FetchLike,
  limits: {
    timeoutMs: number;
    maxArchiveBytes: number;
    maxExtractedBytes: number;
    maxEntries: number;
  },
  securityPolicy?: SecurityPolicy,
): Promise<string[]> {
  let response: Awaited<ReturnType<FetchLike>>;
  try {
    response = await fetchImpl(`https://codeload.github.com/${owner}/${repo}/tar.gz/${sha}`, {
      redirect: "error",
      signal: AbortSignal.timeout(limits.timeoutMs),
    });
  } catch (error) {
    return [
      `Could not download ${owner}/${repo}@${sha}: ${error instanceof Error ? error.message : String(error)}`,
    ];
  }
  if (!response.ok)
    return [`Could not download ${owner}/${repo}@${sha} (HTTP ${response.status}).`];

  const payload = await readBoundedResponseBuffer(response, limits.maxArchiveBytes);
  if (!payload.ok) return [payload.error];

  const parentDir = path.dirname(destination);
  fs.mkdirSync(parentDir, { recursive: true });
  const work = fs.mkdtempSync(path.join(parentDir, `.tmp-${sha.slice(0, 8)}-`));
  try {
    const archive = path.join(work, "recipe.tar.gz");
    fs.writeFileSync(archive, payload.buffer);

    const tarOptions = {
      cwd: work,
      maxBufferBytes: 64 * 1024 * 1024,
      timeoutMs: limits.timeoutMs,
      trustTier: "untrusted" as const,
    };
    const namesRes = runProcessSync("tar", ["-tzf", "recipe.tar.gz"], tarOptions);
    if (namesRes.spawnError || namesRes.exitCode !== 0) {
      return [
        `Could not inspect archive for ${owner}/${repo}@${sha}: ${namesRes.spawnError?.message ?? (namesRes.stderr.trim() || `exit ${namesRes.exitCode}`)}`,
      ];
    }
    const verboseRes = runProcessSync("tar", ["-tvzf", "recipe.tar.gz"], tarOptions);
    if (verboseRes.spawnError || verboseRes.exitCode !== 0) {
      return [
        `Could not inspect archive for ${owner}/${repo}@${sha}: ${verboseRes.spawnError?.message ?? (verboseRes.stderr.trim() || `exit ${verboseRes.exitCode}`)}`,
      ];
    }
    const names = namesRes.stdout;
    const verbose = verboseRes.stdout;
    const unsafe = unsafeArchiveEntries(names, verbose);
    if (unsafe.length > 0) {
      return [`Refusing archive with links or unsafe paths: ${unsafe.slice(0, 5).join(", ")}`];
    }
    const budgetError = checkArchiveBudget(
      names,
      verbose,
      limits.maxEntries,
      limits.maxExtractedBytes,
    );
    if (budgetError) {
      return [budgetError];
    }

    const extracted = path.join(work, "extracted");
    fs.mkdirSync(extracted);
    const extractRes = runProcessSync(
      "tar",
      [
        "-xzf",
        "recipe.tar.gz",
        "-C",
        "extracted",
        "--strip-components=1",
        "--no-same-owner",
        "--no-same-permissions",
      ],
      { cwd: work, timeoutMs: limits.timeoutMs, trustTier: "untrusted" },
    );
    if (extractRes.spawnError || extractRes.exitCode !== 0) {
      return [
        `Could not extract archive for ${owner}/${repo}@${sha}: ${extractRes.spawnError?.message ?? (extractRes.stderr.trim() || `exit ${extractRes.exitCode}`)}`,
      ];
    }

    const treeError = measureExtractedTree(extracted, limits.maxEntries, limits.maxExtractedBytes);
    if (treeError) {
      return [treeError];
    }

    // Scan extracted recipe subpath BEFORE committing into persistent cache.
    const recipeTarget = path.join(extracted, subPath);
    const relSub = path.relative(extracted, recipeTarget);
    if (relSub === ".." || relSub.startsWith(`..${path.sep}`) || path.isAbsolute(relSub)) {
      return ["The recipe path escapes the repository."];
    }
    const recipeFile = path.join(recipeTarget, RECIPE_DATA_FILE);
    if (!fs.existsSync(recipeTarget) || !fs.existsSync(recipeFile)) {
      return [`The downloaded repository does not contain '${RECIPE_DATA_FILE}' at '${subPath || "."}'.`];
    }
    let recipeJson: Record<string, unknown> = {};
    try {
      const parsed: unknown = JSON.parse(fs.readFileSync(recipeFile, "utf-8"));
      if (typeof parsed === "object" && parsed !== null && !Array.isArray(parsed)) {
        recipeJson = parsed as Record<string, unknown>;
      }
    } catch {
      // Invalid JSON is reported cleanly by loadRecipeDirectory.
    }
    const scan = scanExternalRecipeDirectory(recipeTarget, recipeJson, securityPolicy);
    if (scan.verdict === "block") {
      return scan.findings
        .filter((f) => f.severity === "block")
        .map(
          (f) =>
            `[${f.ruleId}] ${f.path}${f.line ? `:${f.line}` : ""}: ${f.rationale} (excerpt: "${f.excerpt}", hash: ${f.contentHash.slice(0, 19)})`,
        );
    }

    if (!fs.existsSync(destination)) {
      try {
        fs.renameSync(extracted, destination);
      } catch (error) {
        if (!fs.existsSync(destination)) throw error;
      }
    }
    return [];
  } finally {
    fs.rmSync(work, { recursive: true, force: true });
  }
}

/** Resolve a `-w` spec to a loaded, data-only recipe. Network is used only for `github:` sources. */
export async function resolveExternalRecipe(
  spec: string,
  options: ResolveExternalOptions,
): Promise<ResolveExternalResult> {
  if (!isExternalSourceAllowed(spec, options.securityPolicy?.allowedSources, options.cwd)) {
    return {
      ok: false,
      errors: [`External recipe source '${spec}' is not in the configured security allowlist.`],
    };
  }
  const parsed = parseExternalSpec(spec, options.cwd);
  if (!parsed.ok) return { ok: false, errors: [parsed.error] };
  const { source } = parsed;

  if (source.kind === "path") {
    const loaded = loadRecipeDirectory(
      source.dir,
      { source: source.dir },
      { allowUnsafeRecipe: options.allowUnsafeRecipe, securityPolicy: options.securityPolicy },
    );
    if (!loaded.ok) return { ok: false, errors: loaded.errors };
    if (options.expectedTreeHash && loaded.recipe.external?.treeHash !== options.expectedTreeHash) {
      return {
        ok: false,
        errors: [
          `Local external recipe '${spec}' treeHash '${loaded.recipe.external?.treeHash?.slice(0, 19) ?? "missing"}' does not match pinned '${options.expectedTreeHash.slice(0, 19)}'.`,
        ],
      };
    }
    const securityWarnings = (loaded.securityReport?.findings ?? [])
      .filter((f) => f.severity === "warn")
      .map((f) => `[${f.ruleId}] ${f.path}${f.line ? `:${f.line}` : ""}: ${f.rationale}`);
    return {
      ok: true,
      recipe: loaded.recipe,
      ...(securityWarnings.length > 0 ? { securityWarnings } : {}),
    };
  }

  const ref = source.ref ?? "HEAD";
  const pinnedCachedDir = SHA_RE.test(ref)
    ? path.join(options.cacheDir, "github", source.owner, source.repo, ref)
    : undefined;

  let sha: string;
  let cached: string;

  if (pinnedCachedDir && fs.existsSync(pinnedCachedDir)) {
    sha = ref;
    cached = pinnedCachedDir;
  } else {
    if (options.allowNetwork === false) {
      return {
        ok: false,
        errors: ["Refusing to fetch external GitHub recipe without --trust-external."],
      };
    }

    const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    const maxArchiveBytes = options.maxArchiveBytes ?? DEFAULT_MAX_ARCHIVE_BYTES;
    const maxExtractedBytes = options.maxExtractedBytes ?? DEFAULT_MAX_EXTRACTED_BYTES;
    const maxEntries = options.maxEntries ?? DEFAULT_MAX_ENTRIES;

    const fetchImpl = options.fetch ?? (globalThis.fetch as unknown as FetchLike);
    let shaResponse: Awaited<ReturnType<FetchLike>>;
    try {
      shaResponse = await fetchImpl(
        `https://api.github.com/repos/${source.owner}/${source.repo}/commits/${encodeURIComponent(ref)}`,
        {
          redirect: "error",
          headers: { Accept: "application/vnd.github.sha", "User-Agent": "zealakit" },
          signal: AbortSignal.timeout(timeoutMs),
        },
      );
    } catch (error) {
      return {
        ok: false,
        errors: [
          `Could not resolve '${ref}' in ${source.owner}/${source.repo}: ${error instanceof Error ? error.message : String(error)}`,
        ],
      };
    }
    if (!shaResponse.ok) {
      return {
        ok: false,
        errors: [
          `Could not resolve '${ref}' in ${source.owner}/${source.repo} (HTTP ${shaResponse.status}).`,
        ],
      };
    }
    const shaPayload = await readBoundedResponseText(shaResponse, 4096);
    if (!shaPayload.ok) {
      return {
        ok: false,
        errors: [`Unexpected commit response for ${source.owner}/${source.repo}@${ref}.`],
      };
    }
    sha = shaPayload.text.trim();
    if (!SHA_RE.test(sha)) {
      return {
        ok: false,
        errors: [`Unexpected commit response for ${source.owner}/${source.repo}@${ref}.`],
      };
    }

    cached = path.join(options.cacheDir, "github", source.owner, source.repo, sha);
    if (!fs.existsSync(cached)) {
      const errors = await downloadAndExtract(
        source.owner,
        source.repo,
        sha,
        source.subPath,
        cached,
        fetchImpl,
        {
          timeoutMs,
          maxArchiveBytes,
          maxExtractedBytes,
          maxEntries,
        },
        options.securityPolicy,
      );
      if (errors.length > 0) return { ok: false, errors };
    }
  }

  const dir = path.join(cached, source.subPath);
  const rel = path.relative(cached, dir);
  if (rel === ".." || rel.startsWith(`..${path.sep}`) || path.isAbsolute(rel)) {
    return { ok: false, errors: ["The recipe path escapes the repository."] };
  }
  const loaded = loadRecipeDirectory(
    dir,
    { source: spec, ref: source.ref, sha },
    { allowUnsafeRecipe: options.allowUnsafeRecipe, securityPolicy: options.securityPolicy },
  );
  if (!loaded.ok) {
    return { ok: false, errors: loaded.errors };
  }
  if (options.expectedTreeHash && loaded.recipe.external?.treeHash !== options.expectedTreeHash) {
    return {
      ok: false,
      errors: [
        `Cached external recipe '${spec}' treeHash '${loaded.recipe.external?.treeHash?.slice(0, 19) ?? "missing"}' does not match pinned '${options.expectedTreeHash.slice(0, 19)}'.`,
      ],
    };
  }
  const securityWarnings = (loaded.securityReport?.findings ?? [])
    .filter((f) => f.severity === "warn")
    .map((f) => `[${f.ruleId}] ${f.path}${f.line ? `:${f.line}` : ""}: ${f.rationale}`);
  return {
    ok: true,
    recipe: loaded.recipe,
    ...(securityWarnings.length > 0 ? { securityWarnings } : {}),
  };
}
