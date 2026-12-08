import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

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
    return isExecutableFile(name, isWindows) ? name : undefined;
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

function quoteCmdArg(arg: string): string {
  // Quote conservatively for `cmd.exe /d /s /c` so metacharacters cannot inject commands.
  const escaped = arg.replace(/(\\*)"/g, '$1$1\\"').replace(/(\\+)$/, "$1$1");
  return `"${escaped}"`;
}

function buildWindowsCmdSpec(
  file: string,
  args: readonly string[],
  env: NodeJS.ProcessEnv,
): { command: string; argv: string[]; verbatim: boolean } {
  const comspec = env.ComSpec ?? env.COMSPEC ?? "cmd.exe";
  const line = [quoteCmdArg(file), ...args.map(quoteCmdArg)].join(" ");
  return { command: comspec, argv: ["/d", "/s", "/c", line], verbatim: true };
}

/**
 * Safe argv-based async process runner.
 * Caps stdout/stderr buffers, handles Windows `.cmd`/`.bat` shims without
 * generic shell string interpolation, and resolves promptly on timeout.
 */
export function runProcess(
  file: string,
  args: readonly string[],
  options: RunProcessOptions = {},
): Promise<RunProcessResult> {
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const maxBufferBytes = options.maxBufferBytes ?? DEFAULT_MAX_BUFFER_BYTES;
  const env = options.env ?? process.env;
  const isWindows = process.platform === "win32";

  if (isWindows && /\.(cmd|bat)$/i.test(file)) {
    for (const part of [file, ...args]) {
      if (/[\r\n]/.test(part)) {
        const spawnError = new Error(
          "Newlines are not allowed in Windows batch command arguments.",
        ) as NodeJS.ErrnoException;
        return Promise.resolve({
          exitCode: 1,
          stdout: "",
          stderr: "",
          spawnError,
          timedOut: false,
        });
      }
    }
  }

  return new Promise((resolve) => {
    let settled = false;
    let timedOut = false;
    const stdoutChunks: Buffer[] = [];
    const stderrChunks: Buffer[] = [];
    let stdoutBytes = 0;
    let stderrBytes = 0;

    const useWinCmd = isWindows && /\.(cmd|bat)$/i.test(file);
    const launch = useWinCmd
      ? buildWindowsCmdSpec(file, args, env)
      : { command: file, argv: [...args], verbatim: false };

    const child = spawn(launch.command, launch.argv, {
      cwd: options.cwd,
      stdio: options.stdio === "inherit-stderr" ? ["ignore", 2, 2] : ["ignore", "pipe", "pipe"],
      env,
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
