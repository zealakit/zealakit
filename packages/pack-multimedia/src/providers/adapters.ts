import fs from "node:fs";
import path from "node:path";

import { assertPathSegmentsSafe, resolveStagingPath } from "@zealakit/sdk/fs";

import { evaluateMediaQa, probeMultimediaToolchains } from "../index.js";
import { buildHostYieldHandoff, resolveApiConfig, resolveProviderMode } from "./resolver.js";
import { formatCommandPreview, runSafeMediaBinary, validateSafeMediaArgs } from "./safe-runner.js";
import type { MediaExecutionRequest, MediaExecutionResult } from "./types.js";

export type ExecuteMediaOptions = {
  /** Override toolchain presence (useful in tests without requiring ffmpeg). */
  hasFfmpeg?: boolean;
  /** Override fetch for API adapter tests without network access. */
  fetchImpl?: typeof fetch;
  /** Override local runner for unit tests. */
  localRunner?: typeof runSafeMediaBinary;
};

function hasCompleteLicenseEntries(cwd: string, licensesPath: string): boolean {
  try {
    const abs = resolveStagingPath(cwd, licensesPath);
    if (!fs.existsSync(abs)) return false;
    const parsed = JSON.parse(fs.readFileSync(abs, "utf-8")) as { entries?: unknown };
    return Array.isArray(parsed.entries) && parsed.entries.length > 0;
  } catch {
    return false;
  }
}

/**
 * Execute or preview a multimedia request through the resolved provider adapter.
 * Safe by default: never executes without `execute: true && yes: true`.
 */
export async function executeMediaRequest(
  request: MediaExecutionRequest,
  options: ExecuteMediaOptions = {},
): Promise<MediaExecutionResult> {
  const env = request.env ?? process.env;
  const hasFfmpeg =
    options.hasFfmpeg ??
    probeMultimediaToolchains().some((t) => t.tool === "ffmpeg" && t.installed);
  const resolved = resolveProviderMode(request.kind, request.provider, {
    env,
    hasFfmpeg,
    hostCapabilities: request.hostCapabilities,
  });

  const commandOutputArg =
    request.commandSpec && request.commandSpec.args.length > 0
      ? request.commandSpec.args[request.commandSpec.args.length - 1]
      : undefined;
  const relOutDir = path.relative(request.cwd, request.outDir).replace(/\\/g, "/") || ".";
  const expectedOutputPath =
    request.outputFile ??
    (commandOutputArg && !commandOutputArg.startsWith("-") ? commandOutputArg : undefined) ??
    path.posix.join(
      relOutDir,
      request.kind === "image"
        ? "images/output.png"
        : request.kind === "video"
          ? "final/master.mp4"
          : "audio/vo-master.wav",
    );

  const commandPreview = request.commandSpec
    ? formatCommandPreview(request.commandSpec.binary, request.commandSpec.args)
    : undefined;

  const makeHandoff = (reason: string) =>
    buildHostYieldHandoff({
      kind: request.kind,
      reason,
      specArtifactPath: request.specArtifactPath,
      expectedOutputPath,
      licensesPath: request.licensesPath,
      promptBrief: request.promptBrief,
    });

  function redactEndpointUrl(rawUrl: string): string {
    try {
      const parsed = new URL(rawUrl);
      return `${parsed.origin}${parsed.pathname}`;
    } catch {
      return "[invalid-url]";
    }
  }

  async function readBoundedText(response: Response, maxBytes: number): Promise<string> {
    const lenHeader = response.headers.get("content-length");
    if (lenHeader) {
      const parsedLen = Number.parseInt(lenHeader, 10);
      if (Number.isFinite(parsedLen) && parsedLen > maxBytes) {
        throw new Error(`API response exceeds ${maxBytes} bytes limit.`);
      }
    }
    const reader = response.body?.getReader?.();
    if (!reader) {
      const text = await response.text();
      return text.slice(0, maxBytes);
    }
    const decoder = new TextDecoder();
    let bytes = 0;
    let out = "";
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      bytes += value.byteLength;
      if (bytes > maxBytes) {
        await reader.cancel();
        throw new Error(`API response exceeds ${maxBytes} bytes limit.`);
      }
      out += decoder.decode(value, { stream: true });
    }
    out += decoder.decode();
    return out;
  }

  function redactEndpointUrl(rawUrl: string): string {
    try {
      const parsed = new URL(rawUrl);
      return `${parsed.origin}${parsed.pathname}`;
    } catch {
      return "[invalid-url]";
    }
  }

  async function readBoundedText(response: Response, maxBytes: number): Promise<string> {
    const lenHeader = response.headers.get("content-length");
    if (lenHeader) {
      const parsedLen = Number.parseInt(lenHeader, 10);
      if (Number.isFinite(parsedLen) && parsedLen > maxBytes) {
        throw new Error(`API response exceeds ${maxBytes} bytes limit.`);
      }
    }
    const reader = response.body?.getReader?.();
    if (!reader) {
      const text = await response.text();
      return text.slice(0, maxBytes);
    }
    const decoder = new TextDecoder();
    let bytes = 0;
    let out = "";
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      bytes += value.byteLength;
      if (bytes > maxBytes) {
        await reader.cancel();
        throw new Error(`API response exceeds ${maxBytes} bytes limit.`);
      }
      out += decoder.decode(value, { stream: true });
    }
    out += decoder.decode();
    return out;
  }

  // Always compute apiNotice if API mode is selected.
  const apiCfg = resolved.mode === "api" ? resolveApiConfig(request.kind, env) : null;
  const apiNotice = apiCfg
    ? {
        endpointUrl: redactEndpointUrl(apiCfg.endpointUrl),
        apiKeyEnvName: apiCfg.apiKeyEnvName,
        costNotice:
          "External API call may incur usage charges. Confirm destination, prompt, and output path before passing --execute --yes.",
      }
    : undefined;

  // 1. Safe preview / plan mode (default when --execute is omitted).
  if (!request.execute) {
    return {
      status: "planned",
      provider: resolved.mode,
      approvalRequired: true,
      ...(commandPreview ? { commandPreview } : {}),
      ...(apiNotice ? { apiNotice } : {}),
      ...(resolved.mode === "host" ? { hostHandoff: makeHandoff(resolved.reason) } : {}),
      outputPath: expectedOutputPath,
    };
  }

  // 2. Host-First Yielding requires no local execution; hand off cleanly.
  if (resolved.mode === "host") {
    return {
      status: "yielded-to-host",
      provider: "host",
      approvalRequired: true,
      hostHandoff: makeHandoff(resolved.reason),
      outputPath: expectedOutputPath,
    };
  }

  // 3. Explicit confirmation gate before running local binaries or external APIs.
  if (!request.yes) {
    return {
      status: "approval-required",
      provider: resolved.mode,
      approvalRequired: true,
      ...(commandPreview ? { commandPreview } : {}),
      ...(apiNotice ? { apiNotice } : {}),
      outputPath: expectedOutputPath,
      error:
        "Execution paused at approval gate. Review the preview and re-run with --execute --yes.",
    };
  }

  // 4. Local FFmpeg/FFprobe runner (`shell: false`, strict arg validation).
  if (resolved.mode === "local") {
    if (!request.commandSpec) {
      return {
        status: "failed",
        provider: "local",
        approvalRequired: true,
        error: `No local command specification available for '${request.kind}'. Use --provider host or --provider api.`,
      };
    }
    if (!hasFfmpeg && !options.localRunner) {
      return {
        status: "yielded-to-host",
        provider: "host",
        approvalRequired: true,
        hostHandoff: makeHandoff(
          "Local ffmpeg is not installed; handing off to host harness instead of installing silently.",
        ),
        outputPath: expectedOutputPath,
      };
    }
    const validation = validateSafeMediaArgs(
      request.commandSpec.binary,
      request.commandSpec.args,
      request.cwd,
    );
    if (!validation.ok) {
      return {
        status: "failed",
        provider: "local",
        approvalRequired: true,
        commandPreview,
        error: validation.errors.join(" "),
      };
    }
    const outArg = request.commandSpec.args[request.commandSpec.args.length - 1];
    if (outArg && !outArg.startsWith("-") && outArg !== "/dev/null") {
      try {
        const resolvedOut = resolveStagingPath(request.cwd, outArg);
        assertPathSegmentsSafe(request.cwd, resolvedOut, {
          refuseLeafSymlink: true,
          label: outArg,
        });
        fs.mkdirSync(path.dirname(resolvedOut), { recursive: true });
      } catch (err) {
        return {
          status: "failed",
          provider: "local",
          approvalRequired: true,
          commandPreview,
          error: err instanceof Error ? err.message : String(err),
        };
      }
    }
    const runner = options.localRunner ?? runSafeMediaBinary;
    const res = runner(request.commandSpec.binary, request.commandSpec.args, {
      cwd: request.cwd,
      allowedRoot: request.cwd,
      timeoutMs: request.timeoutMs ?? 120_000,
      env,
    });
    const licensesComplete = hasCompleteLicenseEntries(request.cwd, request.licensesPath);
    return {
      status: res.ok ? "executed" : "failed",
      provider: "local",
      approvalRequired: true,
      commandPreview,
      outputPath: expectedOutputPath,
      exitCode: res.exitCode,
      stdout: res.stdout,
      stderr: res.stderr,
      ...(res.errors.length > 0 ? { error: res.errors.join(" ") } : {}),
      ...(res.ok
        ? { qaReport: evaluateMediaQa({ licenseEntriesComplete: licensesComplete }) }
        : {}),
    };
  }

  // 5. Optional user-configured HTTP API adapter (never logs key, bounded timeout).
  if (!apiCfg || !apiCfg.hasApiKey) {
    return {
      status: "failed",
      provider: "api",
      approvalRequired: true,
      error:
        "Missing HTTPS API endpoint and/or API key environment variable (ZEALAKIT_MEDIA_API_URL + ZEALAKIT_MEDIA_API_KEY or kind-specific ZEALAKIT_<KIND>_API_URL + ZEALAKIT_<KIND>_API_KEY).",
    };
  }

  const fetchImpl = options.fetchImpl ?? globalThis.fetch;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), request.timeoutMs ?? 30_000);
  try {
    const response = await fetchImpl(apiCfg.endpointUrl, {
      method: "POST",
      redirect: "error",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${env[apiCfg.apiKeyEnvName] ?? ""}`,
      },
      body: JSON.stringify({
        kind: request.kind,
        prompt: request.promptBrief,
        outputPath: expectedOutputPath,
        gameAsset: request.gameAsset === true,
      }),
      signal: controller.signal,
    });
    const text = await readBoundedText(response, 256 * 1024);
    return {
      status: response.ok ? "executed" : "failed",
      provider: "api",
      approvalRequired: true,
      apiNotice,
      outputPath: expectedOutputPath,
      exitCode: response.ok ? 0 : 1,
      stdout: response.ok ? text.slice(0, 4096) : undefined,
      ...(response.ok ? {} : { error: `API returned HTTP ${response.status}.` }),
    };
  } catch (err) {
    return {
      status: "failed",
      provider: "api",
      approvalRequired: true,
      apiNotice,
      error: err instanceof Error ? err.message : String(err),
    };
  } finally {
    clearTimeout(timer);
  }
}
