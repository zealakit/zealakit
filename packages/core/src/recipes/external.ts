import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import type { RecipeConfig } from "../types.js";
import { loadRecipeDirectory } from "./data.js";

export type ExternalSource =
  | { kind: "path"; dir: string }
  | { kind: "github"; owner: string; repo: string; subPath: string; ref?: string };

const GITHUB_NAME = /^[A-Za-z0-9_.-]+$/;
const GITHUB_REF = /^[A-Za-z0-9._/-]+$/;

/** A `-w` entry is external when it names a path or a `github:` source (built-in ids never do). */
export function isExternalRecipeSpec(spec: string): boolean {
  return (
    spec.startsWith("github:") || spec.startsWith(".") || spec.startsWith("/") || spec.includes("/")
  );
}

export type ParsedSpec = { ok: true; source: ExternalSource } | { ok: false; error: string };

export function parseExternalSpec(spec: string, cwd: string): ParsedSpec {
  if (!spec.startsWith("github:")) {
    return { ok: true, source: { kind: "path", dir: path.resolve(cwd, spec) } };
  }
  const [location = "", ...refParts] = spec.slice("github:".length).split("#");
  const ref = refParts.join("#") || undefined;
  const [owner, repo, ...rest] = location.split("/");
  if (!owner || !repo || !GITHUB_NAME.test(owner) || !GITHUB_NAME.test(repo)) {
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

export type FetchLike = (
  url: string,
  init?: { headers?: Record<string, string>; signal?: AbortSignal },
) => Promise<{
  ok: boolean;
  status: number;
  headers?: { get(name: string): string | null };
  text(): Promise<string>;
  arrayBuffer(): Promise<ArrayBuffer>;
}>;

export type ResolveExternalOptions = {
  cwd: string;
  /** Where downloaded GitHub tarballs are cached (under the zealakit config dir). */
  cacheDir: string;
  fetch?: FetchLike;
  /** Allow network fetch and tarball extraction for `github:` sources (default: true). */
  allowNetwork?: boolean;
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
  | { ok: true; recipe: RecipeConfig }
  | { ok: false; errors: string[] };

const DEFAULT_TIMEOUT_MS = 15_000;
const DEFAULT_MAX_ARCHIVE_BYTES = 16 * 1024 * 1024;
const DEFAULT_MAX_EXTRACTED_BYTES = 32 * 1024 * 1024;
const DEFAULT_MAX_ENTRIES = 2000;

/**
 * Archive entries that are links, absolute paths, Windows paths, or climb out of the archive.
 * `names` comes from `tar -tzf`, `verbose` from `tar -tvzf` (first column = entry type).
 */
export function unsafeArchiveEntries(names: string, verbose: string): string[] {
  const bad: string[] = [];
  for (const name of names.split("\n").filter(Boolean)) {
    if (
      name.startsWith("/") ||
      name.includes("\\") ||
      /^[A-Za-z]:/.test(name) ||
      name.split(/[\\/]/).includes("..")
    ) {
      bad.push(name);
    }
  }
  for (const line of verbose.split("\n").filter(Boolean)) {
    if (line[0] === "l" || line[0] === "h") bad.push(`${line.trim()} (link)`);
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
  const entries = names.split("\n").filter(Boolean);
  if (entries.length > maxEntries) {
    return `Archive exceeds maximum entry count (${entries.length} > ${maxEntries}).`;
  }
  let totalBytes = 0;
  for (const line of verbose.split("\n").filter(Boolean)) {
    // GNU tar: `-rw-r--r-- root/root 1234 2026-12-04 10:00 file` (3rd token)
    // BSD/macOS bsdtar: `-rw-r--r-- 0 root wheel 1234 Dec 4 10:00 file` (5th token)
    const match =
      line.match(/^\S+\s+\S+\/\S+\s+(\d+)\s+/) ?? line.match(/^\S+\s+\d+\s+\S+\s+\S+\s+(\d+)\s+/);
    if (match) {
      totalBytes += Number(match[1]);
      if (totalBytes > maxExtractedBytes) {
        return `Archive exceeds maximum decompressed size (${totalBytes} > ${maxExtractedBytes} bytes).`;
      }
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

async function downloadAndExtract(
  owner: string,
  repo: string,
  sha: string,
  destination: string,
  fetchImpl: FetchLike,
  limits: {
    timeoutMs: number;
    maxArchiveBytes: number;
    maxExtractedBytes: number;
    maxEntries: number;
  },
): Promise<string[]> {
  const response = await fetchImpl(`https://codeload.github.com/${owner}/${repo}/tar.gz/${sha}`, {
    signal: AbortSignal.timeout(limits.timeoutMs),
  });
  if (!response.ok)
    return [`Could not download ${owner}/${repo}@${sha} (HTTP ${response.status}).`];

  const contentLength = response.headers?.get?.("content-length");
  if (contentLength !== null && contentLength !== undefined) {
    const declared = Number(contentLength);
    if (Number.isFinite(declared) && declared > limits.maxArchiveBytes) {
      return [
        `Archive download exceeds maximum allowed size (${declared} > ${limits.maxArchiveBytes} bytes).`,
      ];
    }
  }

  const buffer = Buffer.from(await response.arrayBuffer());
  if (buffer.byteLength > limits.maxArchiveBytes) {
    return [
      `Archive download exceeds maximum allowed size (${buffer.byteLength} > ${limits.maxArchiveBytes} bytes).`,
    ];
  }

  const parentDir = path.dirname(destination);
  fs.mkdirSync(parentDir, { recursive: true });
  const work = fs.mkdtempSync(path.join(parentDir, `.tmp-${sha.slice(0, 8)}-`));
  try {
    const archive = path.join(work, "recipe.tar.gz");
    fs.writeFileSync(archive, buffer);

    const tarOptions = { encoding: "utf-8" as const, maxBuffer: 64 * 1024 * 1024 };
    const names = execFileSync("tar", ["-tzf", archive], tarOptions);
    const verbose = execFileSync("tar", ["-tvzf", archive], tarOptions);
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
    execFileSync("tar", ["-xzf", archive, "-C", extracted, "--strip-components=1"]);

    const treeError = measureExtractedTree(extracted, limits.maxEntries, limits.maxExtractedBytes);
    if (treeError) {
      return [treeError];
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
  const parsed = parseExternalSpec(spec, options.cwd);
  if (!parsed.ok) return { ok: false, errors: [parsed.error] };
  const { source } = parsed;

  if (source.kind === "path") {
    const loaded = loadRecipeDirectory(source.dir, { source: source.dir });
    return loaded.ok ? { ok: true, recipe: loaded.recipe } : { ok: false, errors: loaded.errors };
  }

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
  const ref = source.ref ?? "HEAD";
  const shaResponse = await fetchImpl(
    `https://api.github.com/repos/${source.owner}/${source.repo}/commits/${encodeURIComponent(ref)}`,
    {
      headers: { Accept: "application/vnd.github.sha", "User-Agent": "zealakit" },
      signal: AbortSignal.timeout(timeoutMs),
    },
  );
  if (!shaResponse.ok) {
    return {
      ok: false,
      errors: [
        `Could not resolve '${ref}' in ${source.owner}/${source.repo} (HTTP ${shaResponse.status}).`,
      ],
    };
  }
  const shaText = await shaResponse.text();
  if (shaText.length > 4096) {
    return {
      ok: false,
      errors: [`Unexpected commit response for ${source.owner}/${source.repo}@${ref}.`],
    };
  }
  const sha = shaText.trim();
  if (!/^[0-9a-f]{40}$/.test(sha)) {
    return {
      ok: false,
      errors: [`Unexpected commit response for ${source.owner}/${source.repo}@${ref}.`],
    };
  }

  const cached = path.join(options.cacheDir, "github", source.owner, source.repo, sha);
  if (!fs.existsSync(cached)) {
    const errors = await downloadAndExtract(source.owner, source.repo, sha, cached, fetchImpl, {
      timeoutMs,
      maxArchiveBytes,
      maxExtractedBytes,
      maxEntries,
    });
    if (errors.length > 0) return { ok: false, errors };
  }

  const dir = path.join(cached, source.subPath);
  const rel = path.relative(cached, dir);
  if (rel.startsWith("..") || path.isAbsolute(rel)) {
    return { ok: false, errors: ["The recipe path escapes the repository."] };
  }
  const loaded = loadRecipeDirectory(dir, { source: spec, ref: source.ref, sha });
  return loaded.ok ? { ok: true, recipe: loaded.recipe } : { ok: false, errors: loaded.errors };
}
