import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
/**
 * Walk upward from `fromMetaUrl` (or directory path) to find the closest
 * `package.json` matching `packageName`. Replaces hardcoded `"zealakit"` lookups.
 */
export function findNamedPackageRoot(packageName, fromMetaUrlOrDir) {
    const start = fromMetaUrlOrDir.startsWith("file:")
        ? path.dirname(fileURLToPath(fromMetaUrlOrDir))
        : path.resolve(fromMetaUrlOrDir);
    let dir = start;
    while (true) {
        const manifest = path.join(dir, "package.json");
        if (fs.existsSync(manifest)) {
            try {
                const parsed = JSON.parse(fs.readFileSync(manifest, "utf-8"));
                if (parsed?.name === packageName) {
                    return dir;
                }
            }
            catch {
                // Ignore unreadable or malformed ancestor package.json files and keep walking up.
            }
        }
        const parent = path.dirname(dir);
        if (parent === dir) {
            throw new Error(`Could not locate the '${packageName}' package root from '${start}'.`);
        }
        dir = parent;
    }
}
/** `$ZEALAKIT_CONFIG_DIR`, else `$XDG_CONFIG_HOME/zealakit`, else `~/.config/zealakit`. */
export function resolveUserConfigDir(env = process.env) {
    if (env.ZEALAKIT_CONFIG_DIR)
        return env.ZEALAKIT_CONFIG_DIR;
    const base = env.XDG_CONFIG_HOME || path.join(os.homedir(), ".config");
    return path.join(base, "zealakit");
}
/** `$XDG_DATA_HOME/zealakit/tools`, else `~/.local/share/zealakit/tools`. */
export function resolveUserToolsDir(env = process.env) {
    const base = env.XDG_DATA_HOME || path.join(os.homedir(), ".local", "share");
    return path.join(base, "zealakit", "tools");
}
export function lstatOrUndefined(target) {
    try {
        return fs.lstatSync(target);
    }
    catch {
        return undefined;
    }
}
export function statOrUndefined(target) {
    try {
        return fs.statSync(target);
    }
    catch {
        return undefined;
    }
}
/** Normalize case on case-insensitive platforms before containment checks. */
function comparablePath(value) {
    return process.platform === "win32" ? value.toLowerCase() : value;
}
/** Whether `candidatePath` is `rootDir` itself or a descendant (lexical, no symlink resolution). */
export function isPathInsideRoot(rootDir, candidatePath) {
    const relative = path.relative(comparablePath(path.resolve(rootDir)), comparablePath(path.resolve(candidatePath)));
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
export function resolveStagingPath(stagingRoot, targetPath) {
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
export function assertStagingRealPath(stagingRoot, absolutePath) {
    const root = path.resolve(stagingRoot);
    const realRoot = fs.realpathSync(root);
    const realTarget = fs.realpathSync(absolutePath);
    if (!isPathInsideRoot(realRoot, realTarget)) {
        throw new Error(`Path '${absolutePath}' escapes the staging directory '${root}' via a symbolic link.`);
    }
}
const MAX_SYMLINK_HOPS = 40;
function resolveSymlinkSegmentChain(realRoot, logicalRoot, linkPath, label) {
    try {
        const resolvedReal = fs.realpathSync(linkPath);
        if (!isPathInsideRoot(realRoot, resolvedReal)) {
            throw new Error(`Refusing to write through symbolic link '${label}' that points outside '${realRoot}'.`);
        }
        return resolvedReal;
    }
    catch (error) {
        const code = error.code;
        if (code === "ELOOP") {
            throw new Error(`Symbolic link loop detected while resolving '${label}'.`, { cause: error });
        }
        if (code !== "ENOENT") {
            throw error;
        }
    }
    let hops = 0;
    const resolveRawTarget = (currentLink) => {
        hops += 1;
        if (hops > MAX_SYMLINK_HOPS) {
            throw new Error(`Symbolic link loop detected while resolving '${label}'.`);
        }
        const rawTarget = fs.readlinkSync(currentLink);
        let base;
        let remaining;
        if (path.isAbsolute(rawTarget)) {
            const parsed = path.parse(rawTarget);
            base = parsed.root;
            remaining = rawTarget
                .slice(parsed.root.length)
                .split(/[\\/]+/)
                .filter(Boolean);
        }
        else {
            base = fs.realpathSync(path.dirname(currentLink));
            remaining = rawTarget.split(/[\\/]+/).filter(Boolean);
        }
        let cur = base;
        for (const seg of remaining) {
            if (seg === ".")
                continue;
            if (seg === "..") {
                cur = path.dirname(cur);
                continue;
            }
            cur = path.join(cur, seg);
            try {
                const st = fs.lstatSync(cur);
                if (st.isSymbolicLink()) {
                    cur = resolveRawTarget(cur);
                }
                else {
                    cur = fs.realpathSync(cur);
                }
            }
            catch (error) {
                if (error.code !== "ENOENT")
                    throw error;
            }
        }
        return cur;
    };
    const rawTarget = fs.readlinkSync(linkPath);
    const finalTarget = resolveRawTarget(linkPath);
    const insideLogicalRoot = path.isAbsolute(rawTarget) && isPathInsideRoot(logicalRoot, finalTarget);
    if (!isPathInsideRoot(realRoot, finalTarget) && !insideLogicalRoot) {
        throw new Error(`Refusing to write through symbolic link '${label}' that points outside '${realRoot}'.`);
    }
    assertDeepestExistingAncestorInsideRoot(realRoot, logicalRoot, finalTarget, label);
    return finalTarget;
}
/**
 * Walk upward from `targetPath` to the deepest existing path (resolving any
 * dangling symlinks along the way) and verify it stays inside `realRoot`.
 */
export function assertDeepestExistingAncestorInsideRoot(realRoot, logicalRoot, targetPath, label) {
    const current = path.resolve(targetPath);
    let probe = current;
    let stat;
    while (true) {
        try {
            stat = fs.lstatSync(probe);
            break;
        }
        catch (error) {
            if (error.code !== "ENOENT") {
                throw error;
            }
            const parent = path.dirname(probe);
            if (parent === probe)
                break;
            probe = parent;
        }
    }
    if (!stat)
        return;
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
export function assertPathSegmentsSafe(rootDir, targetPath, options = {}) {
    const resolvedRoot = path.resolve(rootDir);
    const resolvedTarget = path.resolve(resolvedRoot, targetPath);
    const label = options.label ?? targetPath;
    if (!isPathInsideRoot(resolvedRoot, resolvedTarget)) {
        throw new Error(`Path '${label}' resolves outside '${resolvedRoot}'.`);
    }
    const realRoot = fs.realpathSync(resolvedRoot);
    const rel = path.relative(resolvedRoot, resolvedTarget);
    if (rel === "")
        return;
    const segments = rel.split(path.sep);
    let cur = resolvedRoot;
    for (let i = 0; i < segments.length; i += 1) {
        cur = path.join(cur, segments[i]);
        let stat;
        try {
            stat = fs.lstatSync(cur);
        }
        catch (error) {
            if (error.code === "ENOENT") {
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
        }
        else if (i === segments.length - 1) {
            assertStagingRealPath(resolvedRoot, cur);
        }
    }
}
export function isSafeDirectoryInsideRoot(rootDir, absSubdir) {
    try {
        assertPathSegmentsSafe(rootDir, absSubdir, { refuseLeafSymlink: true });
        return fs.lstatSync(absSubdir).isDirectory();
    }
    catch {
        return false;
    }
}
export function readFileInsideRoot(rootDir, relPath, options = {}) {
    const maxBytes = options.maxBytes ?? 2 * 1024 * 1024;
    let target;
    try {
        target = resolveStagingPath(rootDir, relPath);
        assertPathSegmentsSafe(rootDir, target, { refuseLeafSymlink: true });
    }
    catch (error) {
        if (options.throwOnEscape)
            throw error;
        return undefined;
    }
    try {
        const stat = fs.lstatSync(target);
        if (!stat.isFile() || stat.size > maxBytes)
            return undefined;
        return fs.readFileSync(target);
    }
    catch {
        return undefined;
    }
}
export function readTextInsideRoot(rootDir, relPath, options = {}) {
    const buf = readFileInsideRoot(rootDir, relPath, options);
    return buf ? buf.toString("utf-8") : undefined;
}
export function assertStagingSymlinksSafe(stagingRoot, options = {}) {
    const root = path.resolve(stagingRoot);
    const realRoot = fs.realpathSync(root);
    const visit = (dir) => {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
            const fullPath = path.join(dir, entry.name);
            if (entry.isSymbolicLink()) {
                resolveSymlinkSegmentChain(realRoot, root, fullPath, fullPath);
                continue;
            }
            if (entry.isDirectory()) {
                if (options.skipDirs?.has(entry.name))
                    continue;
                visit(fullPath);
            }
        }
    };
    visit(root);
}
/**
 * Safely write a generated file inside `targetDir`.
 * Verifies every existing path segment (including chained/dangling symlinks)
 * before `mkdirSync`, confirms the created parent real path, and refuses to
 * write through symlinks.
 */
export function writeStagedFile(targetDir, relativePath, content) {
    const target = resolveStagingPath(targetDir, relativePath);
    const parent = path.dirname(target);
    assertPathSegmentsSafe(targetDir, target, { refuseLeafSymlink: true, label: relativePath });
    fs.mkdirSync(parent, { recursive: true });
    assertStagingRealPath(targetDir, parent);
    try {
        const stat = fs.lstatSync(target);
        if (stat.isSymbolicLink()) {
            throw new Error(`Refusing to write through symbolic link '${relativePath}'.`);
        }
        assertStagingRealPath(targetDir, target);
    }
    catch (error) {
        if (error.code !== "ENOENT") {
            throw error;
        }
    }
    fs.writeFileSync(target, content, typeof content === "string" ? "utf-8" : undefined);
}
/**
 * Canonical agent docs live in `.agents/`. `.cursor` must be a relative symlink
 * to `.agents` so Cursor IDE and package-agnostic tools both work.
 */
export function ensureCursorAgentsSymlink(targetDir) {
    const agentsDir = resolveStagingPath(targetDir, ".agents");
    const cursorPath = resolveStagingPath(targetDir, ".cursor");
    if (!fs.existsSync(agentsDir)) {
        return;
    }
    assertStagingRealPath(targetDir, agentsDir);
    if (!fs.statSync(agentsDir).isDirectory()) {
        throw new Error("Agent docs path '.agents' must be a directory (found a file).");
    }
    try {
        const cursorStat = fs.lstatSync(cursorPath);
        if (cursorStat.isSymbolicLink() && fs.readlinkSync(cursorPath) === ".agents") {
            return;
        }
        if (cursorStat.isSymbolicLink()) {
            fs.unlinkSync(cursorPath);
        }
        else {
            fs.rmSync(cursorPath, { recursive: true, force: true });
        }
    }
    catch (error) {
        if (error.code !== "ENOENT") {
            throw error;
        }
    }
    try {
        fs.symlinkSync(".agents", cursorPath, "dir");
    }
    catch (error) {
        const code = error.code;
        if (process.platform === "win32" && (code === "EPERM" || code === "EACCES")) {
            throw new Error("Could not create the '.cursor' directory symlink. On Windows, enable Developer Mode or grant symlink privileges, then retry.", { cause: error });
        }
        throw error;
    }
}
