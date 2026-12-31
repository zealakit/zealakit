import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

import { buildChildEnv, type ProcessTrustTier } from "../security/env-isolation.js";

export type ToolchainStatus = "ready" | "missing" | "incompatible" | "error";

export type ToolchainIssue = {
  code: string;
  message: string;
};

export type ToolchainReport = {
  status: ToolchainStatus;
  ok: boolean;
  version?: string;
  minimumVersion?: string;
  message?: string;
  issues: ToolchainIssue[];
  details?: Record<string, unknown>;
};

export type ToolchainDetector = (options?: {
  timeoutMs?: number;
  minimumVersion?: string;
  currentVersion?: string;
}) => Promise<ToolchainReport>;

export type RunProcessOptions = {
  cwd?: string;
  timeoutMs?: number;
  maxBufferBytes?: number;
  env?: NodeJS.ProcessEnv;
  /** Trust tier controlling child-process environment allowlisting (default: `"trusted"`). */
  trustTier?: ProcessTrustTier;
  /** Explicit extra env var names to forward when `trustTier` is `"untrusted"`. */
  allowExtraEnv?: readonly string[];
  /** `"inherit-stderr"` routes child stdout+stderr to fd 2 so stdout stays clean for `--json`. */
  stdio?: "pipe" | "inherit-stderr";
};

export type RunProcessResult = {
  exitCode: number;
  stdout: string;
  stderr: string;
  spawnError?: NodeJS.ErrnoException;
  timedOut: boolean;
};

const DEFAULT_TIMEOUT_MS = 5_000;
const DEFAULT_MAX_BUFFER_BYTES = 1024 * 1024;

function pathEntries(env: NodeJS.ProcessEnv): string[] {
  const raw = env.PATH ?? env.Path ?? "";
  return raw
    .split(path.delimiter)
    .map((entry) => entry.trim().replace(/^"(.*)"$/, "$1"))
    .filter((entry) => entry.length > 0);
}

function candidateNames(name: string, env: NodeJS.ProcessEnv, isWindows: boolean): string[] {
  if (!isWindows) return [name];
  const pathext = (env.PATHEXT ?? ".EXE;.CMD;.BAT;.COM")
    .split(";")
    .map((ext) => ext.trim())
    .filter(Boolean);
  const names = new Set<string>();
  const lower = name.toLowerCase();
  const hasKnownExt = pathext.some((ext) => lower.endsWith(ext.toLowerCase()));
  if (hasKnownExt) names.add(name);
  // Prefer Windows executable extensions over extensionless POSIX shims on Windows.
  for (const ext of pathext) {
    const normalized = ext.startsWith(".") ? ext : `.${ext}`;
    names.add(`${name}${normalized.toLowerCase()}`);
    names.add(`${name}${normalized}`);
  }
  names.add(name);
  return [...names];
}

function isExecutableFile(filePath: string, isWindows: boolean): boolean {
  try {
    const stat = fs.statSync(filePath);
    if (!stat.isFile()) return false;
    if (isWindows) return true;
    fs.accessSync(filePath, fs.constants.X_OK);
    return true;
  } catch {
    return false;
  }
}

function resolvePathWithPathext(
  file: string,
  env: NodeJS.ProcessEnv,
  isWindows: boolean,
): string | undefined {
  if (!isWindows) {
    return isExecutableFile(file, false) ? file : undefined;
  }
  const pathext = (env.PATHEXT ?? ".EXE;.CMD;.BAT;.COM")
    .split(";")
    .map((ext) => ext.trim().toLowerCase())
    .filter(Boolean);
  const lower = file.replace(/[. ]+$/, "").toLowerCase();
  const hasKnownExt = pathext.some((ext) => lower.endsWith(ext.startsWith(".") ? ext : `.${ext}`));
  if (hasKnownExt) {
    return isExecutableFile(file, true) ? file : undefined;
  }
  for (const candidate of candidateNames(file, env, true)) {
    if (isExecutableFile(candidate, true)) return candidate;
  }
  return undefined;
}

/**
 * Resolve an executable on `PATH` without spawning a shell (`which` / `where`).
 * Strips surrounding quotes from `PATH` entries and prefers `PATHEXT` files on Windows.
 */
export function resolveExecutable(
  name: string,
  env: NodeJS.ProcessEnv = process.env,
): string | undefined {
  if (!name) return undefined;
  const isWindows = process.platform === "win32";
  if (name.includes("/") || name.includes("\\")) {
    return resolvePathWithPathext(name, env, isWindows);
  }
  const names = candidateNames(name, env, isWindows);
  for (const dir of pathEntries(env)) {
    for (const candidateName of names) {
      const candidate = path.join(dir, candidateName);
      if (isExecutableFile(candidate, isWindows)) {
        return candidate;
      }
    }
  }
  return undefined;
}

const WINDOWS_CMD_UNSAFE_CHARS = /[&|%!^<>"\r\n]/;

function quoteCmdArg(arg: string): string {
  // All `"`, `&|%!^<>`, newlines, and trailing `\` are rejected before reaching this helper.
  return `"${arg}"`;
}

function resolveNodeScriptFromCmd(cmdPath: string): string | undefined {
  try {
    const stat = fs.statSync(cmdPath);
    if (!stat.isFile() || stat.size > 65_536) return undefined;
    const content = fs.readFileSync(cmdPath, "utf-8");
    const lines = content.split(/\r?\n/);
    for (const line of lines) {
      // Only shortcut shims that invoke Node directly on a %dp0% script and forward `%*` verbatim.
      const match = line.match(
        /^\s*(?:@?CALL\s+)?(?:"%_prog%"|"%~dp0[^"]*node\.exe"|node(?:\.exe)?)\s+["']?(?:%~dp0|%dp0%)[\\/]([^"'\r\n]+?\.(?:mjs|cjs|js))["']?\s+%\*\s*$/i,
      );
      if (!match?.[1]) continue;
      const rel = match[1].replace(/\\/g, path.sep);
      if (rel.includes("%")) continue;
      const candidate = path.resolve(path.dirname(cmdPath), rel);
      try {
        if (fs.statSync(candidate).isFile()) {
          return candidate;
        }
      } catch {
        continue;
      }
    }
  } catch {
    return undefined;
  }
  return undefined;
}

export type LaunchSpec =
  | { command: string; argv: string[]; verbatim: boolean }
  | { error: NodeJS.ErrnoException };

/**
 * Resolve a safe launch specification for Windows executables and `.cmd`/`.bat` shims.
 * Resolves Node JS CLI shims directly to `process.execPath` to avoid `cmd.exe`, and
 * rejects shell metacharacters (`&|%!^<>"\r\n`) or trailing `\` when a `.cmd`/`.bat` fallback is required.
 */
export function resolveWindowsLaunchSpec(
  file: string,
  args: readonly string[],
  env: NodeJS.ProcessEnv = process.env,
): LaunchSpec {
  const pathext = (env.PATHEXT ?? ".EXE;.CMD;.BAT;.COM")
    .split(";")
    .map((ext) => ext.trim().toLowerCase())
    .filter(Boolean);
  const trimmedFile = file.replace(/[. ]+$/, "");
  const lowerTrimmed = trimmedFile.toLowerCase();
  const hasKnownExt = pathext.some((ext) =>
    lowerTrimmed.endsWith(ext.startsWith(".") ? ext : `.${ext}`),
  );

  let resolvedFile = file;
  if (!hasKnownExt) {
    if (file.includes("/") || file.includes("\\")) {
      resolvedFile = resolvePathWithPathext(file, env, true) ?? file;
    } else {
      const names = candidateNames(file, env, true);
      for (const dir of pathEntries(env)) {
        const hit = names
          .map((n) => path.join(dir, n))
          .find((candidate) => isExecutableFile(candidate, true));
        if (hit) {
          resolvedFile = hit;
          break;
        }
      }
    }
  }

  const normalizedResolved = resolvedFile.replace(/[. ]+$/, "");
  if (!/\.(cmd|bat)$/i.test(normalizedResolved)) {
    return { command: resolvedFile, argv: [...args], verbatim: false };
  }

  if (/\.cmd$/i.test(normalizedResolved)) {
    const nodeScript = resolveNodeScriptFromCmd(resolvedFile);
    if (nodeScript) {
      return { command: process.execPath, argv: [nodeScript, ...args], verbatim: false };
    }
  }

  for (const part of [resolvedFile, ...args]) {
    if (WINDOWS_CMD_UNSAFE_CHARS.test(part) || part.endsWith("\\")) {
      const error = new Error(
        "Unsafe metacharacters or trailing backslashes are not allowed in Windows batch command arguments.",
      ) as NodeJS.ErrnoException;
      error.code = "ERR_INVALID_ARG_VALUE";
      return { error };
    }
  }

  const comspec = env.ComSpec ?? env.COMSPEC ?? "cmd.exe";
  // Prefix with `call` and omit `/s` so `cmd.exe /d /c` never performs quote-stripping inversion.
  const line = ["call", quoteCmdArg(resolvedFile), ...args.map(quoteCmdArg)].join(" ");
  return { command: comspec, argv: ["/d", "/c", line], verbatim: true };
}

/**
 * Safe argv-based async process runner.
 * Caps stdout/stderr buffers, resolves Windows `.cmd` Node shims directly to
 * `process.execPath`, rejects unsafe batch metacharacters, and resolves promptly on timeout.
 */
export function runProcess(
  file: string,
  args: readonly string[],
  options: RunProcessOptions = {},
): Promise<RunProcessResult> {
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const maxBufferBytes = options.maxBufferBytes ?? DEFAULT_MAX_BUFFER_BYTES;
  const env = buildChildEnv(
    options.trustTier ?? "trusted",
    options.env ?? process.env,
    options.allowExtraEnv ? { allowExtraEnv: options.allowExtraEnv } : {},
  );
  const isWindows = process.platform === "win32";

  const launch = isWindows
    ? resolveWindowsLaunchSpec(file, args, env)
    : { command: file, argv: [...args], verbatim: false };

  if ("error" in launch) {
    return Promise.resolve({
      exitCode: 1,
      stdout: "",
      stderr: "",
      spawnError: launch.error,
      timedOut: false,
    });
  }

  return new Promise((resolve) => {
    let settled = false;
    let timedOut = false;
    const stdoutChunks: Buffer[] = [];
    const stderrChunks: Buffer[] = [];
    let stdoutBytes = 0;
    let stderrBytes = 0;

    const child = spawn(launch.command, launch.argv, {
      cwd: options.cwd,
      stdio: options.stdio === "inherit-stderr" ? ["ignore", 2, 2] : ["ignore", "pipe", "pipe"],
      env,
      shell: false,
      windowsHide: true,
      ...(launch.verbatim ? { windowsVerbatimArguments: true } : {}),
    });

    const finish = (result: RunProcessResult): void => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(result);
    };

    const currentStdout = () => Buffer.concat(stdoutChunks).toString("utf-8");
    const currentStderr = () => Buffer.concat(stderrChunks).toString("utf-8");

    const killChild = (): void => {
      try {
        child.kill("SIGTERM");
      } catch {
        // Ignore if process already exited.
      }
      setTimeout(() => {
        try {
          child.kill("SIGKILL");
        } catch {
          // Ignore if process already exited.
        }
      }, 1_000).unref();
    };

    const timer = setTimeout(() => {
      timedOut = true;
      child.stdout?.destroy();
      child.stderr?.destroy();
      killChild();
      finish({
        exitCode: 1,
        stdout: currentStdout(),
        stderr: currentStderr(),
        timedOut: true,
      });
    }, timeoutMs);

    const appendChunk = (
      chunks: Buffer[],
      currentBytes: number,
      chunk: Buffer | string,
    ): number => {
      const buf = typeof chunk === "string" ? Buffer.from(chunk, "utf-8") : chunk;
      const remaining = maxBufferBytes - currentBytes;
      if (remaining <= 0) return currentBytes;
      if (buf.length > remaining) {
        chunks.push(buf.subarray(0, remaining));
        return maxBufferBytes;
      }
      chunks.push(buf);
      return currentBytes + buf.length;
    };

    child.stdout?.on("data", (chunk: Buffer | string) => {
      stdoutBytes = appendChunk(stdoutChunks, stdoutBytes, chunk);
    });
    child.stderr?.on("data", (chunk: Buffer | string) => {
      stderrBytes = appendChunk(stderrChunks, stderrBytes, chunk);
    });

    child.on("error", (error: NodeJS.ErrnoException) => {
      finish({
        exitCode: 1,
        stdout: currentStdout(),
        stderr: currentStderr(),
        spawnError: error,
        timedOut,
      });
    });

    child.on("close", (code) => {
      finish({
        exitCode: code ?? 1,
        stdout: currentStdout(),
        stderr: currentStderr(),
        timedOut,
      });
    });
  });
}

/**
 * Synchronous sibling of `runProcess` sharing the same trust-tiered env allowlist,
 * Windows `.cmd` shim resolution, and `shell: false` execution.
 */
export function runProcessSync(
  file: string,
  args: readonly string[],
  options: RunProcessOptions = {},
): RunProcessResult {
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const maxBufferBytes = options.maxBufferBytes ?? DEFAULT_MAX_BUFFER_BYTES;
  const env = buildChildEnv(
    options.trustTier ?? "trusted",
    options.env ?? process.env,
    options.allowExtraEnv ? { allowExtraEnv: options.allowExtraEnv } : {},
  );
  const isWindows = process.platform === "win32";

  const launch = isWindows
    ? resolveWindowsLaunchSpec(file, args, env)
    : { command: file, argv: [...args], verbatim: false };

  if ("error" in launch) {
    return {
      exitCode: 1,
      stdout: "",
      stderr: "",
      spawnError: launch.error,
      timedOut: false,
    };
  }

  const res = spawnSync(launch.command, launch.argv, {
    cwd: options.cwd,
    encoding: "utf-8",
    timeout: timeoutMs,
    maxBuffer: maxBufferBytes,
    stdio: options.stdio === "inherit-stderr" ? ["ignore", 2, 2] : ["ignore", "pipe", "pipe"],
    env,
    shell: false,
    windowsHide: true,
    ...(launch.verbatim ? { windowsVerbatimArguments: true } : {}),
  });

  const timedOut = (res.error as NodeJS.ErrnoException | undefined)?.code === "ETIMEDOUT";
  return {
    exitCode: res.status ?? 1,
    stdout: typeof res.stdout === "string" ? res.stdout : "",
    stderr: typeof res.stderr === "string" ? res.stderr : "",
    ...(res.error ? { spawnError: res.error as NodeJS.ErrnoException } : {}),
    timedOut,
  };
}
