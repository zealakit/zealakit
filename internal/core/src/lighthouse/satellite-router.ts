import { buildChildEnv, runProcess, type RunProcessResult } from "@zealakit/zlk-sdk";
import {
  resolveInstalledSatellite,
  type ResolveSatelliteOptions,
  SATELLITE_ALLOWLIST,
  type SatelliteId,
  type SatellitePackageName,
  type SatelliteResolution,
} from "@zealakit/zlk-sdk/satellite";

import { KIT_VERSION } from "../scaffold/paths.js";

export type LoadedSatelliteSummary = {
  id: SatelliteId;
  packageName: SatellitePackageName;
  installed: boolean;
  version?: string;
  source?: string;
  status: "ready" | "not-installed" | "error";
  errorCode?: string;
  reason?: string;
};

export type MissingSatellitePayload = {
  ok: false;
  error: "satellite_missing";
  satellite: SatellitePackageName;
  command: string;
  installHint: string;
  npxFallback: string;
};

const SATELLITE_LABELS: Record<SatelliteId, { label: string; analyticFallback: string }> = {
  coding: {
    label: "coding scaffolding",
    analyticFallback: "Continue with analytic artifacts only (`brd.md`, `spec.md`, `plan.md`)",
  },
  uxui: {
    label: "text-only UX/UI specs",
    analyticFallback: "Continue with analytic artifacts only (`brd.md`, `spec.md`, `plan.md`)",
  },
  multimedia: {
    label: "multimedia asset pipelines",
    analyticFallback: "Skip the media step and keep text/spec artifacts only",
  },
  "3d": {
    label: "3D scene & mesh pipelines",
    analyticFallback: "Skip the 3D step and keep text/spec artifacts only",
  },
};

export function formatMissingSatelliteGrill(id: SatelliteId, _command: string): string {
  const pkg = SATELLITE_ALLOWLIST[id];
  const meta = SATELLITE_LABELS[id];
  return [
    `[Zealakit] Missing pack ${pkg} for ${meta.label}.`,
    "Confirm next step:",
    `  1. Run: npm i -g ${pkg}`,
    `  2. Yield / use host harness ${id === "coding" ? "coding" : id} tools if available`,
    `  3. ${meta.analyticFallback}`,
  ].join("\n");
}

export function missingSatelliteJson(id: SatelliteId, command: string): MissingSatellitePayload {
  const pkg = SATELLITE_ALLOWLIST[id];
  return {
    ok: false,
    error: "satellite_missing",
    satellite: pkg,
    command,
    installHint: `npm i -g ${pkg}`,
    npxFallback: `npx -p ${pkg} zlk-pack-${id} ${command}`,
  };
}

function debugLog(message: string, env: NodeJS.ProcessEnv = process.env): void {
  if (env.ZEALAKIT_DEBUG?.includes("satellites")) {
    process.stderr.write(`[zealakit:satellites] ${message}\n`);
  }
}

/** Probe all 4 known satellites without negative caching (fresh lookup every call). */
export function listLoadedSatellites(
  options: ResolveSatelliteOptions = {},
): LoadedSatelliteSummary[] {
  const resolvedOpts: ResolveSatelliteOptions = { coreVersion: KIT_VERSION, ...options };
  const ids: SatelliteId[] = ["coding", "uxui", "multimedia", "3d"];
  return ids.map((id) => {
    const res = resolveInstalledSatellite(id, resolvedOpts);
    if (res.ok) {
      debugLog(
        `resolved ${res.packageName}@${res.version} (${res.source}) -> ${res.packageRoot}`,
        options.env,
      );
      return {
        id,
        packageName: res.packageName,
        installed: true,
        version: res.version,
        source: res.source,
        status: "ready",
      };
    }
    debugLog(`unavailable ${res.packageName}: ${res.code} (${res.reason})`, options.env);
    return {
      id,
      packageName: res.packageName,
      installed: false,
      status: res.code === "not-installed" ? "not-installed" : "error",
      errorCode: res.code,
      reason: res.reason,
    };
  });
}

export type DispatchSatelliteResult =
  | {
      dispatched: true;
      resolution: Extract<SatelliteResolution, { ok: true }>;
      result: RunProcessResult;
    }
  | { dispatched: false; resolution: Extract<SatelliteResolution, { ok: false }> };

/**
 * Out-of-process subprocess dispatcher using direct `process.execPath` execution (`shell: false`).
 * Never caches missing satellites so mid-session installs take effect on the very next call.
 */
export async function dispatchSatelliteCli(
  id: SatelliteId,
  args: readonly string[],
  options: ResolveSatelliteOptions & {
    cwd?: string;
    timeoutMs?: number;
    allowExtraEnv?: readonly string[];
  } = {},
): Promise<DispatchSatelliteResult> {
  const resolution = resolveInstalledSatellite(id, { coreVersion: KIT_VERSION, ...options });
  if (!resolution.ok) {
    debugLog(`dispatch blocked for ${id}: ${resolution.code} (${resolution.reason})`, options.env);
    return { dispatched: false, resolution };
  }

  const startedAt = Date.now();
  debugLog(`spawning ${resolution.packageName} (${resolution.entryPath})`, options.env);
  const env = buildChildEnv("trusted", options.env ?? process.env, {
    allowExtraEnv: options.allowExtraEnv,
  });
  const result = await runProcess(process.execPath, [resolution.entryPath, ...args], {
    cwd: options.cwd,
    timeoutMs: options.timeoutMs ?? 60_000,
    env,
    trustTier: "trusted",
  });
  debugLog(
    `finished ${resolution.packageName} exit=${result.exitCode} in ${Date.now() - startedAt}ms`,
    options.env,
  );
  return { dispatched: true, resolution, result };
}
