import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

import { assertPathSegmentsSafe, resolveStagingPath } from "@zealakit/zlk-sdk/fs";
import { buildChildEnv } from "@zealakit/zlk-sdk/security";

export const ALLOWED_LOCAL_MEDIA_BINARIES = new Set(["ffmpeg", "ffprobe"] as const);
export type AllowedMediaBinary = "ffmpeg" | "ffprobe";

const SHELL_META_RE = /[;&|`\r\n\0]|\$\(/;
const PROTOCOL_PREFIX_RE = /^[a-zA-Z][a-zA-Z0-9+.,_-]*:/;
const WIN_DRIVE_RE = /^[a-zA-Z]:[\\/]/;
const FILTER_SCRIPT_FLAG_RE = /^-filter(?:_complex)?_script(?::|$)/i;
const BLOCKED_FLAGS = new Set([
  "-protocol_whitelist",
  "-f_protocol",
  "-filter_script",
  "-/filter_complex",
]);
const FILTER_FLAGS = new Set(["-vf", "-af", "-filter_complex"]);
const UNSAFE_FILTER_DIRECTIVE_RE =
  /\b(?:a?movie|subtitles|ass|drawtext|sendcmd|asendcmd|lavfi)\b|file:|https?:/i;
const PATH_FLAGS = new Set(["-i"]);
const NON_PATH_VALUE_FLAGS = new Set([
  "-vf",
  "-af",
  "-filter_complex",
  "-c:v",
  "-c:a",
  "-b:v",
  "-b:a",
  "-crf",
  "-preset",
  "-movflags",
  "-ar",
  "-of",
  "-show_entries",
  "-v",
  "-frames:v",
]);

export type ArgValidationResult = {
  ok: boolean;
  errors: string[];
};

export function formatCommandPreview(binary: string, args: readonly string[]): string {
  const quote = (tok: string): string =>
    /[^\w@%+=:,./-]/.test(tok) ? `'${tok.replace(/'/g, "'\\''")}'` : tok;
  return [binary, ...args.map(quote)].join(" ");
}

function hasUnsafeProtocol(value: string): boolean {
  if (!PROTOCOL_PREFIX_RE.test(value)) return false;
  if (process.platform === "win32" && WIN_DRIVE_RE.test(value)) return false;
  return true;
}

function looksLikePathArg(arg: string, prevArg?: string): boolean {
  if (prevArg && PATH_FLAGS.has(prevArg)) return true;
  if (prevArg && NON_PATH_VALUE_FLAGS.has(prevArg)) return false;
  if (arg.startsWith("-") || arg === "null" || arg === "") return false;
  return true;
}

/**
 * Strictly validate binary name, shell metacharacters, blocked flags,
 * remote URL protocols, and filesystem path confinement before invoking
 * any local media binary with `shell: false`.
 */
export function validateSafeMediaArgs(
  binary: string,
  args: readonly string[],
  allowedRoot: string,
): ArgValidationResult {
  const errors: string[] = [];
  if (!ALLOWED_LOCAL_MEDIA_BINARIES.has(binary as AllowedMediaBinary)) {
    return {
      ok: false,
      errors: [
        `Blocked binary '${binary}'. Allowed: ${[...ALLOWED_LOCAL_MEDIA_BINARIES].join(", ")}.`,
      ],
    };
  }

  const root = path.resolve(allowedRoot);
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i] ?? "";
    const prev = i > 0 ? args[i - 1] : undefined;

    if (SHELL_META_RE.test(arg)) {
      errors.push(`Rejected unsafe shell metacharacter in arg[${i}].`);
      continue;
    }
    const flagHead = arg.includes("=") ? arg.slice(0, arg.indexOf("=")) : arg;
    if (
      flagHead.startsWith("-/") ||
      BLOCKED_FLAGS.has(flagHead.toLowerCase()) ||
      FILTER_SCRIPT_FLAG_RE.test(flagHead)
    ) {
      errors.push(`Rejected disallowed flag '${flagHead}' in arg[${i}].`);
      continue;
    }
    if (prev !== undefined && FILTER_FLAGS.has(prev) && UNSAFE_FILTER_DIRECTIVE_RE.test(arg)) {
      errors.push(`Rejected unsafe filter directive in arg[${i}] (after '${prev}').`);
      continue;
    }
    const isNonPathVal = prev !== undefined && NON_PATH_VALUE_FLAGS.has(prev);
    if (!isNonPathVal && hasUnsafeProtocol(arg)) {
      errors.push(`Rejected remote/unsafe protocol URI in arg[${i}].`);
      continue;
    }
    if (looksLikePathArg(arg, prev)) {
      try {
        const resolved = resolveStagingPath(root, arg);
        assertPathSegmentsSafe(root, resolved, { refuseLeafSymlink: true, label: arg });
      } catch (err) {
        errors.push(
          `Path confinement rejected arg[${i}] ('${arg}'): ${err instanceof Error ? err.message : String(err)}`,
        );
      }
    }
  }

  // Also check final positional path for both ffmpeg and ffprobe (non-flag, non-null output).
  if (args.length > 0) {
    const last = args[args.length - 1] ?? "";
    const prevLast = args.length > 1 ? args[args.length - 2] : undefined;
    if (
      !last.startsWith("-") &&
      last !== "/dev/null" &&
      !(prevLast && NON_PATH_VALUE_FLAGS.has(prevLast)) &&
      !hasUnsafeProtocol(last)
    ) {
      try {
        const resolved = resolveStagingPath(root, last);
        assertPathSegmentsSafe(root, resolved, { refuseLeafSymlink: true, label: last });
      } catch (err) {
        errors.push(
          `Path rejected ('${last}'): ${err instanceof Error ? err.message : String(err)}`,
        );
      }
    }
  }

  return { ok: errors.length === 0, errors };
}

export function buildSafeMediaEnv(baseEnv: NodeJS.ProcessEnv = process.env): NodeJS.ProcessEnv {
  return buildChildEnv("untrusted", baseEnv);
}

export type SafeRunResult = {
  ok: boolean;
  exitCode: number;
  stdout: string;
  stderr: string;
  errors: string[];
};

export function runSafeMediaBinary(
  binary: AllowedMediaBinary,
  args: readonly string[],
  options: { cwd: string; allowedRoot: string; timeoutMs?: number; env?: NodeJS.ProcessEnv },
): SafeRunResult {
  const validation = validateSafeMediaArgs(binary, args, options.allowedRoot);
  if (!validation.ok) {
    return {
      ok: false,
      exitCode: 3,
      stdout: "",
      stderr: "",
      errors: validation.errors,
    };
  }

  const res = spawnSync(binary, [...args], {
    cwd: options.cwd,
    encoding: "utf-8",
    shell: false,
    timeout: options.timeoutMs ?? 120_000,
    maxBuffer: 4 * 1024 * 1024,
    env: buildSafeMediaEnv(options.env),
  });

  if (res.error) {
    return {
      ok: false,
      exitCode: 1,
      stdout: res.stdout ?? "",
      stderr: res.stderr ?? "",
      errors: [res.error.message],
    };
  }

  const exitCode = res.status ?? 1;
  return {
    ok: exitCode === 0,
    exitCode,
    stdout: res.stdout ?? "",
    stderr: res.stderr ?? "",
    errors: exitCode === 0 ? [] : [`${binary} exited with status ${exitCode}.`],
  };
}

/** Confine an output directory inside `baseCwd` (rejects `..` escapes and symlink targets). */
export function resolveConfinedOutDir(baseCwd: string, outDirInput?: string): string {
  const raw = outDirInput?.trim() || "media-output";
  const resolved = resolveStagingPath(baseCwd, raw);
  assertPathSegmentsSafe(baseCwd, resolved, { refuseLeafSymlink: true, label: raw });
  return resolved;
}

/** Ensure `licenses.json` exists inside the confined output directory without overwriting. */
export function ensureLicensesFile(
  baseCwd: string,
  outDir: string,
  extraEntry?: { assetPath: string; source: string; license: string; attributionRequired: boolean },
): string {
  const licensesAbs = path.join(outDir, "licenses.json");
  assertPathSegmentsSafe(baseCwd, licensesAbs, { refuseLeafSymlink: true, label: "licenses.json" });
  fs.mkdirSync(path.dirname(licensesAbs), { recursive: true });
  if (!fs.existsSync(licensesAbs)) {
    const initial = {
      schemaVersion: 1,
      approvalRequired: true,
      entries: extraEntry ? [extraEntry] : [],
    };
    fs.writeFileSync(licensesAbs, `${JSON.stringify(initial, null, 2)}\n`, "utf-8");
  }
  return path.relative(baseCwd, licensesAbs) || "licenses.json";
}
