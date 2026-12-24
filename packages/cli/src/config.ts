import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import {
  DEFAULT_LIGHTHOUSE_POLICY,
  isPackageManager,
  isUpgradePolicyMode,
  isValidTtlDays,
  isYieldMode,
  type LighthousePolicy,
  NON_YIELDABLE_STAGES,
  type PackageManager,
  type SecurityPolicy,
  type SecurityWaiver,
  type YieldMode,
} from "@zealakit/core/internal";

export const PROJECT_CONFIG_FILE = "zealakit.config.json";
const USER_CONFIG_FILE = "config.json";

/** `$ZEALAKIT_CONFIG_DIR`, else `$XDG_CONFIG_HOME/zealakit`, else `~/.config/zealakit`. */
export function userConfigDir(env: NodeJS.ProcessEnv = process.env): string {
  if (env.ZEALAKIT_CONFIG_DIR) return env.ZEALAKIT_CONFIG_DIR;
  const base = env.XDG_CONFIG_HOME || path.join(os.homedir(), ".config");
  return path.join(base, "zealakit");
}

function userConfigFile(env: NodeJS.ProcessEnv = process.env): string {
  return path.join(userConfigDir(env), USER_CONFIG_FILE);
}

/** Defaults applied to `create` when no explicit flag sets them. */
export type ConfigDefaults = {
  packageManager?: PackageManager;
  pm?: PackageManager;
  install?: boolean;
  git?: boolean;
};

const MAX_CONFIG_FILE_BYTES = 256 * 1024;
const SAFE_YIELD_KEY_RE = /^[a-z0-9-]{1,32}$/;

function readConfigTextSafe(file: string, allowUnreadable = false): string | undefined {
  let stat: fs.Stats;
  try {
    stat = fs.lstatSync(file);
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === "ENOENT" || (allowUnreadable && (code === "EPERM" || code === "EACCES"))) {
      return undefined;
    }
    throw new Error(
      `Cannot read ${file}: ${error instanceof Error ? error.message : String(error)}`,
      { cause: error },
    );
  }
  if (stat.isSymbolicLink() || !stat.isFile()) {
    throw new Error(`Cannot read ${file}: refusing non-regular or symlinked config file`);
  }
  if (stat.size > MAX_CONFIG_FILE_BYTES) {
    throw new Error(`Config file exceeds ${MAX_CONFIG_FILE_BYTES} bytes limit: ${file}`);
  }
  try {
    return fs.readFileSync(file, "utf-8");
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === "ENOENT" || (allowUnreadable && (code === "EPERM" || code === "EACCES"))) {
      return undefined;
    }
    throw new Error(
      `Cannot read ${file}: ${error instanceof Error ? error.message : String(error)}`,
      { cause: error },
    );
  }
}

function readConfigDefaultsFile(file: string): Record<string, unknown> {
  const raw = readConfigTextSafe(file);
  if (raw === undefined) return {};
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch (error) {
    throw new Error(
      `${file} is not valid JSON: ${error instanceof Error ? error.message : String(error)}`,
      { cause: error },
    );
  }
  const isObject = (value: unknown): value is Record<string, unknown> =>
    typeof value === "object" && value !== null && !Array.isArray(value);
  if (!isObject(json)) {
    throw new Error(`${file}: root value must be a JSON object.`);
  }
  const root = json as { defaults?: unknown };
  if (root.defaults !== undefined && !isObject(root.defaults)) {
    throw new Error(`${file}: "defaults" must be an object.`);
  }
  return (root.defaults as Record<string, unknown> | undefined) ?? {};
}

/** Config layers, lowest precedence first: user config, project config, `--config`. */
function configLayers(cwd: string, env: NodeJS.ProcessEnv, explicit?: string): string[] {
  const cwdFile = path.resolve(cwd, PROJECT_CONFIG_FILE);
  const explicitFile = explicit ? path.resolve(cwd, explicit) : undefined;
  const layers = [userConfigFile(env)];
  if (!explicitFile || explicitFile !== cwdFile) layers.push(cwdFile);
  if (explicitFile) layers.push(explicitFile);
  return layers;
}

const FORBIDDEN_KEYS = new Set(["__proto__", "constructor", "prototype"]);

/** Merged `defaults` from every config layer (later layers win). */
export function loadConfigDefaults(
  cwd: string,
  env: NodeJS.ProcessEnv = process.env,
  explicitConfig?: string,
  options: { allowCwdInstall?: boolean } = {},
): ConfigDefaults {
  const cwdConfigFile = path.resolve(cwd, PROJECT_CONFIG_FILE);
  const explicitFile = explicitConfig ? path.resolve(cwd, explicitConfig) : undefined;
  const merged: Record<string, unknown> = Object.create(null);
  for (const file of configLayers(cwd, env, explicitConfig)) {
    const rawDefaults = readConfigDefaultsFile(file);
    for (const key of Object.keys(rawDefaults)) {
      if (FORBIDDEN_KEYS.has(key)) {
        throw new Error(`${file}: forbidden key "${key}" in "defaults".`);
      }
    }
    const stripCwdInstall =
      options.allowCwdInstall === false && file === cwdConfigFile && file !== explicitFile;
    const layerPm = Object.hasOwn(rawDefaults, "pm")
      ? rawDefaults.pm
      : Object.hasOwn(rawDefaults, "packageManager")
        ? rawDefaults.packageManager
        : undefined;
    if (layerPm !== undefined) merged.packageManager = layerPm;
    if (!stripCwdInstall) {
      if (Object.hasOwn(rawDefaults, "install") && rawDefaults.install !== undefined) {
        merged.install = rawDefaults.install;
      }
      if (Object.hasOwn(rawDefaults, "git") && rawDefaults.git !== undefined) {
        merged.git = rawDefaults.git;
      }
    }
  }
  const errors: string[] = [];
  const rawPm = merged.packageManager;
  if (rawPm !== undefined && !(typeof rawPm === "string" && isPackageManager(rawPm))) {
    errors.push("defaults.pm must be one of npm, pnpm, yarn, bun.");
  }
  for (const flag of ["install", "git"] as const) {
    if (merged[flag] !== undefined && typeof merged[flag] !== "boolean") {
      errors.push(`defaults.${flag} must be true or false.`);
    }
  }
  if (errors.length > 0) throw new Error(errors.join("\n"));
  return {
    ...(rawPm ? { packageManager: rawPm as PackageManager } : {}),
    ...(merged.install !== undefined ? { install: merged.install as boolean } : {}),
    ...(merged.git !== undefined ? { git: merged.git as boolean } : {}),
  };
}

function readLighthouseSection(file: string): Record<string, unknown> {
  const raw = readConfigTextSafe(file);
  if (raw === undefined) return {};
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch (error) {
    throw new Error(
      `${file} is not valid JSON: ${error instanceof Error ? error.message : String(error)}`,
      { cause: error },
    );
  }
  const isObject = (value: unknown): value is Record<string, unknown> =>
    typeof value === "object" && value !== null && !Array.isArray(value);
  if (!isObject(json)) {
    throw new Error(`${file}: root value must be a JSON object.`);
  }
  const root = json as { lighthouse?: unknown };
  if (root.lighthouse !== undefined && !isObject(root.lighthouse)) {
    throw new Error(`${file}: "lighthouse" must be an object.`);
  }
  return (root.lighthouse as Record<string, unknown> | undefined) ?? {};
}

export type LoadedLighthousePolicy = {
  policy: LighthousePolicy;
  warnings: string[];
};

/**
 * Merged `lighthouse` policy from config layers.
 * Security rule: project-local `./zealakit.config.json` cannot silently elevate `mode` to `"auto"`.
 */
export function loadLighthousePolicy(
  cwd: string,
  env: NodeJS.ProcessEnv = process.env,
  explicitConfig?: string,
): LoadedLighthousePolicy {
  const cwdConfigFile = path.resolve(cwd, PROJECT_CONFIG_FILE);
  const explicitFile = explicitConfig ? path.resolve(cwd, explicitConfig) : undefined;
  const merged: Record<string, unknown> = Object.create(null);
  const warnings: string[] = [];

  for (const file of configLayers(cwd, env, explicitConfig)) {
    const raw = readLighthouseSection(file);
    for (const key of Object.keys(raw)) {
      if (FORBIDDEN_KEYS.has(key)) {
        throw new Error(`${file}: forbidden key "${key}" in "lighthouse".`);
      }
    }
    const isProjectLocal = file === cwdConfigFile && file !== explicitFile;
    if (Object.hasOwn(raw, "ttlDays") && raw.ttlDays !== undefined) {
      merged.ttlDays = raw.ttlDays;
    }
    if (Object.hasOwn(raw, "checkInDoctor") && raw.checkInDoctor !== undefined) {
      merged.checkInDoctor = raw.checkInDoctor;
    }
    if (Object.hasOwn(raw, "mode") && raw.mode !== undefined) {
      if (isProjectLocal && raw.mode === "auto") {
        warnings.push(
          `${PROJECT_CONFIG_FILE}: ignoring lighthouse.mode="auto" in project-local config; configure "auto" in user config or pass --policy auto.`,
        );
      } else {
        merged.mode = raw.mode;
      }
    }
  }

  const errors: string[] = [];
  if (merged.ttlDays !== undefined && !isValidTtlDays(merged.ttlDays)) {
    errors.push("lighthouse.ttlDays must be an integer between 1 and 365 (presets: 3, 7, 30).");
  }
  if (merged.mode !== undefined && !isUpgradePolicyMode(merged.mode)) {
    errors.push('lighthouse.mode must be "notify" or "auto".');
  }
  if (merged.checkInDoctor !== undefined && typeof merged.checkInDoctor !== "boolean") {
    errors.push("lighthouse.checkInDoctor must be true or false.");
  }
  if (errors.length > 0) throw new Error(errors.join("\n"));

  return {
    policy: {
      ttlDays: (merged.ttlDays as number | undefined) ?? DEFAULT_LIGHTHOUSE_POLICY.ttlDays,
      mode: (merged.mode as LighthousePolicy["mode"] | undefined) ?? DEFAULT_LIGHTHOUSE_POLICY.mode,
      checkInDoctor:
        (merged.checkInDoctor as boolean | undefined) ?? DEFAULT_LIGHTHOUSE_POLICY.checkInDoctor,
    },
    warnings,
  };
}

export type LoadedSecurityPolicy = {
  policy: SecurityPolicy;
  allowEnvForExternal: string[];
  warnings: string[];
};

const WAIVER_HASH_RE = /^(?:sha256:)?[0-9a-f]{12,64}$/i;

function readSecuritySection(file: string, allowUnreadable = false): Record<string, unknown> {
  const raw = readConfigTextSafe(file, allowUnreadable);
  if (raw === undefined) return {};
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch (error) {
    throw new Error(
      `${file} is not valid JSON: ${error instanceof Error ? error.message : String(error)}`,
      { cause: error },
    );
  }
  const isObject = (value: unknown): value is Record<string, unknown> =>
    typeof value === "object" && value !== null && !Array.isArray(value);
  if (!isObject(json)) {
    throw new Error(`${file}: root value must be a JSON object.`);
  }
  const root = json as { security?: unknown };
  if (root.security !== undefined && !isObject(root.security)) {
    throw new Error(`${file}: "security" must be an object.`);
  }
  return (root.security as Record<string, unknown> | undefined) ?? {};
}

/**
 * Merged `security` policy from config layers.
 * Security rule: project-local `./zealakit.config.json` can NEVER grant `waivers`
 * or `allowEnvForExternal` (nor loosen `allowedSources`).
 */
export function loadSecurityPolicy(
  cwd: string,
  env: NodeJS.ProcessEnv = process.env,
  explicitConfig?: string,
): LoadedSecurityPolicy {
  const cwdConfigFile = path.resolve(cwd, PROJECT_CONFIG_FILE);
  const explicitFile = explicitConfig ? path.resolve(cwd, explicitConfig) : undefined;
  const waivers: SecurityWaiver[] = [];
  const allowEnvForExternal: string[] = [];
  let allowedSources: string[] | undefined;
  const warnings: string[] = [];

  for (const file of configLayers(cwd, env, explicitConfig)) {
    const isExplicit = file === explicitFile;
    const raw = readSecuritySection(file, !isExplicit);
    for (const key of Object.keys(raw)) {
      if (FORBIDDEN_KEYS.has(key)) {
        throw new Error(`${file}: forbidden key "${key}" in "security".`);
      }
    }
    const isProjectLocal = file === cwdConfigFile && file !== explicitFile;

    if (Object.hasOwn(raw, "waivers") && raw.waivers !== undefined) {
      if (isProjectLocal) {
        warnings.push(
          `${PROJECT_CONFIG_FILE}: ignoring security.waivers in project-local config; declare waivers in user config or pass --acknowledge-finding.`,
        );
      } else if (!Array.isArray(raw.waivers)) {
        throw new Error(`${file}: security.waivers must be an array.`);
      } else {
        for (const item of raw.waivers) {
          if (typeof item !== "object" || item === null || Array.isArray(item)) {
            throw new Error(`${file}: each security.waivers entry must be an object.`);
          }
          const rec = item as Record<string, unknown>;
          if (typeof rec.hash !== "string" || !WAIVER_HASH_RE.test(rec.hash)) {
            throw new Error(
              `${file}: security.waivers[].hash must be 12-64 hex chars (optional 'sha256:' prefix).`,
            );
          }
          if (typeof rec.reason !== "string" || rec.reason.trim() === "") {
            throw new Error(`${file}: security.waivers[].reason must be a non-empty string.`);
          }
          if (rec.ruleId !== undefined && typeof rec.ruleId !== "string") {
            throw new Error(`${file}: security.waivers[].ruleId must be a string.`);
          }
          waivers.push({
            hash: rec.hash,
            reason: rec.reason,
            ...(typeof rec.ruleId === "string" ? { ruleId: rec.ruleId } : {}),
          });
        }
      }
    }

    if (Object.hasOwn(raw, "allowedSources") && raw.allowedSources !== undefined) {
      if (
        !Array.isArray(raw.allowedSources) ||
        raw.allowedSources.some((item) => typeof item !== "string")
      ) {
        throw new Error(`${file}: security.allowedSources must be an array of strings.`);
      }
      if (isProjectLocal && allowedSources !== undefined) {
        warnings.push(
          `${PROJECT_CONFIG_FILE}: ignoring security.allowedSources in project-local config because user/explicit config already set an allowlist.`,
        );
      } else {
        allowedSources = [...(raw.allowedSources as string[])];
      }
    }

    if (Object.hasOwn(raw, "allowEnvForExternal") && raw.allowEnvForExternal !== undefined) {
      if (isProjectLocal) {
        warnings.push(
          `${PROJECT_CONFIG_FILE}: ignoring security.allowEnvForExternal in project-local config; configure it in user config or pass --allow-env.`,
        );
      } else if (
        !Array.isArray(raw.allowEnvForExternal) ||
        raw.allowEnvForExternal.some((item) => typeof item !== "string")
      ) {
        throw new Error(`${file}: security.allowEnvForExternal must be an array of strings.`);
      } else {
        allowEnvForExternal.push(...(raw.allowEnvForExternal as string[]));
      }
    }
  }

  return {
    policy: {
      ...(allowedSources ? { allowedSources } : {}),
      ...(waivers.length > 0 ? { waivers } : {}),
    },
    allowEnvForExternal: [...new Set(allowEnvForExternal)],
    warnings,
  };
}

export type LoadedYieldPolicy = {
  modes: Record<string, YieldMode>;
  sources: Record<string, "user-config" | "explicit-config" | "project-config">;
  ignoredProjectEscalation: string[];
  warnings: string[];
};

function readYieldSection(file: string): Record<string, unknown> {
  const raw = readConfigTextSafe(file);
  if (raw === undefined) return {};
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch (error) {
    throw new Error(
      `${file} is not valid JSON: ${error instanceof Error ? error.message : String(error)}`,
      { cause: error },
    );
  }
  const isObject = (value: unknown): value is Record<string, unknown> =>
    typeof value === "object" && value !== null && !Array.isArray(value);
  if (!isObject(json)) {
    throw new Error(`${file}: root value must be a JSON object.`);
  }
  const root = json as { yield?: unknown };
  if (root.yield !== undefined && !isObject(root.yield)) {
    throw new Error(`${file}: "yield" must be an object.`);
  }
  return (root.yield as Record<string, unknown> | undefined) ?? {};
}

/**
 * Merged Host-First Yielding policy from layered config files (never `.zealakit/config.json`).
 * Security rule (Plan 30): project-local `./zealakit.config.json` cannot force auto-yield
 * to `"host"` over a user `"zealakit"` setting or suppress non-yieldable gates.
 */
export function loadYieldPolicy(
  cwd: string,
  env: NodeJS.ProcessEnv = process.env,
  explicitConfig?: string,
): LoadedYieldPolicy {
  const cwdConfigFile = path.resolve(cwd, PROJECT_CONFIG_FILE);
  const explicitFile = explicitConfig ? path.resolve(cwd, explicitConfig) : undefined;
  const modes: Record<string, YieldMode> = Object.create(null);
  const sources: Record<string, "user-config" | "explicit-config" | "project-config"> =
    Object.create(null);
  const ignoredProjectEscalation: string[] = [];
  const warnings: string[] = [];

  for (const file of configLayers(cwd, env, explicitConfig)) {
    const raw = readYieldSection(file);
    const isProjectLocal = file === cwdConfigFile && file !== explicitFile;
    const layerSource: "user-config" | "explicit-config" | "project-config" =
      file === explicitFile ? "explicit-config" : isProjectLocal ? "project-config" : "user-config";

    for (const key of Object.keys(raw)) {
      if (FORBIDDEN_KEYS.has(key)) {
        throw new Error(`${file}: forbidden key "${key}" in "yield".`);
      }
      const value = raw[key];
      if (!isYieldMode(value)) {
        throw new Error(`${file}: yield.${key} must be one of "zealakit", "host", or "auto".`);
      }
      const safeKey = SAFE_YIELD_KEY_RE.test(key) ? key : "<redacted-key>";
      if (NON_YIELDABLE_STAGES.has(key)) {
        ignoredProjectEscalation.push(safeKey);
        warnings.push(`${file}: ignoring yield.${safeKey} because '${safeKey}' is non-yieldable.`);
        continue;
      }
      if (isProjectLocal && value === "host") {
        ignoredProjectEscalation.push(safeKey);
        warnings.push(
          `${PROJECT_CONFIG_FILE}: ignoring yield.${safeKey}="host" in project-local config; configure host yielding in user config or --config.`,
        );
        continue;
      }
      if (isProjectLocal && value === "auto" && modes[key] === "zealakit") {
        ignoredProjectEscalation.push(safeKey);
        warnings.push(
          `${PROJECT_CONFIG_FILE}: ignoring yield.${safeKey}="auto" in project-local config because user config locks it to "zealakit".`,
        );
        continue;
      }
      modes[key] = value;
      sources[key] = layerSource;
    }
  }

  return { modes, sources, ignoredProjectEscalation, warnings };
}
