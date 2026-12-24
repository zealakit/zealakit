import fs from "node:fs";
/**
 * Walk upward from `fromMetaUrl` (or directory path) to find the closest
 * `package.json` matching `packageName`. Replaces hardcoded `"zealakit"` lookups.
 */
export declare function findNamedPackageRoot(packageName: string, fromMetaUrlOrDir: string): string;
/** `$ZEALAKIT_CONFIG_DIR`, else `$XDG_CONFIG_HOME/zealakit`, else `~/.config/zealakit`. */
export declare function resolveUserConfigDir(env?: NodeJS.ProcessEnv): string;
/** `$XDG_DATA_HOME/zealakit/tools`, else `~/.local/share/zealakit/tools`. */
export declare function resolveUserToolsDir(env?: NodeJS.ProcessEnv): string;
export declare function lstatOrUndefined(target: string): fs.Stats | undefined;
export declare function statOrUndefined(target: string): fs.Stats | undefined;
/** Whether `candidatePath` is `rootDir` itself or a descendant (lexical, no symlink resolution). */
export declare function isPathInsideRoot(rootDir: string, candidatePath: string): boolean;
/**
 * Resolve `targetPath` against the staging root and reject anything that would
 * land outside it. Absolute paths are accepted only when they stay inside.
 */
export declare function resolveStagingPath(stagingRoot: string, targetPath: string): string;
/**
 * Verify that an existing path still resolves inside the staging root after
 * following symbolic links. Call only for paths that already exist.
 */
export declare function assertStagingRealPath(stagingRoot: string, absolutePath: string): void;
/**
 * Walk upward from `targetPath` to the deepest existing path (resolving any
 * dangling symlinks along the way) and verify it stays inside `realRoot`.
 */
export declare function assertDeepestExistingAncestorInsideRoot(realRoot: string, logicalRoot: string, targetPath: string, label: string): void;
/**
 * Walk every existing path segment from `rootDir` down to `targetPath` and
 * follow chained symlinks (including dangling targets) to ensure nothing
 * escapes `rootDir`.
 */
export declare function assertPathSegmentsSafe(rootDir: string, targetPath: string, options?: {
    refuseLeafSymlink?: boolean;
    label?: string;
}): void;
export declare function isSafeDirectoryInsideRoot(rootDir: string, absSubdir: string): boolean;
export declare function readFileInsideRoot(rootDir: string, relPath: string, options?: {
    maxBytes?: number;
    throwOnEscape?: boolean;
}): Buffer | undefined;
export declare function readTextInsideRoot(rootDir: string, relPath: string, options?: {
    maxBytes?: number;
    throwOnEscape?: boolean;
}): string | undefined;
export declare function assertStagingSymlinksSafe(stagingRoot: string, options?: {
    skipDirs?: ReadonlySet<string>;
}): void;
/**
 * Safely write a generated file inside `targetDir`.
 * Verifies every existing path segment (including chained/dangling symlinks)
 * before `mkdirSync`, confirms the created parent real path, and refuses to
 * write through symlinks.
 */
export declare function writeStagedFile(targetDir: string, relativePath: string, content: string | Buffer): void;
/**
 * Canonical agent docs live in `.agents/`. `.cursor` must be a relative symlink
 * to `.agents` so Cursor IDE and package-agnostic tools both work.
 */
export declare function ensureCursorAgentsSymlink(targetDir: string): void;
