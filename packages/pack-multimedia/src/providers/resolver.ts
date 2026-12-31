import type { MultimediaKind } from "../index.js";
import type {
  ApiProviderConfig,
  HostYieldHandoff,
  ProviderMode,
  ResolvedProviderMode,
} from "./types.js";

function isSafeApiEndpoint(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.username || parsed.password) return false;
    if (parsed.protocol === "https:") return true;
    if (
      parsed.protocol === "http:" &&
      (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1")
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

/**
 * Inspect user-configured environment variables for an optional HTTP generation API.
 * Never hardcodes endpoints or credentials.
 */
export function resolveApiConfig(
  kind: MultimediaKind,
  env: NodeJS.ProcessEnv = process.env,
): ApiProviderConfig | null {
  const upper = kind.toUpperCase();
  const kindUrl = env[`ZEALAKIT_${upper}_API_URL`]?.trim();
  const kindKeyEnv = `ZEALAKIT_${upper}_API_KEY`;
  if (kindUrl && isSafeApiEndpoint(kindUrl)) {
    return {
      endpointUrl: kindUrl,
      apiKeyEnvName: kindKeyEnv,
      hasApiKey: Boolean(env[kindKeyEnv]?.trim()),
      source: "kind-env",
    };
  }

  const sharedUrl = env.ZEALAKIT_MEDIA_API_URL?.trim();
  const sharedKeyEnv = "ZEALAKIT_MEDIA_API_KEY";
  if (sharedUrl && isSafeApiEndpoint(sharedUrl)) {
    return {
      endpointUrl: sharedUrl,
      apiKeyEnvName: sharedKeyEnv,
      hasApiKey: Boolean(env[sharedKeyEnv]?.trim()),
      source: "shared-env",
    };
  }

  return null;
}

export function resolveProviderMode(
  kind: MultimediaKind,
  requested: ProviderMode,
  context: {
    env?: NodeJS.ProcessEnv;
    hasFfmpeg: boolean;
    hostCapabilities?: readonly string[];
  },
): { mode: ResolvedProviderMode; reason: string } {
  if (requested === "host") {
    return { mode: "host", reason: "Explicit --provider host requested." };
  }
  if (requested === "local") {
    return {
      mode: "local",
      reason: context.hasFfmpeg
        ? "Explicit --provider local selected with local ffmpeg available."
        : "Explicit --provider local requested, but local ffmpeg was not detected.",
    };
  }
  if (requested === "api") {
    const apiCfg = resolveApiConfig(kind, context.env);
    return {
      mode: "api",
      reason: apiCfg?.hasApiKey
        ? `Explicit --provider api selected (${apiCfg.apiKeyEnvName}).`
        : "Explicit --provider api requested, but no HTTPS endpoint + API key env vars are configured.",
    };
  }

  // Automatic resolution: prefer local ffmpeg for video/audio, then configured API, else host yield.
  if ((kind === "video" || kind === "audio") && context.hasFfmpeg) {
    return { mode: "local", reason: "Local ffmpeg detected for deterministic processing." };
  }
  const apiCfg = resolveApiConfig(kind, context.env);
  if (apiCfg?.hasApiKey) {
    return {
      mode: "api",
      reason: `User-configured API endpoint detected via ${apiCfg.apiKeyEnvName}.`,
    };
  }
  const hostCapHint =
    context.hostCapabilities && context.hostCapabilities.length > 0
      ? ` (host advertises: ${context.hostCapabilities.join(", ")})`
      : "";
  return {
    mode: "host",
    reason: `No local ffmpeg or API credentials configured; yielding to host harness${hostCapHint}.`,
  };
}

export function buildHostYieldHandoff(params: {
  kind: MultimediaKind;
  reason: string;
  specArtifactPath: string;
  expectedOutputPath: string;
  licensesPath: string;
  promptBrief: string;
}): HostYieldHandoff {
  const validateCmd =
    params.kind === "video"
      ? `zealakit video validate ${params.specArtifactPath} --json`
      : `zealakit ${params.kind} --json`;
  return {
    schemaVersion: 1,
    action: "yield-to-host",
    kind: params.kind,
    reason: params.reason,
    specArtifactPath: params.specArtifactPath,
    expectedOutputPath: params.expectedOutputPath,
    licensesPath: params.licensesPath,
    promptBrief: params.promptBrief,
    nextVerifyCommands: [validateCmd, `zealakit ${params.kind} doctor --json`],
    approvalRequired: true,
  };
}
