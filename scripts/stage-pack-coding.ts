import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Stage repo-root `templates/`, `recipes/`, and license files into
 * `packages/pack-coding/.staged/` with zero symlinks for `prepack`/`postpack`.
 * Keeps `templates/` and `recipes/` at repo root in git so workspace tests stay untouched.
 */
const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const STAGED_DIR = path.join(REPO_ROOT, "packages/pack-coding/.staged");

const SKIP_NAMES = new Set([
  "node_modules",
  "dist",
  ".next",
  ".svelte-kit",
  "build",
  "coverage",
  ".cursor",
  "pnpm-lock.yaml",
]);

type CopyStats = { files: number; symlinksSkipped: number };

function copyNoSymlinks(src: string, dest: string, stats: CopyStats): void {
  const stat = fs.lstatSync(src);
  if (stat.isSymbolicLink()) {
    stats.symlinksSkipped += 1;
    return;
  }
  if (stat.isDirectory()) {
    fs.mkdirSync(dest, { recursive: true });
    for (const entry of fs.readdirSync(src)) {
      if (SKIP_NAMES.has(entry) || entry.endsWith(".tsbuildinfo")) continue;
      copyNoSymlinks(path.join(src, entry), path.join(dest, entry), stats);
    }
    return;
  }
  if (stat.isFile()) {
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
    stats.files += 1;
  }
}

export function stagePackCoding(
  action: "add" | "remove",
  stagedDir = STAGED_DIR,
): {
  action: "add" | "remove";
  stagedDir: string;
  exists: boolean;
  templatesFiles?: number;
  recipesFiles?: number;
  symlinksSkipped?: number;
} {
  if (action === "remove") {
    fs.rmSync(stagedDir, { recursive: true, force: true });
    return { action, stagedDir, exists: false };
  }

  for (const requiredLicense of ["templates/LICENSE", "recipes/LICENSE", "LICENSE", "NOTICE"]) {
    if (!fs.existsSync(path.join(REPO_ROOT, requiredLicense))) {
      throw new Error(`stage-pack-coding: missing required license file '${requiredLicense}'.`);
    }
  }

  fs.rmSync(stagedDir, { recursive: true, force: true });
  fs.mkdirSync(stagedDir, { recursive: true });
  const templatesStats: CopyStats = { files: 0, symlinksSkipped: 0 };
  const recipesStats: CopyStats = { files: 0, symlinksSkipped: 0 };
  copyNoSymlinks(
    path.join(REPO_ROOT, "templates"),
    path.join(stagedDir, "templates"),
    templatesStats,
  );
  copyNoSymlinks(path.join(REPO_ROOT, "recipes"), path.join(stagedDir, "recipes"), recipesStats);
  for (const file of ["LICENSE", "NOTICE"]) {
    const src = path.join(REPO_ROOT, file);
    if (fs.existsSync(src)) {
      fs.copyFileSync(src, path.join(stagedDir, file));
    }
  }
  return {
    action,
    stagedDir,
    exists: true,
    templatesFiles: templatesStats.files,
    recipesFiles: recipesStats.files,
    symlinksSkipped: templatesStats.symlinksSkipped + recipesStats.symlinksSkipped,
  };
}

const isEntrypoint =
  process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isEntrypoint) {
  const cmd = process.argv[2];
  if (cmd !== "add" && cmd !== "remove") {
    console.error("Usage: tsx scripts/stage-pack-coding.ts <add|remove>");
    process.exit(2);
  }
  const res = stagePackCoding(cmd);
  console.log(`stage-pack-coding: ${res.action} -> ${res.stagedDir} (exists=${res.exists})`);
}
