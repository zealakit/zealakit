import fs from "node:fs";
import path from "node:path";

import { runProcessSync } from "./run-process.js";

export type SafeGitWorktreeState = "clean" | "dirty" | "unsafe" | "none";

const MAX_GIT_CONFIG_BYTES = 256 * 1024;
const UNSAFE_GIT_CONFIG_RE =
  /(?:^\s*\[\s*(?:filter|diff|merge|textconv|credential|include|includeif)\b|^\s*(?:fsmonitor|hookspath|sshcommand|editor|pager|askpass|attributesfile)\s*=)/im;

/**
 * Inspect git worktree cleanliness without executing untrusted `.git/config`
 * hooks, fsmonitor daemons, or clean/smudge filter drivers.
 */
export function inspectGitWorktreeSafe(dir: string): SafeGitWorktreeState {
  let realDir: string;
  try {
    realDir = fs.realpathSync(path.resolve(dir));
  } catch {
    return "none";
  }

  const gitEntry = path.join(realDir, ".git");
  let gitStat: fs.Stats;
  try {
    gitStat = fs.lstatSync(gitEntry);
  } catch {
    return "none";
  }

  // Symlinked `.git` or gitfile (`gitdir: ...`) can point outside the workspace.
  if (gitStat.isSymbolicLink() || !gitStat.isDirectory()) {
    return "unsafe";
  }

  const gitConfigPath = path.join(gitEntry, "config");
  try {
    const cfgStat = fs.lstatSync(gitConfigPath);
    if (cfgStat.isSymbolicLink() || !cfgStat.isFile() || cfgStat.size > MAX_GIT_CONFIG_BYTES) {
      return "unsafe";
    }
    const rawConfig = fs.readFileSync(gitConfigPath, "utf-8");
    if (UNSAFE_GIT_CONFIG_RE.test(rawConfig)) {
      return "unsafe";
    }
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
      return "unsafe";
    }
  }

  const nullDevice = process.platform === "win32" ? "NUL" : "/dev/null";
  const status = runProcessSync(
    "git",
    [
      "-c",
      "core.fsmonitor=false",
      "-c",
      `core.hooksPath=${nullDevice}`,
      "-c",
      `core.attributesfile=${nullDevice}`,
      "status",
      "--porcelain",
    ],
    {
      cwd: realDir,
      trustTier: "untrusted",
      env: {
        ...process.env,
        GIT_CEILING_DIRECTORIES: path.dirname(realDir),
        GIT_CONFIG_NOSYSTEM: "1",
        GIT_CONFIG_GLOBAL: nullDevice,
      },
      allowExtraEnv: ["GIT_CEILING_DIRECTORIES", "GIT_CONFIG_NOSYSTEM", "GIT_CONFIG_GLOBAL"],
    },
  );
  if (status.spawnError || status.timedOut || status.exitCode !== 0) {
    return "dirty";
  }
  return status.stdout.trim() === "" ? "clean" : "dirty";
}
