import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { getRecipe, getTemplate, getTemplateOverlayId } from "../registry/index.js";

/** Works from `src/**` (tsx) and from the bundled `dist/index.js`. */
function findPackageRoot(startDir: string): string {
  let dir = startDir;
  while (true) {
    const manifest = path.join(dir, "package.json");
    if (fs.existsSync(manifest)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(manifest, "utf-8")) as { name?: string };
        if (parsed?.name === "zealakit") {
          return dir;
        }
      } catch {
        // Ignore unreadable or malformed ancestor package.json files and keep walking up.
      }
    }
    const parent = path.dirname(dir);
    if (parent === dir) {
      throw new Error("Could not locate the zealakit package root.");
    }
    dir = parent;
  }
}

let cachedPackageRoot: string | undefined;
export function getPackageRoot(): string {
  cachedPackageRoot ??= findPackageRoot(path.dirname(fileURLToPath(import.meta.url)));
  return cachedPackageRoot;
}

export const PACKAGE_ROOT = getPackageRoot();

function readKitVersion(): string {
  try {
    const { version } = JSON.parse(
      fs.readFileSync(path.join(getPackageRoot(), "package.json"), "utf-8"),
    ) as { version?: string };
    return version ?? "0.0.0";
  } catch {
    return "0.0.0";
  }
}

let cachedKitVersion: string | undefined;
export function getKitVersion(): string {
  cachedKitVersion ??= readKitVersion();
  return cachedKitVersion;
}

/** Version of the installed zealakit package (written into `zealakit.json`). */
export const KIT_VERSION = getKitVersion();
export const TEMPLATES_DIR = path.join(PACKAGE_ROOT, "templates");
export const RECIPES_DIR = path.join(PACKAGE_ROOT, "recipes");

export const RECIPE_OVERLAYS_DIR = "overlays";
export const RECIPE_SHARED_DIR = "shared";
export const RECIPE_SCAFFOLD_DIR = "scaffold";
/** Names at a recipe root that are never copied into projects (folders and `recipe.json`). */
export const RECIPE_META_DIRS = new Set([
  "recipe.json",
  RECIPE_OVERLAYS_DIR,
  RECIPE_SHARED_DIR,
  RECIPE_SCAFFOLD_DIR,
]);

export function getTemplateDir(templateId: string): string {
  const template = getTemplate(templateId);
  if (!template) {
    throw new Error(`Base template does not exist: ${templateId}`);
  }
  return path.join(TEMPLATES_DIR, template.path);
}

export function getRecipeDir(recipeId: string): string {
  const recipe = getRecipe(recipeId);
  if (!recipe) {
    throw new Error(`Recipe does not exist: ${recipeId}`);
  }
  // External recipes live outside the kit; their `path` is an absolute directory.
  if (recipe.path && path.isAbsolute(recipe.path)) return recipe.path;
  return path.join(RECIPES_DIR, recipe.path ?? recipe.id);
}

/** Normalize case on case-insensitive platforms before containment checks. */
function comparablePath(value: string): string {
  return process.platform === "win32" ? value.toLowerCase() : value;
}

/** Whether `candidatePath` is `rootDir` itself or a descendant (lexical, no symlink resolution). */
export function isPathInsideRoot(rootDir: string, candidatePath: string): boolean {
  const relative = path.relative(
    comparablePath(path.resolve(rootDir)),
    comparablePath(path.resolve(candidatePath)),
  );
  if (relative === "") {
    return true;
  }
  if (path.isAbsolute(relative)) {
    return false;
  }
  return relative.split(path.sep)[0] !== "..";
}

/**
 * Resolve `targetPath` against the staging root and reject anything that would
 * land outside it. Absolute paths are accepted only when they stay inside.
 */
export function resolveStagingPath(stagingRoot: string, targetPath: string): string {
  const root = path.resolve(stagingRoot);
  const resolved = path.resolve(root, targetPath);
  if (!isPathInsideRoot(root, resolved)) {
    throw new Error(`Path '${targetPath}' resolves outside the staging directory '${root}'.`);
  }
  return resolved;
}

/**
 * Verify that an existing path still resolves inside the staging root after
 * following symbolic links. Call only for paths that already exist.
 */
export function assertStagingRealPath(stagingRoot: string, absolutePath: string): void {
  const root = path.resolve(stagingRoot);
  const realRoot = fs.realpathSync(root);
  const realTarget = fs.realpathSync(absolutePath);
  if (!isPathInsideRoot(realRoot, realTarget)) {
    throw new Error(
      `Path '${absolutePath}' escapes the staging directory '${root}' via a symbolic link.`,
    );
  }
}

const MAX_SYMLINK_HOPS = 40;

function resolveSymlinkSegmentChain(
  realRoot: string,
  logicalRoot: string,
  linkPath: string,
  label: string,
): string {
  try {
    const resolvedReal = fs.realpathSync(linkPath);
    if (!isPathInsideRoot(realRoot, resolvedReal)) {
      throw new Error(
        `Refusing to write through symbolic link '${label}' that points outside '${realRoot}'.`,
      );
    }
    return resolvedReal;
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === "ELOOP") {
      throw new Error(`Symbolic link loop detected while resolving '${label}'.`, { cause: error });
    }
    if (code !== "ENOENT") {
      throw error;
    }
  }

  let hops = 0;
  const resolveRawTarget = (currentLink: string): string => {
    hops += 1;
    if (hops > MAX_SYMLINK_HOPS) {
      throw new Error(`Symbolic link loop detected while resolving '${label}'.`);
    }
    const rawTarget = fs.readlinkSync(currentLink);
    let base: string;
    let remaining: string[];
    if (path.isAbsolute(rawTarget)) {
      const parsed = path.parse(rawTarget);
      base = parsed.root;
      remaining = rawTarget
        .slice(parsed.root.length)
        .split(/[\\/]+/)
        .filter(Boolean);
    } else {
      base = fs.realpathSync(path.dirname(currentLink));
      remaining = rawTarget.split(/[\\/]+/).filter(Boolean);
    }

    let cur = base;
    for (const seg of remaining) {
      if (seg === ".") continue;
      if (seg === "..") {
        cur = path.dirname(cur);
        continue;
      }
      cur = path.join(cur, seg);
      try {
        const st = fs.lstatSync(cur);
        if (st.isSymbolicLink()) {
          cur = resolveRawTarget(cur);
        } else {
          cur = fs.realpathSync(cur);
        }
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
      }
    }
    return cur;
  };

  const rawTarget = fs.readlinkSync(linkPath);
  const finalTarget = resolveRawTarget(linkPath);
  const insideLogicalRoot =
    path.isAbsolute(rawTarget) && isPathInsideRoot(logicalRoot, finalTarget);
  if (!isPathInsideRoot(realRoot, finalTarget) && !insideLogicalRoot) {
    throw new Error(
      `Refusing to write through symbolic link '${label}' that points outside '${realRoot}'.`,
    );
  }
  assertDeepestExistingAncestorInsideRoot(realRoot, logicalRoot, finalTarget, label);
  return finalTarget;
}

/**
 * Walk upward from `targetPath` to the deepest existing path (resolving any
 * dangling symlinks along the way) and verify it stays inside `realRoot`.
 */
export function assertDeepestExistingAncestorInsideRoot(
  realRoot: string,
  logicalRoot: string,
  targetPath: string,
  label: string,
): void {
  const current = path.resolve(targetPath);
  let probe = current;
  let stat: fs.Stats | undefined;
  while (true) {
    try {
      stat = fs.lstatSync(probe);
      break;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
        throw error;
      }
      const parent = path.dirname(probe);
      if (parent === probe) break;
      probe = parent;
    }
  }
  if (!stat) return;
  if (stat.isSymbolicLink()) {
    resolveSymlinkSegmentChain(realRoot, logicalRoot, probe, label);
    return;
  }
  const realAncestor = fs.realpathSync(probe);
  if (!isPathInsideRoot(realRoot, realAncestor)) {
    throw new Error(`Refusing to resolve '${label}' outside '${realRoot}'.`);
  }
}

/**
 * Walk every existing path segment from `rootDir` down to `targetPath` and
 * follow chained symlinks (including dangling targets) to ensure nothing
 * escapes `rootDir`.
 */
export function assertPathSegmentsSafe(
  rootDir: string,
  targetPath: string,
  options: { refuseLeafSymlink?: boolean; label?: string } = {},
): void {
  const resolvedRoot = path.resolve(rootDir);
  const resolvedTarget = path.resolve(resolvedRoot, targetPath);
  const label = options.label ?? targetPath;
  if (!isPathInsideRoot(resolvedRoot, resolvedTarget)) {
    throw new Error(`Path '${label}' resolves outside '${resolvedRoot}'.`);
  }

  const realRoot = fs.realpathSync(resolvedRoot);
  const rel = path.relative(resolvedRoot, resolvedTarget);
  if (rel === "") return;

  const segments = rel.split(path.sep);
  let cur = resolvedRoot;
  for (let i = 0; i < segments.length; i += 1) {
    cur = path.join(cur, segments[i] as string);
    let stat: fs.Stats;
    try {
      stat = fs.lstatSync(cur);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") {
        assertDeepestExistingAncestorInsideRoot(realRoot, resolvedRoot, cur, label);
        break;
      }
      throw error;
    }

    if (stat.isSymbolicLink()) {
      if (i === segments.length - 1 && options.refuseLeafSymlink) {
        throw new Error(`Refusing to write through symbolic link '${label}'.`);
      }
      cur = resolveSymlinkSegmentChain(realRoot, resolvedRoot, cur, label);
    } else if (i === segments.length - 1) {
      assertStagingRealPath(resolvedRoot, cur);
    }
  }
}

/**
 * Reject symbolic links in the staged tree that point outside the staging root.
 *
 * Writes during generation must not follow such links. Links that stay inside
 * (including dangling relative links) are allowed; absolute links inside are
 * accepted after resolution.
 */
export function isSafeDirectoryInsideRoot(rootDir: string, absSubdir: string): boolean {
  try {
    assertPathSegmentsSafe(rootDir, absSubdir, { refuseLeafSymlink: true });
    return fs.lstatSync(absSubdir).isDirectory();
  } catch {
    return false;
  }
}

export function readFileInsideRoot(
  rootDir: string,
  relPath: string,
  options: { maxBytes?: number; throwOnEscape?: boolean } = {},
): Buffer | undefined {
  const maxBytes = options.maxBytes ?? 2 * 1024 * 1024;
  let target: string;
  try {
    target = resolveStagingPath(rootDir, relPath);
    assertPathSegmentsSafe(rootDir, target, { refuseLeafSymlink: true });
  } catch (error) {
    if (options.throwOnEscape) throw error;
    return undefined;
  }
  try {
    const stat = fs.lstatSync(target);
    if (!stat.isFile() || stat.size > maxBytes) return undefined;
    return fs.readFileSync(target);
  } catch {
    return undefined;
  }
}

export function readTextInsideRoot(
  rootDir: string,
  relPath: string,
  options: { maxBytes?: number; throwOnEscape?: boolean } = {},
): string | undefined {
  const buf = readFileInsideRoot(rootDir, relPath, options);
  return buf ? buf.toString("utf-8") : undefined;
}

export function assertStagingSymlinksSafe(
  stagingRoot: string,
  options: { skipDirs?: ReadonlySet<string> } = {},
): void {
  const root = path.resolve(stagingRoot);
  const realRoot = fs.realpathSync(root);

  const visit = (dir: string): void => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isSymbolicLink()) {
        resolveSymlinkSegmentChain(realRoot, root, fullPath, fullPath);
        continue;
      }
      if (entry.isDirectory()) {
        if (options.skipDirs?.has(entry.name)) continue;
        visit(fullPath);
      }
    }
  };

  visit(root);
}

export type OverlayResolution =
  /** Recipe has no `overlays/` folder */
  | { kind: "none" }
  | { kind: "found"; path: string }
  | { kind: "missing"; overlayId: string; available: string[] };

export function resolveRecipeOverlay(recipeId: string, templateId: string): OverlayResolution {
  const overlaysDir = path.join(getRecipeDir(recipeId), RECIPE_OVERLAYS_DIR);
  if (!fs.existsSync(overlaysDir)) {
    return { kind: "none" };
  }

  const overlayId = getTemplateOverlayId(templateId);
  const overlayPath = path.join(overlaysDir, overlayId);
  if (fs.existsSync(overlayPath)) {
    return { kind: "found", path: overlayPath };
  }

  const available = fs
    .readdirSync(overlaysDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
  return { kind: "missing", overlayId, available };
}
