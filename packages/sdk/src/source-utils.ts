import fs from "node:fs";
import path from "node:path";

import { lstatOrUndefined } from "./fs/paths.js";

export type SourceFileEntry = {
  relative: string;
  absolute: string;
  ext: string;
  sizeBytes: number;
};

export type WalkSourceStats = {
  truncated: boolean;
  skippedOversized: number;
  skippedSymlinks: number;
};

export type WalkSourceOptions = {
  extensions?: ReadonlySet<string>;
  maxFileBytes?: number;
  maxFiles?: number;
  prefixes?: readonly string[];
  stats?: WalkSourceStats;
};

export const SOURCE_EXTENSIONS: ReadonlySet<string> = new Set([
  ".ts",
  ".tsx",
  ".js",
  ".jsx",
  ".mjs",
  ".cjs",
  ".vue",
  ".svelte",
  ".astro",
  ".go",
  ".py",
  ".rs",
  ".gd",
]);

export const IGNORED_SOURCE_DIRS: ReadonlySet<string> = new Set([
  ".git",
  "node_modules",
  "dist",
  "build",
  ".next",
  ".nuxt",
  ".astro",
  ".svelte-kit",
  ".output",
  ".venv",
  ".godot",
  ".perry-cache",
  "target",
  "vendor",
  "coverage",
  "__snapshots__",
  ".zealakit",
  ".agents",
  ".cursor",
]);

const DEFAULT_MAX_FILE_BYTES = 512 * 1024;
const DEFAULT_MAX_FILES = 5000;

const REGEX_PRECEDING_CHARS = new Set([
  "(",
  ",",
  "=",
  ":",
  "[",
  "!",
  "&",
  "|",
  "?",
  "{",
  "}",
  ";",
  "\n",
]);

const REGEX_PRECEDING_KEYWORDS = new Set([
  "return",
  "case",
  "throw",
  "typeof",
  "in",
  "of",
  "instanceof",
  "new",
  "void",
  "delete",
  "await",
  "yield",
]);

/** Lexical JS/TS/Go/Rust comment stripper preserving strings, template literals, and regexes. */
export function stripCStyleComments(source: string): string {
  let out = "";
  let quote: '"' | "'" | "`" | null = null;
  let lastNonWsChar = "";
  let lastWord = "";
  const canStartRegex = (): boolean =>
    lastNonWsChar === "" ||
    REGEX_PRECEDING_CHARS.has(lastNonWsChar) ||
    REGEX_PRECEDING_KEYWORDS.has(lastWord);

  for (let i = 0; i < source.length; i += 1) {
    const ch = source[i]!;
    const next = source[i + 1];
    if (quote !== null) {
      out += ch;
      if (ch === "\\" && next !== undefined) {
        out += next;
        i += 1;
        continue;
      }
      if (ch === quote || (ch === "\n" && quote !== "`")) {
        quote = null;
        if (ch === "\n") {
          lastNonWsChar = "\n";
          lastWord = "";
        } else {
          lastNonWsChar = ch;
          lastWord = "";
        }
      }
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") {
      quote = ch;
      out += ch;
      continue;
    }
    if (ch === "/" && next === "/") {
      while (i < source.length && source[i] !== "\n") i += 1;
      out += "\n";
      lastNonWsChar = "\n";
      lastWord = "";
      continue;
    }
    if (ch === "/" && next === "*") {
      i += 2;
      while (i < source.length && !(source[i] === "*" && source[i + 1] === "/")) {
        if (source[i] === "\n") out += "\n";
        i += 1;
      }
      i += 1;
      continue;
    }
    if (ch === "/" && canStartRegex()) {
      let end = i + 1;
      let inCharClass = false;
      let closed = false;
      while (end < source.length && source[end] !== "\n") {
        const rc = source[end]!;
        if (rc === "\\") {
          end += 2;
          continue;
        }
        if (rc === "[") inCharClass = true;
        else if (rc === "]") inCharClass = false;
        else if (rc === "/" && !inCharClass) {
          closed = true;
          break;
        }
        end += 1;
      }
      if (closed) {
        out += source.slice(i, end + 1);
        i = end;
        lastNonWsChar = "/";
        lastWord = "";
        continue;
      }
    }
    out += ch;
    if (/[A-Za-z0-9_$]/.test(ch)) {
      lastWord = /[A-Za-z0-9_$]/.test(lastNonWsChar) ? lastWord + ch : ch;
      lastNonWsChar = ch;
    } else if (ch === "\n") {
      lastNonWsChar = "\n";
      lastWord = "";
    } else if (!/\s/.test(ch)) {
      lastNonWsChar = ch;
      lastWord = "";
    }
  }
  return out;
}

function stripPythonComments(source: string): string {
  let out = "";
  let quote: '"' | "'" | null = null;
  let triple = false;

  for (let i = 0; i < source.length; i += 1) {
    const ch = source[i]!;
    const next = source[i + 1];
    const third = source[i + 2];

    if (quote !== null) {
      if (triple && ch === quote && next === quote && third === quote) {
        out += ch + next + third;
        i += 2;
        quote = null;
        triple = false;
        continue;
      }
      out += ch;
      if (ch === "\\" && next !== undefined) {
        out += next;
        i += 1;
        continue;
      }
      if (!triple && (ch === quote || ch === "\n")) {
        quote = null;
      }
      continue;
    }

    if (ch === '"' || ch === "'") {
      if (next === ch && third === ch) {
        quote = ch;
        triple = true;
        out += ch + next + third;
        i += 2;
      } else {
        quote = ch;
        triple = false;
        out += ch;
      }
      continue;
    }

    if (ch === "#") {
      while (i < source.length && source[i] !== "\n") i += 1;
      if (i < source.length) out += "\n";
      continue;
    }

    out += ch;
  }
  return out;
}

function stripHtmlComments(source: string): string {
  return source.replace(/<!--[\s\S]*?-->/g, (match) => match.replace(/[^\r\n]/g, ""));
}

export function stripSfcStyleBlocks(content: string): string {
  return content.replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, (match) =>
    match.replace(/[^\r\n]/g, ""),
  );
}

export function stripSourceComments(content: string, ext: string): string {
  const normalized = ext.toLowerCase();
  if (normalized === ".py" || normalized === ".gd") {
    return stripPythonComments(content);
  }
  if (normalized === ".vue" || normalized === ".svelte" || normalized === ".astro") {
    let withoutHtml = stripHtmlComments(content);
    if (normalized === ".astro") {
      withoutHtml = withoutHtml.replace(
        /^(---\r?\n)([\s\S]*?)(\r?\n---)/,
        (_m, open, body, close) => `${open}${stripCStyleComments(String(body))}${close}`,
      );
    }
    return withoutHtml.replace(
      /(<script\b[^>]*>)([\s\S]*?)(<\/script>)/gi,
      (_m, open, body, close) => `${open}${stripCStyleComments(String(body))}${close}`,
    );
  }
  return stripCStyleComments(content);
}

export function readStrippedSourceFile(
  filePath: string,
  ext: string,
  maxFileBytes: number = DEFAULT_MAX_FILE_BYTES,
): string | undefined {
  try {
    const stat = lstatOrUndefined(filePath);
    if (!stat || stat.isSymbolicLink() || !stat.isFile() || stat.size > maxFileBytes) {
      return undefined;
    }
    return stripSourceComments(fs.readFileSync(filePath, "utf-8"), ext);
  } catch {
    return undefined;
  }
}

export function countSloc(content: string, ext: string): number {
  const normalized = ext.toLowerCase();
  const withoutStyles =
    normalized === ".vue" || normalized === ".svelte" || normalized === ".astro"
      ? stripSfcStyleBlocks(content)
      : content;
  const stripped = stripSourceComments(withoutStyles, normalized);
  let count = 0;
  for (const line of stripped.split(/\r?\n/)) {
    if (line.trim().length > 0) count += 1;
  }
  return count;
}

function normalizeWalkPrefix(raw: string): string {
  return raw.replace(/^\/+/, "").replace(/\/+$/, "");
}

function matchesNormalizedPrefix(rel: string, prefixes: readonly string[]): boolean {
  return prefixes.some((p) => rel === p || rel.startsWith(`${p}/`));
}

function dirCanMatchPrefix(dirRel: string, prefixes: readonly string[]): boolean {
  return prefixes.some(
    (p) => dirRel === p || dirRel.startsWith(`${p}/`) || p.startsWith(`${dirRel}/`),
  );
}

export function walkProjectSourceFilesWithStats(
  root: string,
  options: WalkSourceOptions = {},
): { files: SourceFileEntry[]; stats: WalkSourceStats } {
  const extensions = options.extensions ?? SOURCE_EXTENSIONS;
  const maxFileBytes = options.maxFileBytes ?? DEFAULT_MAX_FILE_BYTES;
  const maxFiles = options.maxFiles ?? DEFAULT_MAX_FILES;
  const normalizedPrefixes =
    options.prefixes && options.prefixes.length > 0
      ? options.prefixes.map(normalizeWalkPrefix).filter((p) => p.length > 0)
      : undefined;
  const stats: WalkSourceStats = options.stats ?? {
    truncated: false,
    skippedOversized: 0,
    skippedSymlinks: 0,
  };
  const results: SourceFileEntry[] = [];

  const visit = (dir: string, relPrefix: string): void => {
    if (results.length >= maxFiles) {
      stats.truncated = true;
      return;
    }
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    entries.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
    for (const entry of entries) {
      if (results.length >= maxFiles) {
        stats.truncated = true;
        return;
      }
      const rel = relPrefix ? `${relPrefix}/${entry.name}` : entry.name;
      const inAllowedPrefix =
        !normalizedPrefixes || matchesNormalizedPrefix(rel, normalizedPrefixes);
      if (entry.isSymbolicLink()) {
        if (inAllowedPrefix) stats.skippedSymlinks += 1;
        continue;
      }
      const fullPath = path.join(dir, entry.name);
      const stat = lstatOrUndefined(fullPath);
      if (!stat) continue;
      if (stat.isSymbolicLink()) {
        if (inAllowedPrefix) stats.skippedSymlinks += 1;
        continue;
      }
      if (stat.isDirectory()) {
        if (IGNORED_SOURCE_DIRS.has(entry.name)) continue;
        if (normalizedPrefixes && !dirCanMatchPrefix(rel, normalizedPrefixes)) continue;
        visit(fullPath, rel);
        continue;
      }
      if (!stat.isFile()) continue;
      if (normalizedPrefixes && !matchesNormalizedPrefix(rel, normalizedPrefixes)) continue;
      const ext = path.extname(entry.name).toLowerCase();
      if (!extensions.has(ext)) continue;
      if (stat.size > maxFileBytes) {
        stats.skippedOversized += 1;
        continue;
      }
      results.push({
        relative: rel,
        absolute: fullPath,
        ext,
        sizeBytes: stat.size,
      });
    }
  };

  visit(root, "");
  return { files: results, stats };
}

export function walkProjectSourceFiles(
  root: string,
  options: WalkSourceOptions = {},
): SourceFileEntry[] {
  return walkProjectSourceFilesWithStats(root, options).files;
}
