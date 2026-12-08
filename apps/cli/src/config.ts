import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { isPackageManager, type PackageManager } from "@zealakit/core/internal";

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
  const layers = [userConfigFile(env), path.join(cwd, PROJECT_CONFIG_FILE)];
  if (explicit) layers.push(path.resolve(cwd, explicit));
  return layers;
}

/** Merged `defaults` from every config layer (later layers win). */
export function loadConfigDefaults(
  cwd: string,
  env: NodeJS.ProcessEnv = process.env,
  explicitConfig?: string,
  options: { allowCwdInstall?: boolean } = {},
): ConfigDefaults {
  const cwdConfigFile = path.join(cwd, PROJECT_CONFIG_FILE);
  const explicitFile = explicitConfig ? path.resolve(cwd, explicitConfig) : undefined;
  const merged: Record<string, unknown> = {};
  for (const file of configLayers(cwd, env, explicitConfig)) {
    const defaults = { ...readConfigDefaultsFile(file) };
    if (options.allowCwdInstall === false && file === cwdConfigFile && file !== explicitFile) {
      delete defaults.install;
      delete defaults.git;
    }
    const layerPm = defaults.pm ?? defaults.packageManager;
    delete defaults.pm;
    delete defaults.packageManager;
    Object.assign(merged, defaults);
    if (layerPm !== undefined) merged.packageManager = layerPm;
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
