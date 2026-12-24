import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { buildChildEnv } from "../security/env-isolation.js";
const DEFAULT_TIMEOUT_MS = 5_000;
const DEFAULT_MAX_BUFFER_BYTES = 1024 * 1024;
function pathEntries(env) {
    const raw = env.PATH ?? env.Path ?? "";
    return raw
        .split(path.delimiter)
        .map((entry) => entry.trim().replace(/^"(.*)"$/, "$1"))
        .filter((entry) => entry.length > 0);
}
function candidateNames(name, env, isWindows) {
    if (!isWindows)
        return [name];
    const pathext = (env.PATHEXT ?? ".EXE;.CMD;.BAT;.COM")
        .split(";")
        .map((ext) => ext.trim())
        .filter(Boolean);
    const names = new Set();
    const lower = name.toLowerCase();
    const hasKnownExt = pathext.some((ext) => lower.endsWith(ext.toLowerCase()));
    if (hasKnownExt)
        names.add(name);
    // Prefer Windows executable extensions over extensionless POSIX shims on Windows.
    for (const ext of pathext) {
        const normalized = ext.startsWith(".") ? ext : `.${ext}`;
        names.add(`${name}${normalized.toLowerCase()}`);
        names.add(`${name}${normalized}`);
    }
    names.add(name);
    return [...names];
}
function isExecutableFile(filePath, isWindows) {
    try {
        const stat = fs.statSync(filePath);
        if (!stat.isFile())
            return false;
        if (isWindows)
            return true;
        fs.accessSync(filePath, fs.constants.X_OK);
        return true;
    }
    catch {
        return false;
    }
}
function resolvePathWithPathext(file, env, isWindows) {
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
        if (isExecutableFile(candidate, true))
            return candidate;
    }
    return undefined;
}
/**
 * Resolve an executable on `PATH` without spawning a shell (`which` / `where`).
 * Strips surrounding quotes from `PATH` entries and prefers `PATHEXT` files on Windows.
 */
export function resolveExecutable(name, env = process.env) {
    if (!name)
        return undefined;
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
function quoteCmdArg(arg) {
    // All `"`, `&|%!^<>`, newlines, and trailing `\` are rejected before reaching this helper.
    return `"${arg}"`;
}
function resolveNodeScriptFromCmd(cmdPath) {
    try {
        const stat = fs.statSync(cmdPath);
        if (!stat.isFile() || stat.size > 65_536)
            return undefined;
        const content = fs.readFileSync(cmdPath, "utf-8");
        const lines = content.split(/\r?\n/);
        for (const line of lines) {
            // Only shortcut shims that invoke Node directly on a %dp0% script and forward `%*` verbatim.
            const match = line.match(/^\s*(?:@?CALL\s+)?(?:"%_prog%"|"%~dp0[^"]*node\.exe"|node(?:\.exe)?)\s+["']?(?:%~dp0|%dp0%)[\\/]([^"'\r\n]+?\.(?:mjs|cjs|js))["']?\s+%\*\s*$/i);
            if (!match?.[1])
                continue;
            const rel = match[1].replace(/\\/g, path.sep);
            if (rel.includes("%"))
                continue;
            const candidate = path.resolve(path.dirname(cmdPath), rel);
            try {
                if (fs.statSync(candidate).isFile()) {
                    return candidate;
                }
            }
            catch {
                continue;
            }
        }
    }
    catch {
        return undefined;
    }
    return undefined;
}
/**
 * Resolve a safe launch specification for Windows executables and `.cmd`/`.bat` shims.
 * Resolves Node JS CLI shims directly to `process.execPath` to avoid `cmd.exe`, and
 * rejects shell metacharacters (`&|%!^<>"\r\n`) or trailing `\` when a `.cmd`/`.bat` fallback is required.
 */
export function resolveWindowsLaunchSpec(file, args, env = process.env) {
    const pathext = (env.PATHEXT ?? ".EXE;.CMD;.BAT;.COM")
        .split(";")
        .map((ext) => ext.trim().toLowerCase())
        .filter(Boolean);
    const trimmedFile = file.replace(/[. ]+$/, "");
    const lowerTrimmed = trimmedFile.toLowerCase();
    const hasKnownExt = pathext.some((ext) => lowerTrimmed.endsWith(ext.startsWith(".") ? ext : `.${ext}`));
    let resolvedFile = file;
    if (!hasKnownExt) {
        if (file.includes("/") || file.includes("\\")) {
            resolvedFile = resolvePathWithPathext(file, env, true) ?? file;
        }
        else {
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
            const error = new Error("Unsafe metacharacters or trailing backslashes are not allowed in Windows batch command arguments.");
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
export function runProcess(file, args, options = {}) {
    const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    const maxBufferBytes = options.maxBufferBytes ?? DEFAULT_MAX_BUFFER_BYTES;
    const env = buildChildEnv(options.trustTier ?? "trusted", options.env ?? process.env, options.allowExtraEnv ? { allowExtraEnv: options.allowExtraEnv } : {});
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
        const stdoutChunks = [];
        const stderrChunks = [];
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
        const finish = (result) => {
            if (settled)
                return;
            settled = true;
            clearTimeout(timer);
            resolve(result);
        };
        const currentStdout = () => Buffer.concat(stdoutChunks).toString("utf-8");
        const currentStderr = () => Buffer.concat(stderrChunks).toString("utf-8");
        const killChild = () => {
            try {
                child.kill("SIGTERM");
            }
            catch {
                // Ignore if process already exited.
            }
            setTimeout(() => {
                try {
                    child.kill("SIGKILL");
                }
                catch {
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
        const appendChunk = (chunks, currentBytes, chunk) => {
            const buf = typeof chunk === "string" ? Buffer.from(chunk, "utf-8") : chunk;
            const remaining = maxBufferBytes - currentBytes;
            if (remaining <= 0)
                return currentBytes;
            if (buf.length > remaining) {
                chunks.push(buf.subarray(0, remaining));
                return maxBufferBytes;
            }
            chunks.push(buf);
            return currentBytes + buf.length;
        };
        child.stdout?.on("data", (chunk) => {
            stdoutBytes = appendChunk(stdoutChunks, stdoutBytes, chunk);
        });
        child.stderr?.on("data", (chunk) => {
            stderrBytes = appendChunk(stderrChunks, stderrBytes, chunk);
        });
        child.on("error", (error) => {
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
export function runProcessSync(file, args, options = {}) {
    const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    const maxBufferBytes = options.maxBufferBytes ?? DEFAULT_MAX_BUFFER_BYTES;
    const env = buildChildEnv(options.trustTier ?? "trusted", options.env ?? process.env, options.allowExtraEnv ? { allowExtraEnv: options.allowExtraEnv } : {});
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
    const timedOut = res.error?.code === "ETIMEDOUT";
    return {
        exitCode: res.status ?? 1,
        stdout: typeof res.stdout === "string" ? res.stdout : "",
        stderr: typeof res.stderr === "string" ? res.stderr : "",
        ...(res.error ? { spawnError: res.error } : {}),
        timedOut,
    };
}
