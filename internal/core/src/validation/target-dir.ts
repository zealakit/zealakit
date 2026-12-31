import fs from "node:fs";
import path from "node:path";

function isRealGitDirectory(targetDir: string): boolean {
  try {
    const stat = fs.lstatSync(path.join(targetDir, ".git"));
    return !stat.isSymbolicLink() && stat.isDirectory();
  } catch {
    return false;
  }
}

export function directoryHasFiles(targetDir: string): boolean {
  try {
    const entries = fs.readdirSync(targetDir);
    const hasRealGit = isRealGitDirectory(targetDir);
    // A pre-initialized empty git repository (only a real `.git` directory) is safe to scaffold
    // into without treating it as a destructive overwrite; commit preserves `.git`.
    // Reject `.git` symlinks or regular `gitdir:` files by counting them as existing files.
    return entries.some((entry) => !(entry === ".git" && hasRealGit));
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === "ENOENT" || code === "ENOTDIR") return false;
    throw error;
  }
}

export function directoryHasGit(targetDir: string): boolean {
  return isRealGitDirectory(targetDir);
}

/** Whether the destination can be written without replacing existing files. */
export type TargetDirectoryCheck = {
  status: "empty" | "non-empty";
  /** Absolute destination path. */
  path: string;
};

/**
 * Resolve the destination directory for a scaffolded project or monorepo.
 * Always creates `<baseDir>/<projectName>` unless `inPlace` is true or
 * `path.basename(resolvedBase) === projectName`.
 */
export function resolveScaffoldTargetDir(
  projectName: string,
  baseDir: string = process.cwd(),
  options: { inPlace?: boolean } = {},
): string {
  const resolvedBase = path.resolve(baseDir);
  if (options.inPlace) return resolvedBase;
  return path.basename(resolvedBase) === projectName
    ? resolvedBase
    : path.resolve(resolvedBase, projectName);
}

/** Pure inspection of the destination. Prompting for overwrite is the caller's job. */
export function checkTargetDirectory(
  projectName: string,
  cwd: string,
  options: { inPlace?: boolean } = {},
): TargetDirectoryCheck {
  const resolved = resolveScaffoldTargetDir(projectName, cwd, options);
  return { status: directoryHasFiles(resolved) ? "non-empty" : "empty", path: resolved };
}

/** What to do when the destination already contains files. */
export type OverwritePolicy = "refuse" | "allow";

export function nonEmptyTargetMessage(projectName: string): string {
  return `Directory "${projectName}" already exists and is not empty. Choose a different name or allow overwrite explicitly.`;
}
