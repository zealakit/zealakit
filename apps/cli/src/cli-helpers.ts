import { spawnSync } from "node:child_process";

import { cancel, isCancel } from "@clack/prompts";
import {
  ExitCode,
  isPackageManager,
  PACKAGE_MANAGERS,
  type PackageManager,
} from "@zealakit/core/internal";

import { emitJsonError } from "./json-output.js";
import { failDiagnostic } from "./output.js";

/** Unwrap a `@clack/prompts` response, printing a cancellation message when aborted. */
export function unwrapPrompt<T>(value: T, message = "Cancelled."): Exclude<T, symbol> | null {
  if (isCancel(value)) {
    cancel(message);
    return null;
  }
  return value as Exclude<T, symbol>;
}

/** Parse a comma-separated `-w` recipe list. */
export function parseRecipeList(raw?: string): string[] {
  if (!raw) return [];
  return raw
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

/** Validate `--pm <manager>` uniformly in both human and `--json` modes. */
export function parsePackageManagerOption(
  raw: string | undefined,
  json: boolean,
  usageHint?: string,
): PackageManager | undefined {
  if (raw === undefined) return undefined;
  if (isPackageManager(raw)) return raw;
  const reason = `Unknown package manager '${raw}' (use ${PACKAGE_MANAGERS.join(", ")}).`;
  if (json) {
    emitJsonError("usage", [reason]);
    process.exit(ExitCode.USAGE);
  }
  failDiagnostic(
    {
      title: "Invalid usage",
      reason,
      resolution: usageHint ?? `Use one of: ${PACKAGE_MANAGERS.join(", ")}.`,
    },
    ExitCode.USAGE,
  );
}

/** Inspect git repository worktree cleanliness (`none` outside a repo). */
export function gitWorktreeState(dir: string): "clean" | "dirty" | "none" {
  const probe = spawnSync("git", ["rev-parse", "--is-inside-work-tree"], {
    cwd: dir,
    encoding: "utf-8",
    windowsHide: true,
  });
  if (probe.error || probe.status !== 0 || probe.stdout.trim() !== "true") return "none";
  const status = spawnSync("git", ["status", "--porcelain"], {
    cwd: dir,
    encoding: "utf-8",
    windowsHide: true,
  });
  return status.status === 0 && status.stdout.trim() === "" ? "clean" : "dirty";
}

export function isGitRepo(dir: string): boolean {
  return gitWorktreeState(dir) !== "none";
}
