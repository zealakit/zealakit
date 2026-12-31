import fs from "node:fs";

import { resolveStagingPath } from "@zealakit/zlk-sdk/fs";

import { audit3dBudget, probe3dToolchains } from "../index.js";
import { buildHost3dYieldHandoff, resolve3dApiConfig, resolve3dProviderMode } from "./resolver.js";
import { format3dCommandPreview, runSafe3dBinary, validateSafe3dArgs } from "./safe-runner.js";
import type { Scene3dExecutionRequest, Scene3dExecutionResult } from "./types.js";

export type Execute3dOptions = {
  hasBlender?: boolean;
  fetchImpl?: typeof fetch;
  localRunner?: typeof runSafe3dBinary;
};

/**
 * Execute or preview a 3D build request through the resolved provider adapter.
 * Safe by default: never executes without `execute: true && yes: true`.
 */
export async function execute3dRequest(
  request: Scene3dExecutionRequest,
  options: Execute3dOptions = {},
): Promise<Scene3dExecutionResult> {
  const env = request.env ?? process.env;
  const hasBlender =
    options.hasBlender ?? probe3dToolchains().some((t) => t.tool === "blender" && t.installed);
  const resolved = resolve3dProviderMode(request.provider, {
    env,
    hasBlender,
    hostCapabilities: request.hostCapabilities,
  });

  const commandPreview = request.commandSpec
    ? format3dCommandPreview(request.commandSpec.binary, request.commandSpec.args)
    : undefined;

  const makeHandoff = (reason: string) =>
    buildHost3dYieldHandoff({
      reason,
      specArtifactPath: request.specArtifactPath,
      expectedOutputPath: request.expectedOutputPath,
      licensesPath: request.licensesPath,
      scriptPath: request.scriptPath,
      promptBrief: request.promptBrief,
    });

  const apiCfg = resolved.mode === "api" ? resolve3dApiConfig(env) : null;
  const redactEndpointUrl = (rawUrl: string): string => {
    try {
      const parsed = new URL(rawUrl);
      return `${parsed.origin}${parsed.pathname}`;
    } catch {
      return "[invalid-url]";
    }
  };
  const apiNotice = apiCfg
    ? {
        endpointUrl: redactEndpointUrl(apiCfg.endpointUrl),
        apiKeyEnvName: apiCfg.apiKeyEnvName,
        costNotice:
          "External 3D generation/rigging API call may incur charges. Confirm endpoint, prompt, and output path before passing --execute --yes.",
      }
    : undefined;

  if (!request.execute) {
    return {
      status: "planned",
      provider: resolved.mode,
      approvalRequired: true,
      ...(commandPreview ? { commandPreview } : {}),
      ...(apiNotice ? { apiNotice } : {}),
      ...(resolved.mode === "host" ? { hostHandoff: makeHandoff(resolved.reason) } : {}),
      outputPath: request.expectedOutputPath,
    };
  }

  if (resolved.mode === "host") {
    return {
      status: "yielded-to-host",
      provider: "host",
      approvalRequired: true,
      hostHandoff: makeHandoff(resolved.reason),
      outputPath: request.expectedOutputPath,
    };
  }

  if (!request.yes) {
    return {
      status: "approval-required",
      provider: resolved.mode,
      approvalRequired: true,
      ...(commandPreview ? { commandPreview } : {}),
      ...(apiNotice ? { apiNotice } : {}),
      outputPath: request.expectedOutputPath,
      error:
        "Execution paused at approval gate. Review the preview and re-run with --execute --yes.",
    };
  }

  if (resolved.mode === "local") {
    if (!hasBlender && !options.localRunner) {
      return {
        status: "yielded-to-host",
        provider: "host",
        approvalRequired: true,
        hostHandoff: makeHandoff(
          "Local blender is not installed; handing off to host harness instead of installing silently.",
        ),
        outputPath: request.expectedOutputPath,
      };
    }
    if (!request.commandSpec) {
      return {
        status: "failed",
        provider: "local",
        approvalRequired: true,
        error: "No local Blender command specification provided.",
      };
    }
    const check = validateSafe3dArgs(
      request.commandSpec.binary,
      request.commandSpec.args,
      request.cwd,
    );
    if (!check.ok) {
      return {
        status: "failed",
        provider: "local",
        approvalRequired: true,
        commandPreview,
        error: check.errors.join(" "),
      };
    }
    if (request.scriptPath && !options.localRunner) {
      try {
        const scriptAbs = resolveStagingPath(request.cwd, request.scriptPath);
        if (!fs.existsSync(scriptAbs)) {
          return {
            status: "failed",
            provider: "local",
            approvalRequired: true,
            commandPreview,
            error: `Blender script not found at '${request.scriptPath}'. Pass --init to generate it first.`,
          };
        }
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
    const runner = options.localRunner ?? runSafe3dBinary;
    const res = runner(request.commandSpec.binary, request.commandSpec.args, {
      cwd: request.cwd,
      allowedRoot: request.cwd,
      timeoutMs: request.timeoutMs ?? 120_000,
      env,
    });
    return {
      status: res.ok ? "executed" : "failed",
      provider: "local",
      approvalRequired: true,
      commandPreview,
      outputPath: request.expectedOutputPath,
      exitCode: res.exitCode,
      stdout: res.stdout,
      stderr: res.stderr,
      ...(res.errors.length > 0 ? { error: res.errors.join(" ") } : {}),
      ...(res.ok && request.scene ? { auditReport: audit3dBudget(request.scene) } : {}),
    };
  }

  if (!apiCfg || !apiCfg.hasApiKey) {
    return {
      status: "failed",
      provider: "api",
      approvalRequired: true,
      error: "Missing ZEALAKIT_3D_API_URL (HTTPS) and/or ZEALAKIT_3D_API_KEY env vars.",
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
        prompt: request.promptBrief,
        outputPath: request.expectedOutputPath,
      }),
      signal: controller.signal,
    });
    const lenHeader = response.headers.get("content-length");
    if (lenHeader) {
      const parsedLen = Number.parseInt(lenHeader, 10);
      if (Number.isFinite(parsedLen) && parsedLen > 256 * 1024) {
        throw new Error("API response exceeds 262144 bytes limit.");
      }
    }
    const reader = response.body?.getReader?.();
    let text = "";
    if (!reader) {
      text = (await response.text()).slice(0, 256 * 1024);
    } else {
      const decoder = new TextDecoder();
      let bytes = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (!value) continue;
        bytes += value.byteLength;
        if (bytes > 256 * 1024) {
          await reader.cancel();
          throw new Error("API response exceeds 262144 bytes limit.");
        }
        text += decoder.decode(value, { stream: true });
      }
      text += decoder.decode();
    }
    return {
      status: response.ok ? "executed" : "failed",
      provider: "api",
      approvalRequired: true,
      apiNotice,
      outputPath: request.expectedOutputPath,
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
