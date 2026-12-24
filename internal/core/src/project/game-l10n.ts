import fs from "node:fs";
import path from "node:path";

import { isSafeDirectoryInsideRoot } from "../scaffold/paths.js";
import { lstatOrUndefined, type StructureDiagnostic } from "./check-types.js";

const MAX_L10N_FILE_BYTES = 1024 * 1024;
const MAX_TOTAL_CATALOG_BYTES = 16 * 1024 * 1024;
const MAX_CATALOG_FILES = 512;
const MAX_SHARD_FILES_PER_NS = 256;
const MAX_SUPPORTED_LOCALES = 64;
const MAX_FALLBACK_ENTRIES = 128;
const MAX_CUES = 2000;
const MAX_MEDIA_CHECKS = 4000;
const MAX_KEY_PATTERN_LENGTH = 256;
const MAX_REPORTED_KEYS = 20;

const BCP47_RE = /^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/;
const BCP47_LOOSE_RE = /^[A-Za-z]{2,3}(?:[-_][A-Za-z0-9]{2,8})*$/;
const BCP47_REGION_OR_SCRIPT_LOOSE_RE =
  /^[A-Za-z]{2,3}(?:[-_][A-Za-z]{4})?(?:[-_](?:[A-Za-z]{2}|\d{3}))(?:[-_][A-Za-z0-9]{4,8})*$/;
const NAMESPACE_RE = /^[a-z][a-z0-9_]*(?:\/[a-z0-9_]+)*$/;
const SHARD_NAME_RE = /^[a-z0-9_]+$/;
const MAX_NAMESPACES = 64;
const RESERVED_LOCALE_FILES = new Set(["l10n.json", "messages.pot", "cues.json", ".gitattributes"]);
const RESERVED_LOCALE_DIRS = new Set(["audio", "subtitles", "video", "textures", "fonts"]);
const PACK_ID_RE = /^[a-z0-9][a-z0-9_-]*$/;
const DEFAULT_KEY_PATTERN_SRC = "^[a-z][a-z0-9_]*(\\.[a-z0-9_]+)+$";
const DEFAULT_KEY_PATTERN = new RegExp(DEFAULT_KEY_PATTERN_SRC);
const FORBIDDEN_OBJECT_KEYS = new Set(["__proto__", "constructor", "prototype"]);
const URI_SCHEME_RE = /^[A-Za-z][A-Za-z0-9+.-]*:/;
const AUDIO_EXT_RE = /\.(?:ogg|wav|mp3)(?:["'\s:,)]|$)/i;
const PO_KEYWORD_RE = /^(msgctxt|msgid|msgid_plural|msgstr)\s+(.*)$/;
const PO_PLURAL_STR_RE = /^msgstr\[(\d+)\]\s+(.*)$/;
const TEXT_LFS_EXTENSIONS = new Set([
  ".po",
  ".pot",
  ".csv",
  ".srt",
  ".vtt",
  ".json",
  ".gd",
  ".tscn",
  ".tres",
  ".godot",
  ".ts",
  ".tsx",
  ".js",
  ".mjs",
  ".md",
  ".yaml",
  ".yml",
]);
const BROAD_LFS_GLOBS = new Set([
  "*",
  "**",
  "**/*",
  "*.*",
  "locales/*",
  "locales/**",
  "game/locales/*",
  "game/locales/**",
]);

type L10nManifest = {
  schemaVersion: 1;
  defaultLocale: string;
  supportedLocales: string[];
  fallbackChains?: Record<string, string[]>;
  separateAudioLocale: boolean;
  keyNamespacePattern?: string;
  text: {
    format: "po" | "json";
    dir: string;
    templateFile?: string;
    namespaces?: string[];
    requiredKeys?: string[];
  };
  fonts?: Record<
    string,
    { path: string; sizeScale: number; lineHeightScale: number; rtl: boolean }
  >;
  media?: {
    voDir: string;
    subtitleFormat: "vtt" | "srt" | "json";
    subtitleDir: string;
    textureDir: string;
    cuesManifest?: string | null;
  };
  packs?: Array<{
    id: string;
    locales: string[];
    kind: "vo" | "video" | "textures" | "fonts" | "bundle";
    prefixes: string[];
    approxBytes?: number;
    godotPck?: string;
  }>;
};

type PoEntry = {
  context?: string;
  msgid: string;
  hasPlural: boolean;
  translated: boolean;
  fuzzy: boolean;
};

type CatalogData = {
  rawIds: Set<string>;
  keys: Set<string>;
  translated: Set<string>;
  fuzzy: Set<string>;
};

type CatalogLoadResult =
  | { kind: "ok"; catalog: CatalogData; bytes: number }
  | { kind: "missing" }
  | { kind: "invalid" };

type ReadResult =
  | { kind: "ok"; text: string; bytes: number }
  | { kind: "missing" }
  | { kind: "symlink"; segment: string }
  | { kind: "oversized"; size: number };

function isSafeRelativePath(rel: string, allowEmpty = false): boolean {
  if (rel.length === 0) return allowEmpty;
  if (
    rel.includes("\0") ||
    rel.includes("\r") ||
    rel.includes("\n") ||
    rel.includes("\u2028") ||
    rel.includes("\u2029")
  ) {
    return false;
  }
  if (rel.startsWith("/") || rel.startsWith("\\") || rel.includes("\\")) return false;
  if (URI_SCHEME_RE.test(rel)) return false;
  return rel.split("/").every((part) => part !== "..");
}

function hasSymlinkSegment(root: string, relPath: string): string | null {
  const parts = relPath.split("/").filter((part) => part.length > 0 && part !== ".");
  let current = root;
  for (const part of parts) {
    current = path.join(current, part);
    const stat = lstatOrUndefined(current);
    if (!stat) return null;
    if (stat.isSymbolicLink()) {
      return path.relative(root, current).split(path.sep).join("/");
    }
  }
  return null;
}

function readTextChecked(root: string, relPath: string): ReadResult {
  const symlinkSegment = hasSymlinkSegment(root, relPath);
  if (symlinkSegment) return { kind: "symlink", segment: symlinkSegment };
  const fullPath = path.join(root, relPath);
  const stat = lstatOrUndefined(fullPath);
  if (!stat) return { kind: "missing" };
  if (stat.isSymbolicLink()) return { kind: "symlink", segment: relPath };
  if (!stat.isFile()) return { kind: "missing" };
  if (stat.size > MAX_L10N_FILE_BYTES) return { kind: "oversized", size: stat.size };
  try {
    return { kind: "ok", text: fs.readFileSync(fullPath, "utf-8"), bytes: stat.size };
  } catch {
    return { kind: "missing" };
  }
}

function pushDiag(
  diagnostics: StructureDiagnostic[],
  code: string,
  severity: "error" | "warn",
  rule: string,
  relPath: string,
  message: string,
  fixHint: string,
  category: StructureDiagnostic["category"] = "layout",
): void {
  diagnostics.push({
    code,
    category,
    severity,
    rule,
    path: relPath,
    message,
    fixHint,
    autoFixable: false,
  });
}

function pushSymlink(diagnostics: StructureDiagnostic[], relPath: string): void {
  pushDiag(
    diagnostics,
    "SEC_GAME_SYMLINK",
    "error",
    "game-no-symlinks",
    relPath,
    `Symbolic link '${relPath}' is not permitted inside game localization paths.`,
    "Replace the symlink with a regular file or directory inside the project root.",
    "security",
  );
}

function pushOversized(diagnostics: StructureDiagnostic[], relPath: string, size: number): void {
  pushDiag(
    diagnostics,
    "SEC_OVERSIZED_OR_BINARY_FILE",
    "error",
    "game-file-size-limit",
    relPath,
    `File '${relPath}' exceeds static scan size limit (${size} > ${MAX_L10N_FILE_BYTES} bytes).`,
    "Split or shrink the file below 1 MiB so static localization checks can inspect it.",
    "security",
  );
}

function pushTruncated(diagnostics: StructureDiagnostic[], relPath: string, message: string): void {
  pushDiag(
    diagnostics,
    "SEC_SCAN_TRUNCATED",
    "error",
    "game-scan-budget",
    relPath,
    message,
    "Reduce the number or total size of localization files to stay within static scan budgets.",
    "security",
  );
}

function formatKeyList(keys: readonly string[]): string {
  if (keys.length <= MAX_REPORTED_KEYS) return keys.join(", ");
  return `${keys.slice(0, MAX_REPORTED_KEYS).join(", ")} (+${keys.length - MAX_REPORTED_KEYS} more)`;
}

function isSafeRegexPattern(pattern: string): boolean {
  if (pattern === DEFAULT_KEY_PATTERN_SRC) return true;
  if (pattern.length === 0 || pattern.length > MAX_KEY_PATTERN_LENGTH) return false;
  if (/\\[1-9]/.test(pattern)) return false;
  if (/\(\?[=!<]/.test(pattern)) return false;

  // Reject nested quantifiers, alternation in quantified groups, and chained quantifiers.
  const groupStack: Array<{ hasQuantifier: boolean; hasAlternation: boolean }> = [];
  let inCharClass = false;
  let prevWasQuantifier = false;

  for (let i = 0; i < pattern.length; i += 1) {
    const ch = pattern[i]!;
    if (ch === "\\") {
      i += 1;
      prevWasQuantifier = false;
      continue;
    }
    if (inCharClass) {
      if (ch === "]") inCharClass = false;
      continue;
    }
    if (ch === "[") {
      inCharClass = true;
      prevWasQuantifier = false;
      continue;
    }
    if (ch === "(") {
      groupStack.push({ hasQuantifier: false, hasAlternation: false });
      prevWasQuantifier = false;
      continue;
    }
    if (ch === "|") {
      const top = groupStack[groupStack.length - 1];
      if (top) top.hasAlternation = true;
      prevWasQuantifier = false;
      continue;
    }
    if (ch === ")") {
      const popped = groupStack.pop();
      let nextQuantifier = false;
      const next = pattern[i + 1];
      if (next === "+" || next === "*" || next === "?" || next === "{") {
        nextQuantifier = true;
      }
      if (popped && nextQuantifier && (popped.hasQuantifier || popped.hasAlternation)) {
        return false;
      }
      const parent = groupStack[groupStack.length - 1];
      if (parent && (popped?.hasQuantifier || nextQuantifier)) {
        parent.hasQuantifier = true;
      }
      prevWasQuantifier = false;
      continue;
    }
    if (ch === "+" || ch === "*") {
      if (prevWasQuantifier) return false;
      const top = groupStack[groupStack.length - 1];
      if (top) top.hasQuantifier = true;
      prevWasQuantifier = true;
      continue;
    }
    if (ch === "{") {
      const closeIdx = pattern.indexOf("}", i + 1);
      if (closeIdx > i + 1 && /^\d+(?:,\d*)?$/.test(pattern.slice(i + 1, closeIdx))) {
        if (prevWasQuantifier) return false;
        const top = groupStack[groupStack.length - 1];
        if (top) top.hasQuantifier = true;
        i = closeIdx;
        prevWasQuantifier = true;
        continue;
      }
      prevWasQuantifier = false;
      continue;
    }
    if (ch === "?") {
      if (!prevWasQuantifier) {
        const top = groupStack[groupStack.length - 1];
        if (top) top.hasQuantifier = true;
      }
      prevWasQuantifier = true;
      continue;
    }
    prevWasQuantifier = false;
  }
  return true;
}

function unescapePoString(raw: string): string {
  let out = "";
  for (let i = 0; i < raw.length; i += 1) {
    const ch = raw[i];
    if (ch === "\\" && i + 1 < raw.length) {
      const next = raw[i + 1];
      if (next === "n") out += "\n";
      else if (next === "t") out += "\t";
      else if (next === "r") out += "\r";
      else out += next;
      i += 1;
    } else {
      out += ch;
    }
  }
  return out;
}

function parseQuotedPoLiteral(text: string): string | null {
  const trimmed = text.trim();
  if (!trimmed.startsWith('"') || !trimmed.endsWith('"') || trimmed.length < 2) return null;
  return unescapePoString(trimmed.slice(1, -1));
}

function canonicalPoKey(entry: { context?: string; msgid: string }): string {
  return entry.context ? `${entry.context}\u0004${entry.msgid}` : entry.msgid;
}

function parseGettextPo(source: string): PoEntry[] {
  const lines = source.split(/\r?\n/);
  const entries: PoEntry[] = [];
  let context: string | undefined;
  let msgid: string | undefined;
  let hasPlural = false;
  let fuzzy = false;
  let activeField: "msgctxt" | "msgid" | "msgid_plural" | "msgstr" | null = null;
  const msgstrValues = new Map<string, string>();
  let activeMsgstrKey = "0";

  const flush = (): void => {
    if (msgid !== undefined && msgid !== "") {
      let translated = false;
      if (hasPlural) {
        translated =
          msgstrValues.size > 0 && [...msgstrValues.values()].every((v) => v.trim().length > 0);
      } else {
        translated = (msgstrValues.get("0") ?? "").trim().length > 0;
      }
      entries.push({
        ...(context ? { context } : {}),
        msgid,
        hasPlural,
        translated,
        fuzzy,
      });
    }
    context = undefined;
    msgid = undefined;
    hasPlural = false;
    fuzzy = false;
    activeField = null;
    msgstrValues.clear();
    activeMsgstrKey = "0";
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (line.length === 0) {
      flush();
      continue;
    }
    if (line.startsWith("#")) {
      if (msgid !== undefined || msgstrValues.size > 0) flush();
      if (line.startsWith("#,") && /\bfuzzy\b/.test(line)) {
        fuzzy = true;
      }
      continue;
    }

    const kwMatch = PO_KEYWORD_RE.exec(line);
    if (kwMatch) {
      const kw = kwMatch[1]!;
      const val = parseQuotedPoLiteral(kwMatch[2] ?? "");
      if (kw === "msgctxt") {
        if (msgid !== undefined) flush();
        context = val ?? "";
        activeField = "msgctxt";
      } else if (kw === "msgid_plural") {
        hasPlural = true;
        activeField = "msgid_plural";
      } else if (kw === "msgid") {
        if (msgid !== undefined) flush();
        msgid = val ?? "";
        activeField = "msgid";
      } else {
        activeMsgstrKey = "0";
        msgstrValues.set("0", val ?? "");
        activeField = "msgstr";
      }
      continue;
    }

    const pluralMatch = PO_PLURAL_STR_RE.exec(line);
    if (pluralMatch) {
      hasPlural = true;
      activeMsgstrKey = pluralMatch[1] ?? "0";
      const val = parseQuotedPoLiteral(pluralMatch[2] ?? "");
      msgstrValues.set(activeMsgstrKey, val ?? "");
      activeField = "msgstr";
      continue;
    }

    if (line.startsWith('"')) {
      const val = parseQuotedPoLiteral(line);
      if (val === null) continue;
      if (activeField === "msgctxt") context = (context ?? "") + val;
      else if (activeField === "msgid") msgid = (msgid ?? "") + val;
      else if (activeField === "msgstr") {
        msgstrValues.set(activeMsgstrKey, (msgstrValues.get(activeMsgstrKey) ?? "") + val);
      }
    }
  }
  flush();
  return entries;
}

function unquoteGitPattern(raw: string): string {
  if (raw.length >= 2 && raw.startsWith('"') && raw.endsWith('"')) {
    return raw.slice(1, -1).replace(/\\(.)/g, "$1");
  }
  return raw;
}

function matchesTextLfsPattern(pattern: string): string | null {
  const lower = unquoteGitPattern(pattern).toLowerCase();
  if (BROAD_LFS_GLOBS.has(lower)) return lower;
  for (const ext of TEXT_LFS_EXTENSIONS) {
    if (lower.endsWith(ext)) return ext;
    if (lower.endsWith(`${ext}*`)) return `${ext}*`;
  }
  const braceMatch = /\{([^{}]+)\}/.exec(lower);
  if (braceMatch) {
    const items = (braceMatch[1] ?? "").split(",");
    for (const item of items) {
      const dotItem = item.startsWith(".") ? item : `.${item}`;
      if (TEXT_LFS_EXTENSIONS.has(dotItem)) return dotItem;
    }
  }
  if (lower.includes("[") && lower.includes("]")) {
    const extCandidate = lower.slice(lower.lastIndexOf("."));
    if (extCandidate.startsWith(".") && extCandidate.length <= 24) {
      let safeRegexSrc = "^";
      for (let i = 0; i < extCandidate.length; i += 1) {
        const ch = extCandidate[i]!;
        if (ch === "[" && extCandidate.indexOf("]", i) > i) {
          const close = extCandidate.indexOf("]", i);
          const cls = extCandidate.slice(i + 1, close).replace(/[\\^]/g, "");
          safeRegexSrc += cls.length > 0 ? `[${cls}]` : "";
          i = close;
        } else if (ch === "?") {
          safeRegexSrc += ".";
        } else {
          safeRegexSrc += ch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        }
      }
      safeRegexSrc += "$";
      try {
        const re = new RegExp(safeRegexSrc, "i");
        for (const ext of TEXT_LFS_EXTENSIONS) {
          if (re.test(ext)) return ext;
        }
      } catch {
        // Ignore malformed bracket expressions.
      }
    }
  } else if (lower.includes("?") && lower.lastIndexOf(".") >= 0) {
    const extCandidate = lower.slice(lower.lastIndexOf("."));
    if (extCandidate.length <= 16) {
      const re = new RegExp(
        `^${extCandidate.replace(/[.*+^${}()|[\]\\]/g, "\\$&").replace(/\?/g, ".")}$`,
        "i",
      );
      for (const ext of TEXT_LFS_EXTENSIONS) {
        if (re.test(ext)) return ext;
      }
    }
  }
  if (/^(?:game|locales)\/(?:\*+|\*\/\*+)$/.test(lower)) return lower;
  return null;
}

function lineUsesLfs(tokens: readonly string[], lfsMacros: ReadonlySet<string>): boolean {
  let effectiveFilter: string | null = null;
  let effectiveMerge: string | null = null;
  for (const token of tokens) {
    if (token === "-filter" || token === "!filter") {
      effectiveFilter = null;
    } else if (token.startsWith("filter=")) {
      effectiveFilter = token.slice("filter=".length);
    } else if (token === "-merge" || token === "!merge") {
      effectiveMerge = null;
    } else if (token.startsWith("merge=")) {
      effectiveMerge = token.slice("merge=".length);
    } else if (token.startsWith("-") || token.startsWith("!")) {
      const macroName = token.slice(1);
      if (lfsMacros.has(macroName)) {
        effectiveFilter = null;
        effectiveMerge = null;
      }
    } else if (lfsMacros.has(token)) {
      effectiveFilter = "lfs";
      effectiveMerge = "lfs";
    }
  }
  return effectiveFilter === "lfs" || effectiveMerge === "lfs";
}

function checkSingleGitattributesFile(
  root: string,
  relPath: string,
  diagnostics: StructureDiagnostic[],
): void {
  const res = readTextChecked(root, relPath);
  if (res.kind === "symlink") {
    pushSymlink(diagnostics, res.segment);
    return;
  }
  if (res.kind === "oversized") {
    pushOversized(diagnostics, relPath, res.size);
    return;
  }
  if (res.kind !== "ok") return;

  const lfsMacros = new Set<string>();
  const stateByPattern = new Map<string, { target: string; filter: boolean; merge: boolean }>();

  for (const rawLine of res.text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;

    if (line.startsWith("[attr]")) {
      const rest = line.slice("[attr]".length).trim();
      const parts = rest.split(/\s+/);
      const macroName = parts[0];
      const attrs = parts.slice(1);
      if (macroName && lineUsesLfs(attrs, lfsMacros)) {
        lfsMacros.add(macroName);
      }
      continue;
    }

    const match = /^("[^"\\]*(?:\\.[^"\\]*)*"|\S+)\s+(.*)$/.exec(line);
    if (!match) continue;
    const rawPattern = match[1]!;
    const patternKey = unquoteGitPattern(rawPattern);
    const attrTokens = (match[2] ?? "").split(/\s+/).filter(Boolean);
    const matchedTarget = matchesTextLfsPattern(rawPattern);
    if (!matchedTarget) continue;

    const prev = stateByPattern.get(patternKey) ?? {
      target: matchedTarget,
      filter: false,
      merge: false,
    };
    for (const token of attrTokens) {
      if (token === "filter=lfs") prev.filter = true;
      else if (token === "-filter" || token === "!filter" || token.startsWith("filter=")) {
        prev.filter = false;
      } else if (token === "merge=lfs") prev.merge = true;
      else if (token === "-merge" || token === "!merge" || token.startsWith("merge=")) {
        prev.merge = false;
      } else if (token.startsWith("-") || token.startsWith("!")) {
        if (lfsMacros.has(token.slice(1))) {
          prev.filter = false;
          prev.merge = false;
        }
      } else if (lfsMacros.has(token)) {
        prev.filter = true;
        prev.merge = true;
      }
    }
    stateByPattern.set(patternKey, prev);
  }

  for (const [pattern, st] of stateByPattern.entries()) {
    if (!st.filter && !st.merge) continue;
    pushDiag(
      diagnostics,
      "GAME_L10N_TEXT_IN_LFS",
      "error",
      "game-l10n-no-text-in-lfs",
      relPath,
      `Git LFS rule '${pattern}' tracks text/locale files (${st.target}).`,
      "Remove 'filter=lfs' / 'merge=lfs' for text, script, config, JSON, PO/POT, CSV, SRT, and VTT files; keep LFS strictly binary-only.",
    );
  }
}

function isStringRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasOnlyAllowedKeys(
  obj: Record<string, unknown>,
  allowed: ReadonlySet<string>,
): string | null {
  for (const key of Object.keys(obj)) {
    if (!allowed.has(key)) return key;
  }
  return null;
}

function validateManifest(
  raw: unknown,
  manifestRel: string,
  diagnostics: StructureDiagnostic[],
): { manifest: L10nManifest; keyPattern: RegExp } | null {
  const fail = (message: string, code = "GAME_L10N_MANIFEST_INVALID"): null => {
    pushDiag(
      diagnostics,
      code,
      "error",
      code === "GAME_L10N_UNSAFE_PATH" ? "game-l10n-safe-paths" : "game-l10n-manifest-valid",
      manifestRel,
      message,
      "Fix the localization manifest to match schema/game-l10n.schema.json.",
    );
    return null;
  };

  if (!isStringRecord(raw)) return fail("Localization manifest must be a JSON object.");
  const unexpectedTop = hasOnlyAllowedKeys(
    raw,
    new Set([
      "schemaVersion",
      "defaultLocale",
      "supportedLocales",
      "fallbackChains",
      "separateAudioLocale",
      "keyNamespacePattern",
      "text",
      "fonts",
      "media",
      "packs",
    ]),
  );
  if (unexpectedTop) return fail(`Unexpected property '${unexpectedTop}' in ${manifestRel}.`);

  if (raw.schemaVersion !== 1) {
    return fail(`Unsupported schemaVersion '${String(raw.schemaVersion)}' (expected 1).`);
  }
  const failTag = (
    field: string,
    tag: unknown,
    fallbackCode = "GAME_L10N_MANIFEST_INVALID",
  ): null => {
    if (typeof tag === "string" && BCP47_LOOSE_RE.test(tag)) {
      const canonical = tag.toLowerCase().replace(/_/g, "-");
      return fail(
        `Non-canonical locale tag '${tag}' in ${field}; use lowercase hyphenated BCP 47 tag '${canonical}'.`,
        "GAME_L10N_LOCALE_TAG_CASE",
      );
    }
    return fail(`Invalid BCP 47 tag '${String(tag)}' in ${field}.`, fallbackCode);
  };

  if (typeof raw.defaultLocale !== "string" || !BCP47_RE.test(raw.defaultLocale)) {
    return failTag("defaultLocale", raw.defaultLocale);
  }
  if (
    !Array.isArray(raw.supportedLocales) ||
    raw.supportedLocales.length === 0 ||
    !raw.supportedLocales.every((tag): tag is string => typeof tag === "string")
  ) {
    return fail("supportedLocales must be a non-empty array of BCP 47 strings.");
  }
  if (raw.supportedLocales.length > MAX_SUPPORTED_LOCALES) {
    return fail(`supportedLocales exceeds maximum of ${MAX_SUPPORTED_LOCALES} locales.`);
  }
  const seenLocales = new Set<string>();
  for (const tag of raw.supportedLocales) {
    if (!BCP47_RE.test(tag)) return failTag("supportedLocales", tag);
    if (seenLocales.has(tag)) return fail(`Duplicate locale '${tag}' in supportedLocales.`);
    seenLocales.add(tag);
  }
  if (!seenLocales.has(raw.defaultLocale)) {
    return fail(`defaultLocale '${raw.defaultLocale}' must be included in supportedLocales.`);
  }
  if (typeof raw.separateAudioLocale !== "boolean") {
    return fail("separateAudioLocale must be a boolean.");
  }

  let keyPattern = DEFAULT_KEY_PATTERN;
  if (raw.keyNamespacePattern !== undefined) {
    if (typeof raw.keyNamespacePattern !== "string" || raw.keyNamespacePattern.length === 0) {
      return fail("keyNamespacePattern must be a non-empty regex string.");
    }
    if (
      raw.keyNamespacePattern.length > MAX_KEY_PATTERN_LENGTH ||
      !isSafeRegexPattern(raw.keyNamespacePattern)
    ) {
      return fail(
        `Unsafe or overly complex regex in keyNamespacePattern (max ${MAX_KEY_PATTERN_LENGTH} chars, no nested quantifiers/backreferences/lookarounds).`,
      );
    }
    try {
      keyPattern = new RegExp(raw.keyNamespacePattern);
    } catch {
      return fail(`Invalid regex in keyNamespacePattern: '${raw.keyNamespacePattern}'.`);
    }
  }

  if (raw.fallbackChains !== undefined) {
    if (!isStringRecord(raw.fallbackChains)) {
      return fail("fallbackChains must be an object mapping BCP 47 tags to arrays.");
    }
    const entries = Object.entries(raw.fallbackChains);
    if (entries.length > MAX_FALLBACK_ENTRIES) {
      return fail(`fallbackChains exceeds maximum of ${MAX_FALLBACK_ENTRIES} entries.`);
    }
    for (const [locale, chain] of entries) {
      if (!BCP47_RE.test(locale)) {
        return failTag("fallbackChains", locale);
      }
      if (!Array.isArray(chain) || !chain.every((c): c is string => typeof c === "string")) {
        return fail(`fallbackChains['${locale}'] must be an array of BCP 47 strings.`);
      }
      if (chain.length > MAX_SUPPORTED_LOCALES) {
        return fail(
          `fallbackChains['${locale}'] exceeds maximum of ${MAX_SUPPORTED_LOCALES} entries.`,
        );
      }
      for (const target of chain) {
        if (!BCP47_RE.test(target)) {
          return failTag(`fallbackChains['${locale}']`, target, "GAME_L10N_FALLBACK_INVALID");
        }
        if (target === locale) {
          return fail(
            `Self-cycle detected in fallbackChains['${locale}'].`,
            "GAME_L10N_FALLBACK_INVALID",
          );
        }
      }
    }
  }

  if (!isStringRecord(raw.text)) return fail("text section must be an object.");
  const unexpectedText = hasOnlyAllowedKeys(
    raw.text,
    new Set(["format", "dir", "templateFile", "namespaces", "requiredKeys"]),
  );
  if (unexpectedText)
    return fail(`Unexpected property 'text.${unexpectedText}' in ${manifestRel}.`);
  if (raw.text.format !== "po" && raw.text.format !== "json") {
    return fail(`text.format must be 'po' or 'json' (got '${String(raw.text.format)}').`);
  }
  if (typeof raw.text.dir !== "string" || !isSafeRelativePath(raw.text.dir)) {
    return fail(
      `Unsafe or invalid path in text.dir: '${String(raw.text.dir)}'.`,
      "GAME_L10N_UNSAFE_PATH",
    );
  }
  if (raw.text.templateFile !== undefined) {
    if (typeof raw.text.templateFile !== "string" || !isSafeRelativePath(raw.text.templateFile)) {
      return fail(
        `Unsafe or invalid path in text.templateFile: '${String(raw.text.templateFile)}'.`,
        "GAME_L10N_UNSAFE_PATH",
      );
    }
  }
  if (raw.text.namespaces !== undefined) {
    if (
      !Array.isArray(raw.text.namespaces) ||
      raw.text.namespaces.length === 0 ||
      raw.text.namespaces.length > MAX_NAMESPACES ||
      !raw.text.namespaces.every((ns): ns is string => typeof ns === "string")
    ) {
      return fail(
        `text.namespaces must be a non-empty array of up to ${MAX_NAMESPACES} namespace strings.`,
      );
    }
    const seenNs = new Set<string>();
    for (const ns of raw.text.namespaces) {
      if (!NAMESPACE_RE.test(ns) || !isSafeRelativePath(ns)) {
        return fail(
          `Invalid namespace '${ns}' in text.namespaces (use lowercase path like 'common' or 'dialogue/ch01').`,
        );
      }
      if (seenNs.has(ns)) return fail(`Duplicate namespace '${ns}' in text.namespaces.`);
      seenNs.add(ns);
    }
  }
  if (
    raw.text.requiredKeys !== undefined &&
    (!Array.isArray(raw.text.requiredKeys) ||
      !raw.text.requiredKeys.every((k): k is string => typeof k === "string" && k.length > 0))
  ) {
    return fail("text.requiredKeys must be an array of non-empty strings.");
  }

  if (raw.fonts !== undefined) {
    if (!isStringRecord(raw.fonts)) return fail("fonts must be an object.");
    const fontKeys = new Set(["path", "sizeScale", "lineHeightScale", "rtl"]);
    for (const [locale, spec] of Object.entries(raw.fonts)) {
      if (FORBIDDEN_OBJECT_KEYS.has(locale)) {
        return fail(`Forbidden key '${locale}' in fonts.`);
      }
      if (locale !== "default" && !BCP47_RE.test(locale)) {
        return failTag("fonts", locale);
      }
      if (!isStringRecord(spec)) return fail(`fonts['${locale}'] must be an object.`);
      const extraFontKey = hasOnlyAllowedKeys(spec, fontKeys);
      if (extraFontKey) return fail(`Unexpected property 'fonts.${locale}.${extraFontKey}'.`);
      if (typeof spec.path !== "string" || !isSafeRelativePath(spec.path, true)) {
        return fail(`Unsafe font path in fonts['${locale}'].path.`, "GAME_L10N_UNSAFE_PATH");
      }
      if (
        typeof spec.sizeScale !== "number" ||
        !Number.isFinite(spec.sizeScale) ||
        spec.sizeScale <= 0
      ) {
        return fail(`fonts['${locale}'].sizeScale must be a positive number.`);
      }
      if (
        typeof spec.lineHeightScale !== "number" ||
        !Number.isFinite(spec.lineHeightScale) ||
        spec.lineHeightScale <= 0
      ) {
        return fail(`fonts['${locale}'].lineHeightScale must be a positive number.`);
      }
      if (typeof spec.rtl !== "boolean") {
        return fail(`fonts['${locale}'].rtl must be a boolean.`);
      }
    }
  }

  if (raw.media !== undefined) {
    if (!isStringRecord(raw.media)) return fail("media must be an object.");
    const extraMediaKey = hasOnlyAllowedKeys(
      raw.media,
      new Set(["voDir", "subtitleFormat", "subtitleDir", "textureDir", "cuesManifest"]),
    );
    if (extraMediaKey) return fail(`Unexpected property 'media.${extraMediaKey}'.`);
    for (const field of ["voDir", "subtitleDir", "textureDir"] as const) {
      const value = raw.media[field];
      if (typeof value !== "string" || !isSafeRelativePath(value)) {
        return fail(
          `Unsafe or invalid path in media.${field}: '${String(value)}'.`,
          "GAME_L10N_UNSAFE_PATH",
        );
      }
    }
    if (
      raw.media.subtitleFormat !== "vtt" &&
      raw.media.subtitleFormat !== "srt" &&
      raw.media.subtitleFormat !== "json"
    ) {
      return fail("media.subtitleFormat must be 'vtt', 'srt', or 'json'.");
    }
    if (raw.media.cuesManifest !== undefined && raw.media.cuesManifest !== null) {
      if (
        typeof raw.media.cuesManifest !== "string" ||
        !isSafeRelativePath(raw.media.cuesManifest)
      ) {
        return fail(
          `Unsafe or invalid path in media.cuesManifest: '${String(raw.media.cuesManifest)}'.`,
          "GAME_L10N_UNSAFE_PATH",
        );
      }
    }
  }

  if (raw.packs !== undefined) {
    if (!Array.isArray(raw.packs)) return fail("packs must be an array.");
    const packKeys = new Set(["id", "locales", "kind", "prefixes", "approxBytes", "godotPck"]);
    const seenPackIds = new Set<string>();
    for (const pack of raw.packs) {
      if (!isStringRecord(pack)) return fail("Each entry in packs must be an object.");
      const extraPackKey = hasOnlyAllowedKeys(pack, packKeys);
      if (extraPackKey) return fail(`Unexpected property '${extraPackKey}' in packs entry.`);
      if (typeof pack.id !== "string" || !PACK_ID_RE.test(pack.id)) {
        return fail(`Invalid pack id '${String(pack.id)}'.`);
      }
      if (seenPackIds.has(pack.id)) {
        return fail(`Duplicate pack id '${pack.id}' in packs.`);
      }
      seenPackIds.add(pack.id);
      if (
        !Array.isArray(pack.locales) ||
        pack.locales.length === 0 ||
        !pack.locales.every((l): l is string => typeof l === "string")
      ) {
        return fail(`packs['${pack.id}'].locales must be a non-empty array of BCP 47 tags.`);
      }
      for (const packLocale of pack.locales) {
        if (!BCP47_RE.test(packLocale)) {
          return failTag(`packs['${pack.id}'].locales`, packLocale);
        }
      }
      if (
        pack.kind !== "vo" &&
        pack.kind !== "video" &&
        pack.kind !== "textures" &&
        pack.kind !== "fonts" &&
        pack.kind !== "bundle"
      ) {
        return fail(`Invalid pack kind '${String(pack.kind)}' in packs['${pack.id}'].`);
      }
      if (
        !Array.isArray(pack.prefixes) ||
        pack.prefixes.length === 0 ||
        !pack.prefixes.every((p): p is string => typeof p === "string" && isSafeRelativePath(p))
      ) {
        return fail(`Unsafe or invalid prefixes in packs['${pack.id}'].`, "GAME_L10N_UNSAFE_PATH");
      }
      if (
        pack.approxBytes !== undefined &&
        (typeof pack.approxBytes !== "number" ||
          !Number.isInteger(pack.approxBytes) ||
          pack.approxBytes < 0)
      ) {
        return fail(`packs['${pack.id}'].approxBytes must be a non-negative integer.`);
      }
      if (
        pack.godotPck !== undefined &&
        (typeof pack.godotPck !== "string" || !isSafeRelativePath(pack.godotPck))
      ) {
        return fail(`Unsafe godotPck path in packs['${pack.id}'].`, "GAME_L10N_UNSAFE_PATH");
      }
    }
  }

  return { manifest: raw as unknown as L10nManifest, keyPattern };
}

function checkFallbackCycles(
  manifest: L10nManifest,
  manifestRel: string,
  diagnostics: StructureDiagnostic[],
): void {
  const chains = manifest.fallbackChains;
  if (!chains) return;

  // Iterative DFS avoids stack overflow and ensures nodes exit active state cleanly.
  const state = new Map<string, 1 | 2>();
  const reported = new Set<string>();

  for (const start of Object.keys(chains)) {
    if (state.get(start)) continue;
    const stack: Array<{ node: string; idx: number }> = [{ node: start, idx: 0 }];
    const activeSet = new Set<string>([start]);
    state.set(start, 1);

    while (stack.length > 0) {
      const frame = stack[stack.length - 1]!;
      const neighbors = Object.hasOwn(chains, frame.node) ? (chains[frame.node] ?? []) : [];
      if (frame.idx >= neighbors.length) {
        state.set(frame.node, 2);
        activeSet.delete(frame.node);
        stack.pop();
        continue;
      }
      const next = neighbors[frame.idx]!;
      frame.idx += 1;
      if (activeSet.has(next)) {
        const cycleKey = `${frame.node}->${next}`;
        if (!reported.has(cycleKey)) {
          reported.add(cycleKey);
          const trail = stack.map((f) => f.node);
          const startIdx = trail.indexOf(next);
          pushDiag(
            diagnostics,
            "GAME_L10N_FALLBACK_INVALID",
            "error",
            "game-l10n-no-fallback-cycle",
            manifestRel,
            `Fallback cycle detected: ${[...trail.slice(startIdx >= 0 ? startIdx : 0), next].join(" -> ")}.`,
            "Remove circular entries from 'fallbackChains' in l10n.json.",
          );
        }
        continue;
      }
      if (!state.get(next) && Object.hasOwn(chains, next)) {
        state.set(next, 1);
        activeSet.add(next);
        stack.push({ node: next, idx: 0 });
      }
    }
  }
}

function resolveCatalogPath(
  root: string,
  dirRel: string,
  locale: string,
  format: "po" | "json",
): { rel: string; full: string } {
  const ext = format === "po" ? ".po" : ".json";
  const rel = path.posix.join(dirRel, `${locale}${ext}`);
  return { rel, full: path.join(root, rel) };
}

function loadJsonCatalog(
  root: string,
  relPath: string,
  diagnostics: StructureDiagnostic[],
): CatalogLoadResult {
  const res = readTextChecked(root, relPath);
  if (res.kind === "symlink") {
    pushSymlink(diagnostics, res.segment);
    return { kind: "invalid" };
  }
  if (res.kind === "oversized") {
    pushOversized(diagnostics, relPath, res.size);
    return { kind: "invalid" };
  }
  if (res.kind !== "ok") return { kind: "missing" };

  let parsed: unknown;
  try {
    parsed = JSON.parse(res.text);
  } catch {
    pushDiag(
      diagnostics,
      "GAME_L10N_MANIFEST_INVALID",
      "error",
      "game-l10n-catalog-valid",
      relPath,
      `Invalid JSON syntax in locale catalog '${relPath}'.`,
      "Fix JSON syntax errors in the locale catalog.",
    );
    return { kind: "invalid" };
  }
  if (!isStringRecord(parsed)) {
    pushDiag(
      diagnostics,
      "GAME_L10N_MANIFEST_INVALID",
      "error",
      "game-l10n-catalog-valid",
      relPath,
      `Locale catalog '${relPath}' must be a JSON object.`,
      "Store translation keys as a flat JSON object mapping keys to strings or plural objects.",
    );
    return { kind: "invalid" };
  }

  const rawIds = new Set<string>();
  const keys = new Set<string>();
  const translated = new Set<string>();
  for (const [k, v] of Object.entries(parsed)) {
    if (FORBIDDEN_OBJECT_KEYS.has(k)) {
      pushDiag(
        diagnostics,
        "GAME_L10N_MANIFEST_INVALID",
        "error",
        "game-l10n-catalog-valid",
        relPath,
        `Forbidden key '${k}' in locale catalog '${relPath}'.`,
        "Remove prototype-polluting keys ('__proto__', 'constructor', 'prototype') from locale catalogs.",
      );
      return { kind: "invalid" };
    }
    rawIds.add(k);
    keys.add(k);
    if (typeof v === "string") {
      if (v.trim().length > 0) translated.add(k);
    } else if (isStringRecord(v)) {
      const other = v.other;
      const allValid = Object.values(v).every(
        (form) => typeof form === "string" && form.trim().length > 0,
      );
      if (typeof other === "string" && other.trim().length > 0 && allValid) {
        translated.add(k);
      }
    }
  }
  return {
    kind: "ok",
    catalog: { rawIds, keys, translated, fuzzy: new Set<string>() },
    bytes: res.bytes,
  };
}

function loadPoCatalog(
  root: string,
  relPath: string,
  diagnostics: StructureDiagnostic[],
): CatalogLoadResult {
  const res = readTextChecked(root, relPath);
  if (res.kind === "symlink") {
    pushSymlink(diagnostics, res.segment);
    return { kind: "invalid" };
  }
  if (res.kind === "oversized") {
    pushOversized(diagnostics, relPath, res.size);
    return { kind: "invalid" };
  }
  if (res.kind !== "ok") return { kind: "missing" };

  const entries = parseGettextPo(res.text);
  const rawIds = new Set<string>();
  const keys = new Set<string>();
  const translated = new Set<string>();
  const fuzzy = new Set<string>();
  for (const entry of entries) {
    const key = canonicalPoKey(entry);
    const fullKey = entry.context
      ? `${entry.context.replace(/\//g, ".")}.${entry.msgid}`
      : entry.msgid;
    rawIds.add(fullKey);
    keys.add(key);
    if (entry.translated) translated.add(key);
    if (entry.fuzzy) fuzzy.add(key);
  }
  return { kind: "ok", catalog: { rawIds, keys, translated, fuzzy }, bytes: res.bytes };
}

type CatalogBudget = {
  bytes: number;
  files: number;
};

function readExactCaseEntry(
  dirAbs: string,
  expectedName: string,
):
  | { status: "exact"; entry: fs.Dirent }
  | { status: "mismatch"; actualName: string }
  | { status: "missing" } {
  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(dirAbs, { withFileTypes: true });
  } catch {
    return { status: "missing" };
  }
  const exact = entries.find((e) => e.name === expectedName);
  if (exact) return { status: "exact", entry: exact };
  const lower = expectedName.toLowerCase();
  const ci = entries.find((e) => e.name.toLowerCase() === lower);
  if (ci) return { status: "mismatch", actualName: ci.name };
  return { status: "missing" };
}

function checkExactSegmentChain(
  root: string,
  baseDirRel: string,
  segments: readonly string[],
  diagnostics: StructureDiagnostic[],
): { status: "exact" } | { status: "missing" } | { status: "invalid" } {
  let curRel = baseDirRel;
  for (const seg of segments) {
    const curAbs = path.join(root, curRel);
    const res = readExactCaseEntry(curAbs, seg);
    if (res.status === "missing") return { status: "missing" };
    if (res.status === "mismatch") {
      const actualRel = path.posix.join(curRel, res.actualName);
      pushDiag(
        diagnostics,
        "GAME_L10N_LOCALE_TAG_CASE",
        "error",
        "game-l10n-lowercase-bcp47",
        actualRel,
        `Non-canonical casing '${res.actualName}' (expected '${seg}').`,
        `Rename '${actualRel}' to match '${path.posix.join(curRel, seg)}' exactly.`,
      );
      return { status: "invalid" };
    }
    const segRel = path.posix.join(curRel, res.entry.name);
    if (res.entry.isSymbolicLink()) {
      pushSymlink(diagnostics, segRel);
      return { status: "invalid" };
    }
    curRel = segRel;
  }
  return { status: "exact" };
}

function loadJsonNamespaceCatalog(
  root: string,
  dirRel: string,
  locale: string,
  namespaces: readonly string[],
  diagnostics: StructureDiagnostic[],
  isDefault: boolean,
  budget: CatalogBudget,
): CatalogLoadResult {
  const dirAbs = path.join(root, dirRel);
  const localeCheck = readExactCaseEntry(dirAbs, locale);
  if (localeCheck.status === "missing") return { kind: "missing" };
  if (localeCheck.status === "mismatch") {
    const actualRel = path.posix.join(dirRel, localeCheck.actualName);
    pushDiag(
      diagnostics,
      "GAME_L10N_LOCALE_TAG_CASE",
      "error",
      "game-l10n-lowercase-bcp47",
      actualRel,
      `Non-canonical locale directory '${localeCheck.actualName}'; rename to lowercase hyphenated '${locale}'.`,
      `Rename '${actualRel}/' to '${path.posix.join(dirRel, locale)}/'.`,
    );
    return { kind: "invalid" };
  }
  const localeDirRel = path.posix.join(dirRel, locale);
  if (localeCheck.entry.isSymbolicLink()) {
    pushSymlink(diagnostics, localeDirRel);
    return { kind: "invalid" };
  }
  const localeDirAbs = path.join(root, localeDirRel);
  if (!localeCheck.entry.isDirectory()) return { kind: "missing" };

  // Flag any symlink directly inside locales/<locale>/ upfront.
  try {
    const topEntries = fs.readdirSync(localeDirAbs, { withFileTypes: true });
    topEntries.sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of topEntries) {
      if (entry.isSymbolicLink()) {
        pushSymlink(diagnostics, path.posix.join(localeDirRel, entry.name));
        return { kind: "invalid" };
      }
    }
  } catch {
    return { kind: "missing" };
  }

  const rawIds = new Set<string>();
  const keys = new Set<string>();
  const translated = new Set<string>();
  const loadedFiles = new Set<string>();
  let totalBytes = 0;
  let loadedCount = 0;
  const missingNamespaces: string[] = [];

  const mergeNsFile = (nsDot: string, fileRel: string): boolean => {
    if (loadedFiles.has(fileRel)) return true;
    if (budget.files >= MAX_CATALOG_FILES || budget.bytes >= MAX_TOTAL_CATALOG_BYTES) {
      pushTruncated(
        diagnostics,
        fileRel,
        `Localization catalog scan truncated (budget: ${MAX_CATALOG_FILES} files / ${MAX_TOTAL_CATALOG_BYTES} bytes).`,
      );
      return false;
    }
    const load = loadJsonCatalog(root, fileRel, diagnostics);
    if (load.kind === "invalid") return false;
    if (load.kind === "missing") return true;
    loadedFiles.add(fileRel);
    budget.files += 1;
    budget.bytes += load.bytes;
    if (budget.bytes > MAX_TOTAL_CATALOG_BYTES) {
      pushTruncated(
        diagnostics,
        fileRel,
        `Localization catalog scan truncated after exceeding ${MAX_TOTAL_CATALOG_BYTES} total bytes.`,
      );
      return false;
    }
    totalBytes += load.bytes;
    loadedCount += 1;
    const prefix = `${nsDot}.`;
    for (const k of load.catalog.rawIds) {
      const fullKey = k.startsWith(prefix) ? k : `${prefix}${k}`;
      rawIds.add(fullKey);
      keys.add(fullKey);
      if (load.catalog.translated.has(k)) translated.add(fullKey);
      else translated.delete(fullKey);
    }
    return true;
  };

  for (const ns of namespaces) {
    const nsDot = ns.replace(/\//g, ".");
    const nsSegments = ns.split("/");
    const fileSegments = [...nsSegments.slice(0, -1), `${nsSegments[nsSegments.length - 1]}.json`];
    const nsFileRel = path.posix.join(localeDirRel, `${ns}.json`);
    let nsLoadedFile = false;
    let nsLoadedShard = false;

    const fileCase = checkExactSegmentChain(root, localeDirRel, fileSegments, diagnostics);
    if (fileCase.status === "invalid") return { kind: "invalid" };
    if (fileCase.status === "exact") {
      const fileStat = lstatOrUndefined(path.join(root, nsFileRel));
      if (fileStat?.isSymbolicLink()) {
        pushSymlink(diagnostics, nsFileRel);
        return { kind: "invalid" };
      }
      if (fileStat?.isFile()) {
        if (!mergeNsFile(nsDot, nsFileRel)) return { kind: "invalid" };
        nsLoadedFile = true;
      }
    }

    // Optional shard directory on demand (e.g. locales/en-us/dialogue/ch01.json).
    const shardDirRel = path.posix.join(localeDirRel, ns);
    const shardCase = checkExactSegmentChain(root, localeDirRel, nsSegments, diagnostics);
    if (shardCase.status === "invalid") return { kind: "invalid" };
    if (shardCase.status === "exact") {
      const shardDirAbs = path.join(root, shardDirRel);
      if (lstatOrUndefined(shardDirAbs)?.isDirectory()) {
        let shardEntries: fs.Dirent[];
        try {
          shardEntries = fs.readdirSync(shardDirAbs, { withFileTypes: true });
        } catch {
          continue;
        }
        if (shardEntries.length > MAX_SHARD_FILES_PER_NS) {
          pushTruncated(
            diagnostics,
            shardDirRel,
            `Shard directory '${shardDirRel}' exceeds maximum of ${MAX_SHARD_FILES_PER_NS} entries.`,
          );
          return { kind: "invalid" };
        }
        shardEntries.sort((a, b) => a.name.localeCompare(b.name));
        for (const entry of shardEntries) {
          const shardRel = path.posix.join(shardDirRel, entry.name);
          if (entry.isSymbolicLink()) {
            pushSymlink(diagnostics, shardRel);
            return { kind: "invalid" };
          }
          if (!entry.isFile()) continue;
          if (!entry.name.toLowerCase().endsWith(".json")) continue;
          const shardName = entry.name.slice(0, -".json".length);
          if (
            !entry.name.endsWith(".json") ||
            shardName.length === 0 ||
            !SHARD_NAME_RE.test(shardName)
          ) {
            pushDiag(
              diagnostics,
              "GAME_L10N_LOCALE_TAG_CASE",
              "error",
              "game-l10n-lowercase-bcp47",
              shardRel,
              `Non-canonical shard filename '${entry.name}'; use lowercase alphanumeric/underscore stem with '.json' extension.`,
              `Rename '${shardRel}' to lowercase (e.g. '${shardName.toLowerCase().replace(/[^a-z0-9_]/g, "_") || "part"}.json').`,
            );
            continue;
          }
          if (!mergeNsFile(`${nsDot}.${shardName}`, shardRel)) return { kind: "invalid" };
          nsLoadedShard = true;
        }
      }
    }

    if (!nsLoadedFile && !nsLoadedShard) {
      missingNamespaces.push(nsFileRel);
    }
  }

  if (missingNamespaces.length > 0 && loadedCount > 0) {
    pushDiag(
      diagnostics,
      isDefault ? "GAME_L10N_DEFAULT_KEY_MISSING" : "GAME_L10N_LOCALE_KEY_MISSING",
      isDefault ? "error" : "warn",
      isDefault ? "game-l10n-default-locale-complete" : "game-l10n-secondary-locale-parity",
      localeDirRel,
      `Locale '${locale}' is missing namespace file(s): ${formatKeyList(missingNamespaces)}.`,
      `Create the missing namespace JSON file(s) under '${localeDirRel}/'.`,
    );
  }

  if (loadedCount === 0) return { kind: "missing" };
  return {
    kind: "ok",
    catalog: { rawIds, keys, translated, fuzzy: new Set<string>() },
    bytes: totalBytes,
  };
}

function collectDeclaredLocaleTags(manifest: L10nManifest): Set<string> {
  const tags = new Set<string>();
  tags.add(manifest.defaultLocale.toLowerCase());
  for (const loc of manifest.supportedLocales) tags.add(loc.toLowerCase());
  if (manifest.fallbackChains) {
    for (const [k, targets] of Object.entries(manifest.fallbackChains)) {
      tags.add(k.toLowerCase());
      for (const t of targets) tags.add(t.toLowerCase());
    }
  }
  return tags;
}

function checkLocaleFilenamesCase(
  root: string,
  dirRel: string,
  format: "po" | "json",
  manifest: L10nManifest,
  diagnostics: StructureDiagnostic[],
  dirsOnly = false,
): void {
  const dirAbs = path.join(root, dirRel);
  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(dirAbs, { withFileTypes: true });
  } catch {
    return;
  }
  entries.sort((a, b) => a.name.localeCompare(b.name));
  const ext = format === "po" ? ".po" : ".json";
  const declaredLocales = collectDeclaredLocaleTags(manifest);
  const cuesRel = manifest.media?.cuesManifest;
  const cuesBasename =
    typeof cuesRel === "string" && path.posix.dirname(cuesRel) === dirRel
      ? path.posix.basename(cuesRel)
      : null;

  const isNonCanonicalLocaleTag = (rawName: string): boolean => {
    if (BCP47_RE.test(rawName)) return false;
    const normalized = rawName.toLowerCase().replace(/_/g, "-");
    return declaredLocales.has(normalized) || BCP47_REGION_OR_SCRIPT_LOOSE_RE.test(rawName);
  };

  for (const entry of entries) {
    const entryRel = path.posix.join(dirRel, entry.name);
    if (entry.isSymbolicLink()) {
      pushSymlink(diagnostics, entryRel);
      continue;
    }
    if (!dirsOnly && entry.isFile()) {
      const lowerName = entry.name.toLowerCase();
      if (!lowerName.endsWith(ext)) continue;
      if (RESERVED_LOCALE_FILES.has(lowerName) || entry.name === cuesBasename) continue;
      const stem = entry.name.slice(0, -ext.length);
      const actualExt = entry.name.slice(-ext.length);
      if (isNonCanonicalLocaleTag(stem) || (BCP47_RE.test(stem) && actualExt !== ext)) {
        const canonical = `${stem.toLowerCase().replace(/_/g, "-")}${ext}`;
        pushDiag(
          diagnostics,
          "GAME_L10N_LOCALE_TAG_CASE",
          "error",
          "game-l10n-lowercase-bcp47",
          entryRel,
          `Non-canonical locale filename '${entry.name}'; rename to lowercase hyphenated '${canonical}'.`,
          `Rename '${entry.name}' to '${canonical}'.`,
        );
      }
    } else if (entry.isDirectory() && !RESERVED_LOCALE_DIRS.has(entry.name.toLowerCase())) {
      if (isNonCanonicalLocaleTag(entry.name)) {
        const canonical = entry.name.toLowerCase().replace(/_/g, "-");
        pushDiag(
          diagnostics,
          "GAME_L10N_LOCALE_TAG_CASE",
          "error",
          "game-l10n-lowercase-bcp47",
          entryRel,
          `Non-canonical locale directory '${entry.name}'; rename to lowercase hyphenated '${canonical}'.`,
          `Rename '${entry.name}/' to '${canonical}/'.`,
        );
      }
    }
  }
}

function normalizeRequiredKey(key: string, format: "po" | "json"): string {
  if (format !== "po" || key.includes("\u0004")) return key;
  const colonIdx = key.indexOf(":");
  if (colonIdx > 0 && colonIdx < key.length - 1) {
    return `${key.slice(0, colonIdx)}\u0004${key.slice(colonIdx + 1)}`;
  }
  return key;
}

function formatDisplayKey(key: string): string {
  const sepIdx = key.indexOf("\u0004");
  if (sepIdx < 0) return key;
  return `${key.slice(0, sepIdx)}:${key.slice(sepIdx + 1)}`;
}

function checkCatalogs(
  root: string,
  manifest: L10nManifest,
  keyPattern: RegExp,
  diagnostics: StructureDiagnostic[],
): void {
  const dirSymlink = hasSymlinkSegment(root, manifest.text.dir);
  if (dirSymlink) {
    pushSymlink(diagnostics, dirSymlink);
    return;
  }
  const dirAbs = path.join(root, manifest.text.dir);
  if (!isSafeDirectoryInsideRoot(root, dirAbs)) {
    pushDiag(
      diagnostics,
      "GAME_L10N_UNSAFE_PATH",
      "error",
      "game-l10n-safe-paths",
      manifest.text.dir,
      `Locale directory '${manifest.text.dir}' escapes project root or is missing.`,
      "Ensure text.dir points to a real directory inside the project root.",
    );
    return;
  }

  checkLocaleFilenamesCase(root, manifest.text.dir, manifest.text.format, manifest, diagnostics);

  if (manifest.media) {
    for (const mediaDir of [
      manifest.media.voDir,
      manifest.media.subtitleDir,
      manifest.media.textureDir,
    ]) {
      const mediaSymlink = hasSymlinkSegment(root, mediaDir);
      if (mediaSymlink) {
        pushSymlink(diagnostics, mediaSymlink);
        continue;
      }
      const absMedia = path.join(root, mediaDir);
      if (lstatOrUndefined(absMedia)?.isDirectory() && isSafeDirectoryInsideRoot(root, absMedia)) {
        checkLocaleFilenamesCase(root, mediaDir, manifest.text.format, manifest, diagnostics, true);
      }
    }
  }

  const budget: CatalogBudget = { bytes: 0, files: 0 };
  const requiredKeys = manifest.text.requiredKeys ?? [];
  const potKeys = new Set<string>();

  if (manifest.text.format === "po" && manifest.text.templateFile) {
    const potRes = readTextChecked(root, manifest.text.templateFile);
    if (potRes.kind === "symlink") {
      pushSymlink(diagnostics, potRes.segment);
    } else if (potRes.kind === "oversized") {
      pushOversized(diagnostics, manifest.text.templateFile, potRes.size);
    } else if (potRes.kind === "missing") {
      pushDiag(
        diagnostics,
        "GAME_L10N_MANIFEST_INVALID",
        "error",
        "game-l10n-template-present",
        manifest.text.templateFile,
        `Declared gettext template '${manifest.text.templateFile}' is missing.`,
        "Create the declared .pot file or remove text.templateFile from l10n.json.",
      );
    } else {
      budget.bytes += potRes.bytes;
      budget.files += 1;
      for (const entry of parseGettextPo(potRes.text)) {
        potKeys.add(canonicalPoKey(entry));
      }
    }
  }

  const useJsonNamespaces =
    manifest.text.format === "json" &&
    Array.isArray(manifest.text.namespaces) &&
    manifest.text.namespaces.length > 0;

  const defaultTarget = useJsonNamespaces
    ? {
        rel: path.posix.join(manifest.text.dir, manifest.defaultLocale),
        full: path.join(root, manifest.text.dir, manifest.defaultLocale),
      }
    : resolveCatalogPath(root, manifest.text.dir, manifest.defaultLocale, manifest.text.format);
  const defaultLoad = useJsonNamespaces
    ? loadJsonNamespaceCatalog(
        root,
        manifest.text.dir,
        manifest.defaultLocale,
        manifest.text.namespaces!,
        diagnostics,
        true,
        budget,
      )
    : manifest.text.format === "po"
      ? loadPoCatalog(root, defaultTarget.rel, diagnostics)
      : loadJsonCatalog(root, defaultTarget.rel, diagnostics);

  if (defaultLoad.kind === "invalid") return;
  if (defaultLoad.kind === "missing") {
    pushDiag(
      diagnostics,
      "GAME_L10N_DEFAULT_KEY_MISSING",
      "error",
      "game-l10n-default-locale-complete",
      defaultTarget.rel,
      `Default locale catalog '${defaultTarget.rel}' is missing or unreadable.`,
      `Create '${defaultTarget.rel}' with all required translation keys.`,
    );
    return;
  }

  if (!useJsonNamespaces) {
    budget.bytes += defaultLoad.bytes;
    budget.files += 1;
  }
  const defaultCatalog = defaultLoad.catalog;
  const missingDefaultSet = new Set<string>();
  for (const reqKey of requiredKeys) {
    const normalized = normalizeRequiredKey(reqKey, manifest.text.format);
    if (defaultCatalog.translated.has(reqKey) || defaultCatalog.translated.has(normalized)) {
      continue;
    }
    missingDefaultSet.add(normalized);
  }
  for (const pKey of potKeys) {
    if (!defaultCatalog.translated.has(pKey)) {
      missingDefaultSet.add(pKey);
    }
  }
  const missingDefault = [...missingDefaultSet].map(formatDisplayKey).sort();
  if (missingDefault.length > 0) {
    pushDiag(
      diagnostics,
      "GAME_L10N_DEFAULT_KEY_MISSING",
      "error",
      "game-l10n-default-locale-complete",
      defaultTarget.rel,
      `Default locale '${manifest.defaultLocale}' is missing or has empty values for required key(s): ${formatKeyList(missingDefault)}.`,
      `Add non-empty translations for missing key(s) in '${defaultTarget.rel}'.`,
    );
  }

  const badKeys = [...defaultCatalog.rawIds].filter((k) => !keyPattern.test(k)).sort();
  if (badKeys.length > 0) {
    pushDiag(
      diagnostics,
      "GAME_L10N_KEY_FORMAT",
      "warn",
      "game-l10n-key-format",
      defaultTarget.rel,
      `Key(s) do not match namespace pattern ${keyPattern}: ${formatKeyList(badKeys)}.`,
      "Use dot-separated lowercase namespace keys (e.g. 'ui.menu.play', 'hud.score').",
    );
  }

  const baselineKeys =
    manifest.text.format === "po" && potKeys.size > 0
      ? [...potKeys].sort()
      : [...defaultCatalog.translated].sort();

  for (const locale of manifest.supportedLocales) {
    if (locale === manifest.defaultLocale) continue;
    if (budget.bytes >= MAX_TOTAL_CATALOG_BYTES || budget.files >= MAX_CATALOG_FILES) {
      pushTruncated(
        diagnostics,
        manifest.text.dir,
        `Localization catalog scan truncated (budget: ${MAX_CATALOG_FILES} files / ${MAX_TOTAL_CATALOG_BYTES} bytes).`,
      );
      return;
    }

    const target = useJsonNamespaces
      ? {
          rel: path.posix.join(manifest.text.dir, locale),
          full: path.join(root, manifest.text.dir, locale),
        }
      : resolveCatalogPath(root, manifest.text.dir, locale, manifest.text.format);
    const load = useJsonNamespaces
      ? loadJsonNamespaceCatalog(
          root,
          manifest.text.dir,
          locale,
          manifest.text.namespaces!,
          diagnostics,
          false,
          budget,
        )
      : manifest.text.format === "po"
        ? loadPoCatalog(root, target.rel, diagnostics)
        : loadJsonCatalog(root, target.rel, diagnostics);

    if (load.kind === "invalid") continue;
    if (load.kind === "missing") {
      pushDiag(
        diagnostics,
        "GAME_L10N_LOCALE_KEY_MISSING",
        "warn",
        "game-l10n-secondary-locale-parity",
        target.rel,
        `Secondary locale catalog '${target.rel}' is missing; runtime will fall back to '${manifest.defaultLocale}'.`,
        `Add '${target.rel}' to translate keys for '${locale}'.`,
      );
      continue;
    }

    if (!useJsonNamespaces) {
      budget.bytes += load.bytes;
      budget.files += 1;
    }
    const catalog = load.catalog;
    const missing = baselineKeys.filter((k) => !catalog.translated.has(k)).map(formatDisplayKey);
    if (missing.length > 0) {
      pushDiag(
        diagnostics,
        "GAME_L10N_LOCALE_KEY_MISSING",
        "warn",
        "game-l10n-secondary-locale-parity",
        target.rel,
        `Locale '${locale}' is missing or has empty translation(s) for: ${formatKeyList(missing)}.`,
        `Fill missing translations in '${target.rel}'.`,
      );
    }
    if (catalog.fuzzy.size > 0) {
      pushDiag(
        diagnostics,
        "GAME_L10N_LOCALE_KEY_MISSING",
        "warn",
        "game-l10n-secondary-locale-parity",
        target.rel,
        `Locale '${locale}' contains fuzzy translation(s) requiring review: ${formatKeyList([...catalog.fuzzy].map(formatDisplayKey).sort())}.`,
        "Review and remove '#, fuzzy' markers once verified.",
      );
    }
  }
}

function checkOptionalCuesManifest(
  root: string,
  manifest: L10nManifest,
  diagnostics: StructureDiagnostic[],
): void {
  const cuesRel = manifest.media?.cuesManifest;
  if (!cuesRel || !manifest.media) return;
  const cuesRes = readTextChecked(root, cuesRel);
  if (cuesRes.kind === "symlink") {
    pushSymlink(diagnostics, cuesRes.segment);
    return;
  }
  if (cuesRes.kind === "oversized") {
    pushOversized(diagnostics, cuesRel, cuesRes.size);
    return;
  }
  if (cuesRes.kind === "missing") {
    pushDiag(
      diagnostics,
      "GAME_L10N_MANIFEST_INVALID",
      "error",
      "game-l10n-cues-valid",
      cuesRel,
      `Declared cues manifest '${cuesRel}' is missing.`,
      "Create the declared cues manifest or set media.cuesManifest to null in l10n.json.",
    );
    return;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(cuesRes.text);
  } catch {
    pushDiag(
      diagnostics,
      "GAME_L10N_MANIFEST_INVALID",
      "error",
      "game-l10n-cues-valid",
      cuesRel,
      `Invalid JSON syntax in cues manifest '${cuesRel}'.`,
      "Fix JSON syntax errors in the cues manifest.",
    );
    return;
  }
  if (!Array.isArray(parsed)) {
    pushDiag(
      diagnostics,
      "GAME_L10N_MANIFEST_INVALID",
      "error",
      "game-l10n-cues-valid",
      cuesRel,
      `Cues manifest '${cuesRel}' must be a JSON array.`,
      "Store cue entries as an array of { id, vo?, subtitle? } objects.",
    );
    return;
  }
  if (parsed.length > MAX_CUES) {
    pushTruncated(
      diagnostics,
      cuesRel,
      `Cues manifest '${cuesRel}' exceeds maximum of ${MAX_CUES} cues.`,
    );
    return;
  }

  for (const baseDir of [manifest.media.voDir, manifest.media.subtitleDir]) {
    const baseSymlink = hasSymlinkSegment(root, baseDir);
    if (baseSymlink) {
      pushSymlink(diagnostics, baseSymlink);
      return;
    }
    const absBase = path.join(root, baseDir);
    if (lstatOrUndefined(absBase) && !isSafeDirectoryInsideRoot(root, absBase)) {
      pushDiag(
        diagnostics,
        "GAME_L10N_UNSAFE_PATH",
        "error",
        "game-l10n-safe-paths",
        baseDir,
        `Media directory '${baseDir}' escapes project root.`,
        "Point media directories strictly inside the project root.",
      );
      return;
    }
  }

  let mediaChecks = 0;
  for (const item of parsed) {
    if (!isStringRecord(item)) continue;
    const id = typeof item.id === "string" ? item.id : "unknown";
    for (const [field, baseDir] of [
      ["vo", manifest.media.voDir],
      ["subtitle", manifest.media.subtitleDir],
    ] as const) {
      const relMedia = item[field];
      if (typeof relMedia !== "string" || relMedia.length === 0) continue;
      if (!isSafeRelativePath(relMedia)) {
        pushDiag(
          diagnostics,
          "GAME_L10N_UNSAFE_PATH",
          "error",
          "game-l10n-safe-paths",
          cuesRel,
          `Unsafe ${field} path '${relMedia}' for cue '${id}'.`,
          "Use relative paths inside the configured media directory without '..'.",
        );
        continue;
      }
      for (const locale of manifest.supportedLocales) {
        if (mediaChecks >= MAX_MEDIA_CHECKS) {
          pushTruncated(
            diagnostics,
            cuesRel,
            `Localization media override scan truncated after ${MAX_MEDIA_CHECKS} checks.`,
          );
          return;
        }
        mediaChecks += 1;

        const localizedRel = path.posix.join(baseDir, locale, relMedia);
        const symlinkSeg = hasSymlinkSegment(root, localizedRel);
        if (symlinkSeg) {
          pushSymlink(diagnostics, symlinkSeg);
          continue;
        }
        const found = lstatOrUndefined(path.join(root, localizedRel))?.isFile() ?? false;
        if (!found) {
          pushDiag(
            diagnostics,
            "GAME_L10N_MEDIA_OVERRIDE_MISSING",
            "warn",
            "game-l10n-media-override",
            localizedRel,
            `Missing optional ${field} override for cue '${id}' and locale '${locale}'.`,
            `Add '${localizedRel}' or rely on fallback locale / subtitle-only playback.`,
          );
        }
      }
    }
  }
}

function extractGodotTranslationRemapsBody(projectGodot: string): string | null {
  const startMatch = /^\s*locale\/translation_remaps\s*=\s*\{/m.exec(projectGodot);
  if (!startMatch) return null;
  const bodyStart = startMatch.index + startMatch[0].length;
  let depth = 1;
  let inString = false;
  for (let i = bodyStart; i < projectGodot.length; i += 1) {
    const ch = projectGodot[i]!;
    if (inString) {
      if (ch === "\\") {
        i += 1;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }
    if (ch === '"') {
      inString = true;
    } else if (ch === "{") {
      depth += 1;
    } else if (ch === "}") {
      depth -= 1;
      if (depth === 0) return projectGodot.slice(bodyStart, i);
    }
  }
  return projectGodot.slice(bodyStart);
}

function checkGodotAudioRemapFootgun(
  root: string,
  manifest: L10nManifest,
  diagnostics: StructureDiagnostic[],
): void {
  if (!manifest.separateAudioLocale) return;
  const res = readTextChecked(root, "game/project.godot");
  if (res.kind !== "ok") return;
  const body = extractGodotTranslationRemapsBody(res.text);
  if (!body) return;
  if (AUDIO_EXT_RE.test(body)) {
    pushDiag(
      diagnostics,
      "GAME_L10N_GODOT_VO_REMAP",
      "warn",
      "godot-no-vo-translation-remap",
      "game/project.godot",
      "Godot 'locale/translation_remaps' references audio file(s) while 'separateAudioLocale' is true; ResourceLoader remaps always follow textLocale.",
      "Remove audio files from 'translation_remaps' and resolve VO via L10n.resolve_vo_path() using audio_locale instead.",
    );
  }
}

export function analyzeGameLocalization(
  root: string,
  templateId: string,
  diagnostics: StructureDiagnostic[],
): void {
  checkSingleGitattributesFile(root, ".gitattributes", diagnostics);

  const isGodot = templateId === "godot";
  const localesDirRel = isGodot ? "game/locales" : "locales";
  const localesSymlink = hasSymlinkSegment(root, localesDirRel);
  if (localesSymlink) {
    pushSymlink(diagnostics, localesSymlink);
    return;
  }

  if (isGodot) {
    checkSingleGitattributesFile(root, "game/.gitattributes", diagnostics);
  }
  checkSingleGitattributesFile(root, `${localesDirRel}/.gitattributes`, diagnostics);

  const manifestRel = `${localesDirRel}/l10n.json`;
  const localesDirExists = lstatOrUndefined(path.join(root, localesDirRel))?.isDirectory() ?? false;
  const manifestRes = readTextChecked(root, manifestRel);

  if (manifestRes.kind === "symlink") {
    pushSymlink(diagnostics, manifestRes.segment);
    return;
  }
  if (manifestRes.kind === "oversized") {
    pushOversized(diagnostics, manifestRel, manifestRes.size);
    return;
  }
  if (manifestRes.kind === "missing") {
    if (localesDirExists) {
      pushDiag(
        diagnostics,
        "GAME_L10N_MANIFEST_INVALID",
        "error",
        "game-l10n-manifest-valid",
        manifestRel,
        `Directory '${localesDirRel}/' exists but '${manifestRel}' is missing.`,
        `Create '${manifestRel}' matching schema/game-l10n.schema.json.`,
      );
    }
    return;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(manifestRes.text);
  } catch {
    pushDiag(
      diagnostics,
      "GAME_L10N_MANIFEST_INVALID",
      "error",
      "game-l10n-manifest-valid",
      manifestRel,
      `Invalid JSON syntax in '${manifestRel}'.`,
      "Fix JSON syntax errors in l10n.json.",
    );
    return;
  }

  const validated = validateManifest(parsed, manifestRel, diagnostics);
  if (!validated) return;
  const { manifest, keyPattern } = validated;

  if (manifest.text.dir !== localesDirRel) {
    checkSingleGitattributesFile(root, `${manifest.text.dir}/.gitattributes`, diagnostics);
  }
  if (manifest.media?.subtitleDir && manifest.media.subtitleDir !== localesDirRel) {
    checkSingleGitattributesFile(root, `${manifest.media.subtitleDir}/.gitattributes`, diagnostics);
  }

  checkFallbackCycles(manifest, manifestRel, diagnostics);
  checkCatalogs(root, manifest, keyPattern, diagnostics);
  checkOptionalCuesManifest(root, manifest, diagnostics);
  if (isGodot) checkGodotAudioRemapFootgun(root, manifest, diagnostics);
}
