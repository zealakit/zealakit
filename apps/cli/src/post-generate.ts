import fs from "node:fs";
import path from "node:path";

import { runProcessSync } from "@zealakit/core/internal";

export type GitResult = { git: "ok" | "skipped" | "failed"; message?: string };

const GIT_AUTHOR_ENV = [
  "GIT_AUTHOR_NAME",
  "GIT_AUTHOR_EMAIL",
  "GIT_COMMITTER_NAME",
  "GIT_COMMITTER_EMAIL",
] as const;

function git(args: string[], cwd: string) {
  return runProcessSync(
    "git",
    ["-c", "core.hooksPath=/dev/null", "-c", "core.fsmonitor=false", ...args],
    {
      cwd,
      trustTier: "untrusted",
      allowExtraEnv: GIT_AUTHOR_ENV,
    },
  );
}

/**
 * `git init` + first commit. Never throws: a missing git, an enclosing
 * repository, or a missing identity is reported, not fatal.
 */
export function initGitRepository(targetDir: string): GitResult {
  if (fs.existsSync(path.join(targetDir, ".git"))) {
    return { git: "skipped", message: "existing .git directory preserved." };
  }
  const probe = git(["rev-parse", "--is-inside-work-tree"], targetDir);
  if (probe.spawnError) {
    return { git: "skipped", message: "git is not installed." };
  }
  if (probe.exitCode === 0 && probe.stdout.trim() === "true") {
    return { git: "skipped", message: "already inside a git work tree." };
  }

  const init = git(["init", "-q"], targetDir);
  if (init.exitCode !== 0) {
    return { git: "failed", message: init.stderr.trim() || "git init failed." };
  }
  const add = git(["add", "-A"], targetDir);
  const commit =
    add.exitCode === 0
      ? git(["commit", "-q", "-m", "Initial commit from zealakit"], targetDir)
      : add;
  if (commit.exitCode !== 0) {
    return {
      git: "failed",
      message: `repository created, but the initial commit failed: ${commit.stderr.trim() || "unknown error"}`,
    };
  }
  return { git: "ok" };
}
