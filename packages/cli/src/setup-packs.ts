import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export const SETUP_PACK_IDS = ["coding", "uxui", "multimedia", "3d"] as const;
export type SetupPackId = (typeof SETUP_PACK_IDS)[number];

export const SETUP_PACKAGES: Record<SetupPackId, string> = {
  coding: "@zealakit/zlk-pack-coding",
  uxui: "@zealakit/zlk-pack-uxui",
  multimedia: "@zealakit/zlk-pack-multimedia",
  "3d": "@zealakit/zlk-pack-3d",
};

const VERSION_RE = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;

export function parseSetupPackList(raw: string): SetupPackId[] | { error: string } {
  const ids = raw
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
  if (ids.length === 1 && ids[0] === "none") return [];
  if (ids.length === 0) return { error: "Pass at least one pack: coding, uxui, multimedia, 3d." };
  const unique: SetupPackId[] = [];
  for (const id of ids) {
    if (!SETUP_PACK_IDS.includes(id as SetupPackId)) {
      return { error: `Unknown pack '${id}'. Use coding, uxui, multimedia, or 3d.` };
    }
    if (!unique.includes(id as SetupPackId)) unique.push(id as SetupPackId);
  }
  return unique;
}

export function userToolsDir(env: NodeJS.ProcessEnv = process.env): string {
  const base = env.XDG_DATA_HOME || path.join(os.homedir(), ".local", "share");
  return path.join(base, "zealakit", "tools");
}

export function packInstallArgs(
  ids: readonly SetupPackId[],
  version: string,
  prefix: string,
): string[] {
  if (!VERSION_RE.test(version)) {
    throw new Error(`Refusing to install packs for invalid version '${version}'.`);
  }
  return [
    "install",
    "--prefix",
    prefix,
    "--no-audit",
    "--no-fund",
    "--ignore-scripts",
    ...ids.map((id) => `${SETUP_PACKAGES[id]}@${version}`),
  ];
}

export function ensureUserToolsDir(dir: string): void {
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  const stat = fs.lstatSync(dir);
  if (stat.isSymbolicLink() || !stat.isDirectory()) {
    throw new Error(`Refusing to install packs into '${dir}'.`);
  }
  if (process.platform !== "win32" && (stat.mode & 0o002) !== 0) {
    throw new Error(`Refusing to install packs into world-writable '${dir}'.`);
  }
}

export function installSetupPacks(
  ids: readonly SetupPackId[],
  version: string,
  prefix: string,
): { status: number; output: string } {
  if (ids.length === 0) return { status: 0, output: "" };
  ensureUserToolsDir(prefix);
  const result = spawnSync("npm", packInstallArgs(ids, version, prefix), {
    encoding: "utf-8",
    stdio: ["ignore", "pipe", "pipe"],
  });
  return {
    status: result.status ?? 1,
    output: `${result.stdout ?? ""}${result.stderr ?? ""}`.trim(),
  };
}

export function packRemoveArgs(ids: readonly SetupPackId[], prefix: string): string[] {
  return [
    "uninstall",
    "--prefix",
    prefix,
    "--no-audit",
    "--no-fund",
    "--ignore-scripts",
    ...ids.map((id) => SETUP_PACKAGES[id]),
  ];
}

export function packsInToolsStore(prefix: string): SetupPackId[] {
  return SETUP_PACK_IDS.filter((id) =>
    fs.existsSync(path.join(prefix, "node_modules", SETUP_PACKAGES[id], "package.json")),
  );
}

export function planPackSync(
  desired: readonly SetupPackId[],
  installed: readonly SetupPackId[],
  removable: readonly SetupPackId[],
): { add: SetupPackId[]; remove: SetupPackId[]; keptOutsideStore: SetupPackId[] } {
  const desiredSet = new Set(desired);
  const installedSet = new Set(installed);
  const removableSet = new Set(removable);
  return {
    add: SETUP_PACK_IDS.filter((id) => desiredSet.has(id) && !installedSet.has(id)),
    remove: SETUP_PACK_IDS.filter((id) => removableSet.has(id) && !desiredSet.has(id)),
    keptOutsideStore: SETUP_PACK_IDS.filter(
      (id) => installedSet.has(id) && !desiredSet.has(id) && !removableSet.has(id),
    ),
  };
}

export function removeSetupPacks(
  ids: readonly SetupPackId[],
  prefix: string,
): { status: number; output: string } {
  if (ids.length === 0) return { status: 0, output: "" };
  if (!fs.existsSync(prefix)) return { status: 0, output: "" };
  ensureUserToolsDir(prefix);
  const result = spawnSync("npm", packRemoveArgs(ids, prefix), {
    encoding: "utf-8",
    stdio: ["ignore", "pipe", "pipe"],
  });
  return {
    status: result.status ?? 1,
    output: `${result.stdout ?? ""}${result.stderr ?? ""}`.trim(),
  };
}
