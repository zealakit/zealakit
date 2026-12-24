import type {
  Api3dProviderConfig,
  Host3dYieldHandoff,
  Provider3dMode,
  ResolvedProvider3dMode,
} from "./types.js";

function isSafeEndpoint(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.username || parsed.password) return false;
    if (parsed.protocol === "https:") return true;
    return (
      parsed.protocol === "http:" &&
      (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1")
    );
  } catch {
    return false;
  }
}

export function resolve3dApiConfig(
  env: NodeJS.ProcessEnv = process.env,
): Api3dProviderConfig | null {
  const url = env.ZEALAKIT_3D_API_URL?.trim();
  if (!url || !isSafeEndpoint(url)) return null;
  return {
    endpointUrl: url,
    apiKeyEnvName: "ZEALAKIT_3D_API_KEY",
    hasApiKey: Boolean(env.ZEALAKIT_3D_API_KEY?.trim()),
  };
}

export function resolve3dProviderMode(
  requested: Provider3dMode,
  context: {
    env?: NodeJS.ProcessEnv;
    hasBlender: boolean;
    hostCapabilities?: readonly string[];
  },
): { mode: ResolvedProvider3dMode; reason: string } {
  if (requested === "host") {
    return { mode: "host", reason: "Explicit --provider host requested." };
  }
  if (requested === "local") {
    return {
      mode: "local",
      reason: context.hasBlender
        ? "Explicit --provider local selected with local blender available."
        : "Explicit --provider local requested, but local blender was not detected.",
    };
  }
  if (requested === "api") {
    const apiCfg = resolve3dApiConfig(context.env);
    return {
      mode: "api",
      reason: apiCfg?.hasApiKey
        ? "Explicit --provider api selected (ZEALAKIT_3D_API_KEY)."
        : "Explicit --provider api requested, but ZEALAKIT_3D_API_URL/KEY are not configured.",
    };
  }

  if (context.hasBlender) {
    return { mode: "local", reason: "Local blender detected for procedural glTF/GLB build." };
  }
  const apiCfg = resolve3dApiConfig(context.env);
  if (apiCfg?.hasApiKey) {
    return { mode: "api", reason: "User-configured 3D API detected via ZEALAKIT_3D_API_KEY." };
  }
  const hostHint =
    context.hostCapabilities && context.hostCapabilities.length > 0
      ? ` (host advertises: ${context.hostCapabilities.join(", ")})`
      : "";
  return {
    mode: "host",
    reason: `No local blender or 3D API configured; yielding to host harness${hostHint}.`,
  };
}

export function buildHost3dYieldHandoff(params: {
  reason: string;
  specArtifactPath: string;
  expectedOutputPath: string;
  licensesPath: string;
  scriptPath?: string;
  promptBrief: string;
}): Host3dYieldHandoff {
  return {
    schemaVersion: 1,
    action: "yield-to-host",
    reason: params.reason,
    specArtifactPath: params.specArtifactPath,
    expectedOutputPath: params.expectedOutputPath,
    licensesPath: params.licensesPath,
    ...(params.scriptPath ? { scriptPath: params.scriptPath } : {}),
    promptBrief: params.promptBrief,
    nextVerifyCommands: [
      `zealakit 3d validate ${params.specArtifactPath} --json`,
      `zealakit 3d audit ${params.specArtifactPath} --json`,
      "zealakit 3d doctor --json",
    ],
    approvalRequired: true,
  };
}
