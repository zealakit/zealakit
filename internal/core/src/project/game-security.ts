import fs from "node:fs";
import path from "node:path";

import { sanitizeExcerpt } from "@zealakit/zlk-sdk/security";

import { parseSemver } from "../deps/semver.js";
import { isSafeDirectoryInsideRoot } from "../scaffold/paths.js";
import { lstatOrUndefined, type StructureDiagnostic } from "./check-types.js";
import { stripCStyleComments, stripSourceComments } from "./source-utils.js";

const MAX_GAME_FILE_BYTES = 1024 * 1024;
const MAX_GAME_FILES = 2000;

const GODOT_TOOL_RE = /(?:^|[ \t])@tool\b/m;
const GODOT_TOOL_SINK_RE =
  /\b(?:OS\.(?:execute|execute_with_pipe|create_process|shell_open|kill|get_environment|call\b)|FileAccess\.(?:open|open_encrypted|open_compressed|get_file_as_)|DirAccess\.(?:open|remove_absolute|rename_absolute|make_dir)|HTTPRequest|HTTPClient|StreamPeerTCP|TCPServer|PacketPeerUDP|WebSocketPeer|JavaScriptBridge\.eval|ProjectSettings\.(?:set_setting|save|load_resource_pack)|GDScript\.new|Engine\.get_singleton\s*\(\s*["']OS["']\s*\))/;
const GODOT_INLINE_SCRIPT_RE =
  /\[sub_resource\b[^\]]*type\s*=\s*"GDScript"|^\s*script\/source\s*=/m;
const GODOT_SCRIPT_SOURCE_RE = /^\s*script\/source\s*=\s*("(?:\\.|[^"\\])*")/gm;
const GODOT_PLUGIN_SECTION_RE =
  /^\s*\[\s*editor_plugins\s*\][^\r\n]*\r?\n([\s\S]*?)(?=^\s*\[|(?![\s\S]))/gm;
const GODOT_PLUGIN_ENABLED_RE = /^\s*enabled\s*=\s*(?:PackedStringArray\(([^)]*)\)|\[([^\]]*)\])/m;

const ALLOWED_BLOOM_NATIVE_ENTRIES = new Set(["@bloomengine/engine", "@bloomengine/engine/*"]);
const BLOOM_SUBPATH_IMPORT_RE =
  /(?:\bfrom\s+|\brequire\s*\(\s*|\bimport\s*\(\s*|\bimport\s+)["']@bloomengine\/engine\/([^"']+)["']/g;
const BLOOM_UNAWAITED_LOAD_MODEL_RE = /(?<!\bawait\s+)(?<!\bfunction\s+)\bloadModelAsync\s*\(/;
const LOCALHOST_URL_RE = /https?:\/\/(?:localhost|127\.0\.0\.1):\d+/;
const HARDCODED_SECRET_RE =
  /\b(?:AKIA[0-9A-Z]{16}|gh[pousr]_[A-Za-z0-9_]{36,}|sk-(?:live|proj)-[A-Za-z0-9_-]{20,})\b|-----BEGIN [A-Z ]*PRIVATE KEY-----/;
const BLOOM_LOCKFILES = ["pnpm-lock.yaml", "package-lock.json", "yarn.lock", "bun.lock"] as const;

type ReadResult =
  | { kind: "ok"; text: string }
  | { kind: "missing" }
  | { kind: "symlink" }
  | { kind: "oversized"; size: number };

function readTextChecked(fullPath: string): ReadResult {
  const stat = lstatOrUndefined(fullPath);
  if (!stat) return { kind: "missing" };
  if (stat.isSymbolicLink()) return { kind: "symlink" };
  if (!stat.isFile()) return { kind: "missing" };
  if (stat.size > MAX_GAME_FILE_BYTES) return { kind: "oversized", size: stat.size };
  try {
    return { kind: "ok", text: fs.readFileSync(fullPath, "utf-8") };
  } catch {
    return { kind: "missing" };
  }
}

function pushSymlinkDiagnostic(diagnostics: StructureDiagnostic[], rel: string): void {
  diagnostics.push({
    code: "SEC_GAME_SYMLINK",
    category: "security",
    severity: "error",
    rule: "game-no-symlinks",
    path: rel,
    message: `Symbolic link '${rel}' is not permitted inside game source or config trees.`,
    fixHint: "Replace the symlink with a regular file inside the allowed directory.",
    autoFixable: false,
  });
}

function pushOversizedDiagnostic(
  diagnostics: StructureDiagnostic[],
  rel: string,
  size: number,
): void {
  diagnostics.push({
    code: "SEC_OVERSIZED_OR_BINARY_FILE",
    category: "security",
    severity: "error",
    rule: "game-file-size-limit",
    path: rel,
    message: `File '${rel}' exceeds static security scan limit (${size} > ${MAX_GAME_FILE_BYTES} bytes).`,
    fixHint: "Split or reduce the file below 1 MiB so static security checks can inspect it.",
    autoFixable: false,
  });
}

function pushTruncatedDiagnostic(diagnostics: StructureDiagnostic[], rel: string): void {
  diagnostics.push({
    code: "SEC_SCAN_TRUNCATED",
    category: "security",
    severity: "error",
    rule: "game-scan-budget",
    path: rel,
    message: `Game security scan truncated after ${MAX_GAME_FILES} files; remaining entries were not inspected.`,
    fixHint: "Reduce generated/untracked files inside the scanned game directory.",
    autoFixable: false,
  });
}

function matchesExportSubpath(exportsSet: ReadonlySet<string>, sub: string): boolean {
  if (exportsSet.has(sub)) return true;
  for (const key of exportsSet) {
    if (!key.includes("*")) continue;
    const starIdx = key.indexOf("*");
    const prefix = key.slice(0, starIdx);
    const suffix = key.slice(starIdx + 1);
    if (
      sub.startsWith(prefix) &&
      sub.endsWith(suffix) &&
      sub.length >= prefix.length + suffix.length
    ) {
      return true;
    }
  }
  return false;
}

export function analyzeGodotSecurity(root: string, diagnostics: StructureDiagnostic[]): void {
  const gameSubdir = path.join(root, "game");
  if (lstatOrUndefined(gameSubdir)?.isSymbolicLink()) {
    pushSymlinkDiagnostic(diagnostics, "game");
    return;
  }
  const hasGameSubdir = lstatOrUndefined(gameSubdir)?.isDirectory() ?? false;
  const hasRootProject = lstatOrUndefined(path.join(root, "project.godot"))?.isFile() ?? false;
  const gameRoot = hasGameSubdir ? gameSubdir : hasRootProject ? root : gameSubdir;
  const projectGodotRel = hasGameSubdir ? "game/project.godot" : "project.godot";

  const projectGodotPath = path.join(root, projectGodotRel);
  const projectGodotRes = readTextChecked(projectGodotPath);
  if (projectGodotRes.kind === "symlink") {
    pushSymlinkDiagnostic(diagnostics, projectGodotRel);
  } else if (projectGodotRes.kind === "oversized") {
    pushOversizedDiagnostic(diagnostics, projectGodotRel, projectGodotRes.size);
  } else if (projectGodotRes.kind === "ok") {
    const enabledPlugins = new Set<string>();
    GODOT_PLUGIN_SECTION_RE.lastIndex = 0;
    let sectionMatch: RegExpExecArray | null;
    while ((sectionMatch = GODOT_PLUGIN_SECTION_RE.exec(projectGodotRes.text)) !== null) {
      const sectionBody = sectionMatch[1] ?? "";
      const enabledMatch = GODOT_PLUGIN_ENABLED_RE.exec(sectionBody);
      const enabledRaw = enabledMatch?.[1] ?? enabledMatch?.[2];
      if (!enabledRaw) continue;
      for (const m of enabledRaw.matchAll(/"([^"]+)"/g)) {
        if (m[1]) enabledPlugins.add(sanitizeExcerpt(m[1], 80));
      }
    }
    if (enabledPlugins.size > 0) {
      diagnostics.push({
        code: "SEC_GODOT_EDITOR_PLUGIN",
        category: "security",
        severity: "warn",
        rule: "godot-editor-plugins-reviewed",
        path: projectGodotRel,
        message: `Enabled Godot editor plugin(s) execute automatically inside the editor: ${[...enabledPlugins].sort().join(", ")}.`,
        fixHint:
          "Audit each enabled plugin under 'addons/' and confirm trust before opening the project in Godot Editor.",
        autoFixable: false,
      });
    }
  }

  if (!isSafeDirectoryInsideRoot(root, gameRoot)) return;

  let visited = 0;
  let truncatedReported = false;
  const walk = (dir: string): void => {
    if (visited >= MAX_GAME_FILES) {
      if (!truncatedReported) {
        truncatedReported = true;
        pushTruncatedDiagnostic(diagnostics, path.relative(root, dir).split(path.sep).join("/"));
      }
      return;
    }
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    entries.sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      if (visited >= MAX_GAME_FILES) {
        if (!truncatedReported) {
          truncatedReported = true;
          pushTruncatedDiagnostic(diagnostics, path.relative(root, dir).split(path.sep).join("/"));
        }
        return;
      }
      if (entry.name === ".godot" || entry.name === ".git" || entry.name === "node_modules") {
        continue;
      }
      const fullPath = path.join(dir, entry.name);
      const rel = path.relative(root, fullPath).split(path.sep).join("/");
      if (entry.isSymbolicLink()) {
        pushSymlinkDiagnostic(diagnostics, rel);
        continue;
      }
      if (entry.isDirectory()) {
        walk(fullPath);
        continue;
      }
      if (!entry.isFile()) continue;
      visited += 1;
      const lower = entry.name.toLowerCase();

      if (lower.endsWith(".gdextension")) {
        diagnostics.push({
          code: "SEC_GODOT_NATIVE_EXTENSION",
          category: "security",
          severity: "warn",
          rule: "godot-native-extension-reviewed",
          path: rel,
          message: `Native GDExtension manifest '${rel}' loads native binaries at editor/runtime.`,
          fixHint:
            "Review native library binaries, source provenance, and signatures before enabling or committing.",
          autoFixable: false,
        });
        continue;
      }

      if (lower.endsWith(".scn") || lower.endsWith(".res")) {
        diagnostics.push({
          code: "SEC_GODOT_INLINE_SCRIPT",
          category: "security",
          severity: "warn",
          rule: "godot-binary-resource-review",
          path: rel,
          message: `Binary Godot resource '${rel}' cannot be statically audited for embedded '@tool' scripts.`,
          fixHint: "Prefer text-format '.tscn'/'.tres' resources with external '.gd' scripts.",
          autoFixable: false,
        });
        continue;
      }

      if (lower.endsWith(".gd")) {
        const res = readTextChecked(fullPath);
        if (res.kind === "symlink") {
          pushSymlinkDiagnostic(diagnostics, rel);
          continue;
        }
        if (res.kind === "oversized") {
          pushOversizedDiagnostic(diagnostics, rel, res.size);
          continue;
        }
        if (res.kind !== "ok") continue;
        const stripped = stripSourceComments(res.text, ".gd");
        if (GODOT_TOOL_RE.test(stripped)) {
          const hasDangerousSink = GODOT_TOOL_SINK_RE.test(stripped);
          diagnostics.push({
            code: "SEC_GODOT_TOOL_SINK",
            category: "security",
            severity: hasDangerousSink ? "error" : "warn",
            rule: "godot-tool-script-review",
            path: rel,
            message: hasDangerousSink
              ? `Editor-executing '@tool' script '${rel}' calls privileged OS/file/network APIs.`
              : `Script '${rel}' uses '@tool' and executes inside the Godot Editor.`,
            fixHint:
              "Remove '@tool' unless editor execution is required, and audit OS/file/network calls before opening in Godot Editor.",
            autoFixable: false,
          });
        }
        continue;
      }

      if (lower.endsWith(".tscn") || lower.endsWith(".tres")) {
        const res = readTextChecked(fullPath);
        if (res.kind === "symlink") {
          pushSymlinkDiagnostic(diagnostics, rel);
          continue;
        }
        if (res.kind === "oversized") {
          pushOversizedDiagnostic(diagnostics, rel, res.size);
          continue;
        }
        if (res.kind !== "ok") continue;
        if (GODOT_INLINE_SCRIPT_RE.test(res.text)) {
          let hasDangerousInlineTool = false;
          GODOT_SCRIPT_SOURCE_RE.lastIndex = 0;
          let srcMatch: RegExpExecArray | null;
          while ((srcMatch = GODOT_SCRIPT_SOURCE_RE.exec(res.text)) !== null) {
            let decoded = srcMatch[1] ?? "";
            try {
              decoded = JSON.parse(decoded) as string;
            } catch {
              decoded = decoded.replace(/\\n/g, "\n").replace(/\\t/g, "\t");
            }
            const strippedInline = stripSourceComments(decoded, ".gd");
            if (GODOT_TOOL_RE.test(strippedInline) && GODOT_TOOL_SINK_RE.test(strippedInline)) {
              hasDangerousInlineTool = true;
              break;
            }
          }
          diagnostics.push({
            code: "SEC_GODOT_INLINE_SCRIPT",
            category: "security",
            severity: hasDangerousInlineTool ? "error" : "warn",
            rule: "godot-no-inline-resource-script",
            path: rel,
            message: hasDangerousInlineTool
              ? `Inline '@tool' GDScript inside '${rel}' calls privileged OS/file/network APIs.`
              : `Inline GDScript embedded inside resource '${rel}'.`,
            fixHint: "Extract embedded GDScript into a standalone '.gd' file for reviewability.",
            autoFixable: false,
          });
        }
      }
    }
  };

  walk(gameRoot);
}

export function analyzeBloomProject(root: string, diagnostics: StructureDiagnostic[]): void {
  const pkgPath = path.join(root, "package.json");
  const pkgRes = readTextChecked(pkgPath);
  if (pkgRes.kind === "symlink") {
    pushSymlinkDiagnostic(diagnostics, "package.json");
  } else if (pkgRes.kind === "oversized") {
    pushOversizedDiagnostic(diagnostics, "package.json", pkgRes.size);
  } else if (pkgRes.kind === "ok") {
    try {
      const parsed = JSON.parse(pkgRes.text) as unknown;
      const pkg =
        parsed && typeof parsed === "object" && !Array.isArray(parsed)
          ? (parsed as { perry?: { allow?: { nativeLibrary?: unknown } } })
          : {};
      const allowlist = pkg.perry?.allow?.nativeLibrary;
      if (!Array.isArray(allowlist) || allowlist.length === 0) {
        diagnostics.push({
          code: "GAME_BLOOM_PERRY_ALLOWLIST",
          category: "security",
          severity: "error",
          rule: "bloom-perry-native-allowlist",
          path: "package.json",
          message: "Missing 'perry.allow.nativeLibrary' allowlist for Bloom Engine.",
          fixHint:
            'Add "perry": { "allow": { "nativeLibrary": ["@bloomengine/engine", "@bloomengine/engine/*"] } } to package.json.',
          autoFixable: false,
        });
      } else {
        const hasNonString = allowlist.some((entry) => typeof entry !== "string");
        const stringEntries = allowlist.filter(
          (entry): entry is string => typeof entry === "string",
        );
        const hasWildcard = stringEntries.some(
          (entry) =>
            entry === "*" || (entry.includes("*") && !ALLOWED_BLOOM_NATIVE_ENTRIES.has(entry)),
        );
        const hasEngine = stringEntries.some(
          (entry) => entry === "@bloomengine/engine" || entry === "@bloomengine/engine/*",
        );
        if (hasNonString || hasWildcard || !hasEngine) {
          diagnostics.push({
            code: "GAME_BLOOM_PERRY_ALLOWLIST",
            category: "security",
            severity: "error",
            rule: "bloom-perry-native-allowlist",
            path: "package.json",
            message:
              "Invalid 'perry.allow.nativeLibrary': must contain strings only, forbid unscoped wildcards ('*'), and include '@bloomengine/engine'.",
            fixHint:
              'Restrict "perry.allow.nativeLibrary" strictly to ["@bloomengine/engine", "@bloomengine/engine/*"] (or explicitly named reviewed packages).',
            autoFixable: false,
          });
        } else {
          const unexpected = stringEntries.filter(
            (entry) => !ALLOWED_BLOOM_NATIVE_ENTRIES.has(entry),
          );
          if (unexpected.length > 0) {
            diagnostics.push({
              code: "GAME_BLOOM_PERRY_ALLOWLIST",
              category: "security",
              severity: "warn",
              rule: "bloom-perry-native-allowlist",
              path: "package.json",
              message: `'perry.allow.nativeLibrary' includes entries outside '@bloomengine/engine': ${unexpected.map((e) => sanitizeExcerpt(e, 80)).join(", ")}.`,
              fixHint:
                'Restrict "perry.allow.nativeLibrary" strictly to reviewed native FFI packages.',
              autoFixable: false,
            });
          }
        }
      }
    } catch {
      // Invalid package.json is reported by dependency analysis.
    }
  }

  const installedBloomPkgPath = path.join(root, "node_modules/@bloomengine/engine/package.json");
  const installedBloomRes = readTextChecked(installedBloomPkgPath);
  let installedExports: Set<string> | null = null;
  let installedIsV05OrHigher = false;
  if (installedBloomRes.kind === "ok") {
    try {
      const bloomPkg = JSON.parse(installedBloomRes.text) as {
        version?: string;
        exports?: unknown;
      };
      const parsedVer = parseSemver(bloomPkg.version);
      if (parsedVer && (parsedVer.major > 0 || parsedVer.minor >= 5)) {
        installedIsV05OrHigher = true;
      }
      if (
        bloomPkg.exports &&
        typeof bloomPkg.exports === "object" &&
        !Array.isArray(bloomPkg.exports)
      ) {
        installedExports = new Set(Object.keys(bloomPkg.exports as Record<string, unknown>));
      }
    } catch {
      // Ignore unreadable installed package metadata.
    }
  }

  const cacheDir = path.join(root, ".perry-cache");
  const cacheStat = lstatOrUndefined(cacheDir);
  if (cacheStat?.isDirectory()) {
    const pkgStat = lstatOrUndefined(pkgPath);
    const bloomStat = lstatOrUndefined(installedBloomPkgPath);
    const lockMtimes = BLOOM_LOCKFILES.map(
      (name) => lstatOrUndefined(path.join(root, name))?.mtimeMs ?? 0,
    );
    const refMtimeMs = Math.max(
      pkgStat?.mtimeMs ?? 0,
      bloomStat?.mtimeMs ?? 0,
      bloomStat?.ctimeMs ?? 0,
      ...lockMtimes,
    );
    if (refMtimeMs > 0 && cacheStat.mtimeMs < refMtimeMs) {
      diagnostics.push({
        code: "GAME_BLOOM_PERRY_CACHE_STALE",
        category: "layout",
        severity: "warn",
        rule: "bloom-perry-cache-fresh",
        path: ".perry-cache",
        message:
          "'.perry-cache/' is older than 'package.json', lockfile, or installed '@bloomengine/engine' and may cause stale FFI no-ops.",
        fixHint:
          "Clear '.perry-cache' before rebuilding after dependency changes (node -e \"import('node:fs').then(f=>f.rmSync('.perry-cache',{recursive:true,force:true}))\").",
        autoFixable: false,
      });
    }
  }

  let visited = 0;
  let truncatedReported = false;
  const walkCodeDir = (relDir: string, checkBloomApis: boolean): void => {
    const absDir = path.join(root, relDir);
    if (lstatOrUndefined(absDir)?.isSymbolicLink()) {
      pushSymlinkDiagnostic(diagnostics, relDir);
      return;
    }
    if (!isSafeDirectoryInsideRoot(root, absDir)) return;

    const walk = (dir: string): void => {
      if (visited >= MAX_GAME_FILES) {
        if (!truncatedReported) {
          truncatedReported = true;
          pushTruncatedDiagnostic(diagnostics, path.relative(root, dir).split(path.sep).join("/"));
        }
        return;
      }
      let entries: fs.Dirent[];
      try {
        entries = fs.readdirSync(dir, { withFileTypes: true });
      } catch {
        return;
      }
      entries.sort((a, b) => a.name.localeCompare(b.name));
      for (const entry of entries) {
        if (visited >= MAX_GAME_FILES) {
          if (!truncatedReported) {
            truncatedReported = true;
            pushTruncatedDiagnostic(
              diagnostics,
              path.relative(root, dir).split(path.sep).join("/"),
            );
          }
          return;
        }
        if (entry.name.startsWith(".") || entry.name === "node_modules") continue;
        const fullPath = path.join(dir, entry.name);
        const rel = path.relative(root, fullPath).split(path.sep).join("/");
        if (entry.isSymbolicLink()) {
          pushSymlinkDiagnostic(diagnostics, rel);
          continue;
        }
        if (entry.isDirectory()) {
          walk(fullPath);
          continue;
        }
        if (!entry.isFile() || !/\.(?:[mc]?[jt]sx?)$/.test(entry.name)) continue;
        visited += 1;
        const res = readTextChecked(fullPath);
        if (res.kind === "symlink") {
          pushSymlinkDiagnostic(diagnostics, rel);
          continue;
        }
        if (res.kind === "oversized") {
          pushOversizedDiagnostic(diagnostics, rel, res.size);
          continue;
        }
        if (res.kind !== "ok") continue;
        const stripped = stripCStyleComments(res.text);

        if (LOCALHOST_URL_RE.test(stripped)) {
          diagnostics.push({
            code: "LAYOUT_RULE_VIOLATION",
            category: "layout",
            severity: "error",
            rule: "no-hardcoded-localhost-url",
            path: rel,
            message: `Hardcoded localhost URL in '${rel}'; read base URLs and ports from environment config instead.`,
            fixHint: "Read service URLs from environment config instead of hardcoding localhost.",
            autoFixable: false,
          });
        }

        if (HARDCODED_SECRET_RE.test(stripped)) {
          diagnostics.push({
            code: "LAYOUT_RULE_VIOLATION",
            category: "security",
            severity: "error",
            rule: "no-frontend-credentials",
            path: rel,
            message: `Potential credential or secret exposed in game source '${rel}'.`,
            fixHint: "Remove hardcoded secrets and tokens from client game code.",
            autoFixable: false,
          });
        }

        if (checkBloomApis && installedExports) {
          BLOOM_SUBPATH_IMPORT_RE.lastIndex = 0;
          let match: RegExpExecArray | null;
          while ((match = BLOOM_SUBPATH_IMPORT_RE.exec(stripped)) !== null) {
            const sub = `./${match[1]}`;
            if (!matchesExportSubpath(installedExports, sub)) {
              diagnostics.push({
                code: "GAME_BLOOM_SUBPATH_CHECK",
                category: "layout",
                severity: "warn",
                rule: "bloom-valid-subpath-export",
                path: rel,
                message: `Subpath import '@bloomengine/engine/${match[1]}' is not declared in installed package exports.`,
                fixHint:
                  "Inspect 'node_modules/@bloomengine/engine/package.json' exports for valid subpaths.",
                autoFixable: false,
              });
            }
          }
        }

        if (
          checkBloomApis &&
          installedIsV05OrHigher &&
          BLOOM_UNAWAITED_LOAD_MODEL_RE.test(stripped)
        ) {
          diagnostics.push({
            code: "GAME_BLOOM_SUBPATH_CHECK",
            category: "layout",
            severity: "warn",
            rule: "bloom-await-load-model-async",
            path: rel,
            message: `'loadModelAsync(...)' in '${rel}' should be awaited on @bloomengine/engine >= 0.5.0.`,
            fixHint: "Await 'loadModelAsync(...)' and verify the updated 0.5.x return type.",
            autoFixable: false,
          });
        }
      }
    };

    walk(absDir);
  };

  walkCodeDir("src", true);
  walkCodeDir("plugins", false);
}
