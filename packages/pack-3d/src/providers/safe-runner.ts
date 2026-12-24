import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

import { assertPathSegmentsSafe, resolveStagingPath } from "@zealakit/sdk/fs";

import type { Allowed3dBinary } from "./types.js";

export const ALLOWED_LOCAL_3D_BINARIES = new Set<Allowed3dBinary>([
  "blender",
  "godot",
  "gltfpack",
  "gltf-transform",
]);

const SHELL_META_RE = /[;&|`\r\n\0]|\$\(/;
const PROTOCOL_PREFIX_RE = /^[a-zA-Z][a-zA-Z0-9+.,_-]*:/;
const WIN_DRIVE_RE = /^[a-zA-Z]:[\\/]/;
const BLOCKED_3D_FLAGS = new Set([
  "--python-expr",
  "--python-console",
  "--python-text",
  "--python-use-system-env",
  "--enable-autoexec",
  "-y",
]);
const PATH_FLAGS = new Set([
  "-P",
  "--python",
  "-i",
  "-o",
  "--path",
  "--export-release",
  "--script",
  "-s",
]);
const ASSET_EXT_RE = /\.(?:blend|glb|gltf|fbx|py|tscn|usd|obj)$/i;
const STRIPPED_ENV_KEYS = [
  "NODE_OPTIONS",
  "LD_PRELOAD",
  "LD_LIBRARY_PATH",
  "DYLD_INSERT_LIBRARIES",
  "DYLD_LIBRARY_PATH",
  "PYTHONPATH",
  "PYTHONSTARTUP",
  "BLENDER_USER_SCRIPTS",
  "BLENDER_SYSTEM_SCRIPTS",
];

export function format3dCommandPreview(binary: string, args: readonly string[]): string {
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
  if (arg.startsWith("-")) return false;
  return (
    arg.includes("..") ||
    arg.startsWith("/") ||
    arg.startsWith("./") ||
    arg.startsWith("../") ||
    arg.includes("/") ||
    arg.includes("\\") ||
    ASSET_EXT_RE.test(arg)
  );
}

/**
 * Strictly validate binary name, shell metacharacters, blocked Blender flags,
 * remote URIs, and workspace path confinement before invoking local 3D CLIs (`shell: false`).
 */
export function validateSafe3dArgs(
  binary: string,
  args: readonly string[],
  allowedRoot: string,
): { ok: boolean; errors: string[] } {
  const errors: string[] = [];
  if (!ALLOWED_LOCAL_3D_BINARIES.has(binary as Allowed3dBinary)) {
    return {
      ok: false,
      errors: [
        `Blocked binary '${binary}'. Allowed: ${[...ALLOWED_LOCAL_3D_BINARIES].join(", ")}.`,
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
    const eqIdx = arg.startsWith("-") ? arg.indexOf("=") : -1;
    const flagPart = eqIdx > 0 ? arg.slice(0, eqIdx) : arg;
    const valPart = eqIdx > 0 ? arg.slice(eqIdx + 1) : undefined;
    if (BLOCKED_3D_FLAGS.has(flagPart.toLowerCase())) {
      errors.push(`Rejected disallowed flag '${flagPart}' in arg[${i}].`);
      continue;
    }
    const targetToCheck = valPart ?? arg;
    if (hasUnsafeProtocol(targetToCheck)) {
      errors.push(`Rejected remote/unsafe protocol URI in arg[${i}].`);
      continue;
    }
    const isFlagValuePath = valPart !== undefined && PATH_FLAGS.has(flagPart);
    if (isFlagValuePath || looksLikePathArg(arg, prev)) {
      try {
        const resolved = resolveStagingPath(root, targetToCheck);
        assertPathSegmentsSafe(root, resolved, { refuseLeafSymlink: true, label: targetToCheck });
      } catch (err) {
        errors.push(
          `Path confinement rejected arg[${i}] ('${arg}'): ${err instanceof Error ? err.message : String(err)}`,
        );
      }
    }
  }

  return { ok: errors.length === 0, errors };
}

export function buildSafe3dEnv(baseEnv: NodeJS.ProcessEnv = process.env): NodeJS.ProcessEnv {
  const clean: NodeJS.ProcessEnv = { ...baseEnv };
  for (const key of STRIPPED_ENV_KEYS) {
    delete clean[key];
  }
  return clean;
}

export type Safe3dRunResult = {
  ok: boolean;
  exitCode: number;
  stdout: string;
  stderr: string;
  errors: string[];
};

export function runSafe3dBinary(
  binary: Allowed3dBinary,
  args: readonly string[],
  options: { cwd: string; allowedRoot: string; timeoutMs?: number; env?: NodeJS.ProcessEnv },
): Safe3dRunResult {
  const validation = validateSafe3dArgs(binary, args, options.allowedRoot);
  if (!validation.ok) {
    return { ok: false, exitCode: 3, stdout: "", stderr: "", errors: validation.errors };
  }

  const res = spawnSync(binary, [...args], {
    cwd: options.cwd,
    encoding: "utf-8",
    shell: false,
    timeout: options.timeoutMs ?? 120_000,
    maxBuffer: 4 * 1024 * 1024,
    env: buildSafe3dEnv(options.env),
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

export function resolveConfined3dOutDir(baseCwd: string, outDirInput?: string): string {
  const raw = outDirInput?.trim() || "3d-output";
  const resolved = resolveStagingPath(baseCwd, raw);
  assertPathSegmentsSafe(baseCwd, resolved, { refuseLeafSymlink: true, label: raw });
  return resolved;
}

export function ensure3dLicensesFile(
  baseCwd: string,
  outDir: string,
  entry?: { assetPath: string; source: string; license: string; attributionRequired: boolean },
): string {
  const licensesAbs = path.join(outDir, "licenses.json");
  assertPathSegmentsSafe(baseCwd, licensesAbs, { refuseLeafSymlink: true, label: "licenses.json" });
  fs.mkdirSync(path.dirname(licensesAbs), { recursive: true });
  if (!fs.existsSync(licensesAbs)) {
    const payload = {
      schemaVersion: 1,
      approvalRequired: true,
      entries: entry ? [entry] : [],
    };
    fs.writeFileSync(licensesAbs, `${JSON.stringify(payload, null, 2)}\n`, "utf-8");
  }
  return path.relative(baseCwd, licensesAbs) || "licenses.json";
}
