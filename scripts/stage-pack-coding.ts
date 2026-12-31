import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { PACKED_DOTFILES } from "@zealakit/core/internal";

/**
 * Stage repo-root `templates/`, `recipes/`, and license files directly into
 * gitignored package-root paths inside `packages/pack-coding/` with zero symlinks
 * and packed dotfile names (`_gitignore`, `_env`, `_npmrc`) for `prepack`/`postpack`.
 */
const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PACK_CODING_DIR = path.join(REPO_ROOT, "packages/pack-coding");
const STAGED_ENTRIES = ["templates", "recipes", "LICENSE", "NOTICE"] as const;

const SKIP_NAMES = new Set([
  "node_modules",
  "dist",
  ".next",
  ".nuxt",
  ".svelte-kit",
  ".godot",
  ".perry-cache",
  "build",
  "builds",
  "export_presets.cfg",
  "storybook-static",
  "coverage",
  ".cursor",
  "pnpm-lock.yaml",
  "__pycache__",
  ".pytest_cache",
  ".ruff_cache",
  ".mypy_cache",
]);
const SKIP_REL_PATHS = new Set(["recipes/tsconfig.json", "recipes/shims.d.ts"]);

type CopyStats = { files: number; symlinksSkipped: number };

function copyNoSymlinks(src: string, dest: string, relBase: string, stats: CopyStats): void {
  const stat = fs.lstatSync(src);
  if (stat.isSymbolicLink()) {
    stats.symlinksSkipped += 1;
    return;
  }
  if (stat.isDirectory()) {
    fs.mkdirSync(dest, { recursive: true });
    for (const entry of fs.readdirSync(src)) {
      if (SKIP_NAMES.has(entry) || entry.endsWith(".tsbuildinfo") || entry.endsWith(".pyc"))
        continue;
      const childRel = relBase ? `${relBase}/${entry}` : entry;
      if (SKIP_REL_PATHS.has(childRel)) continue;
      const destName = PACKED_DOTFILES[entry] ?? entry;
      copyNoSymlinks(path.join(src, entry), path.join(dest, destName), childRel, stats);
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
  stagedDir = PACK_CODING_DIR,
): {
  action: "add" | "remove";
  stagedDir: string;
  exists: boolean;
  templatesFiles?: number;
  recipesFiles?: number;
  symlinksSkipped?: number;
} {
  for (const name of STAGED_ENTRIES) {
    fs.rmSync(path.join(stagedDir, name), { recursive: true, force: true });
  }
  if (action === "remove") {
    return { action, stagedDir, exists: false };
  }

  for (const requiredLicense of ["templates/LICENSE", "recipes/LICENSE", "LICENSE", "NOTICE"]) {
    if (!fs.existsSync(path.join(REPO_ROOT, requiredLicense))) {
      throw new Error(`stage-pack-coding: missing required license file '${requiredLicense}'.`);
    }
  }

  fs.mkdirSync(stagedDir, { recursive: true });
  const templatesStats: CopyStats = { files: 0, symlinksSkipped: 0 };
  const recipesStats: CopyStats = { files: 0, symlinksSkipped: 0 };
  copyNoSymlinks(
    path.join(REPO_ROOT, "templates"),
    path.join(stagedDir, "templates"),
    "templates",
    templatesStats,
  );
  copyNoSymlinks(
    path.join(REPO_ROOT, "recipes"),
    path.join(stagedDir, "recipes"),
    "recipes",
    recipesStats,
  );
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
