import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import {
  DEFAULT_LIGHTHOUSE_POLICY,
  isPackageManager,
  isUpgradePolicyMode,
  isValidTtlDays,
  type LighthousePolicy,
  type PackageManager,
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

function readConfigDefaultsFile(file: string): Record<string, unknown> {
  let raw: string;
  try {
    raw = fs.readFileSync(file, "utf-8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return {};
    throw new Error(
      `Cannot read ${file}: ${error instanceof Error ? error.message : String(error)}`,
      { cause: error },
    );
  }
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
  let raw: string;
  try {
    raw = fs.readFileSync(file, "utf-8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return {};
    throw new Error(
      `Cannot read ${file}: ${error instanceof Error ? error.message : String(error)}`,
      { cause: error },
    );
  }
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
