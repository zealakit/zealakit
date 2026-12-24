import { type ProcessTrustTier } from "../security/env-isolation.js";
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
/**
 * Resolve an executable on `PATH` without spawning a shell (`which` / `where`).
 * Strips surrounding quotes from `PATH` entries and prefers `PATHEXT` files on Windows.
 */
export declare function resolveExecutable(name: string, env?: NodeJS.ProcessEnv): string | undefined;
export type LaunchSpec = {
    command: string;
    argv: string[];
    verbatim: boolean;
} | {
    error: NodeJS.ErrnoException;
};
/**
 * Resolve a safe launch specification for Windows executables and `.cmd`/`.bat` shims.
 * Resolves Node JS CLI shims directly to `process.execPath` to avoid `cmd.exe`, and
 * rejects shell metacharacters (`&|%!^<>"\r\n`) or trailing `\` when a `.cmd`/`.bat` fallback is required.
 */
export declare function resolveWindowsLaunchSpec(file: string, args: readonly string[], env?: NodeJS.ProcessEnv): LaunchSpec;
/**
 * Safe argv-based async process runner.
 * Caps stdout/stderr buffers, resolves Windows `.cmd` Node shims directly to
 * `process.execPath`, rejects unsafe batch metacharacters, and resolves promptly on timeout.
 */
export declare function runProcess(file: string, args: readonly string[], options?: RunProcessOptions): Promise<RunProcessResult>;
/**
 * Synchronous sibling of `runProcess` sharing the same trust-tiered env allowlist,
 * Windows `.cmd` shim resolution, and `shell: false` execution.
 */
export declare function runProcessSync(file: string, args: readonly string[], options?: RunProcessOptions): RunProcessResult;
