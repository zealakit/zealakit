import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
const MARKER_FILENAME = ".zealakit-skill.json";
const utf8Decoder = new TextDecoder("utf-8", { fatal: true });
function sha256Hex(data) {
    return crypto.createHash("sha256").update(data).digest("hex");
}
export function hashContentSha256(content) {
    return `sha256:${sha256Hex(content)}`;
}
function isBinaryBuffer(buf) {
    if (buf.includes(0))
        return true;
    try {
        utf8Decoder.decode(buf);
        return false;
    }
    catch {
        return true;
    }
}
const LARGE_BINARY_THRESHOLD_BYTES = 1024 * 1024;
export function streamSha256File(filePath) {
    const hash = crypto.createHash("sha256");
    const fd = fs.openSync(filePath, "r");
    try {
        const chunk = Buffer.allocUnsafe(64 * 1024);
        while (true) {
            const bytesRead = fs.readSync(fd, chunk, 0, chunk.length, null);
            if (bytesRead === 0)
                break;
            hash.update(bytesRead === chunk.length ? chunk : chunk.subarray(0, bytesRead));
        }
    }
    finally {
        fs.closeSync(fd);
    }
    return hash.digest("hex");
}
function hashCanonicalFile(filePath, size) {
    if (size > LARGE_BINARY_THRESHOLD_BYTES) {
        return { tag: "B", digest: streamSha256File(filePath) };
    }
    const buf = fs.readFileSync(filePath);
    if (isBinaryBuffer(buf)) {
        return { tag: "B", digest: sha256Hex(buf) };
    }
    const normalized = buf.toString("utf-8").replace(/\r\n|\r/g, "\n");
    return { tag: "T", digest: sha256Hex(normalized) };
}
const DEFAULT_TREE_HASH_MAX_FILES = 5000;
const DEFAULT_TREE_HASH_MAX_TOTAL_BYTES = 64 * 1024 * 1024;
const DEFAULT_TREE_HASH_MAX_DEPTH = 24;
/**
 * Compute a deterministic cross-platform SHA-256 tree hash.
 * Text files are LF-normalized UTF-8; binary / >1 MiB files are hashed raw.
 * Never follows symlinks, excludes `.git` and `.zealakit-skill.json`, and
 * enforces file/byte/depth budgets with deterministic sentinel entries.
 */
export function computeCanonicalTreeHash(rootDir, budget = {}) {
    const maxFiles = budget.maxFiles ?? DEFAULT_TREE_HASH_MAX_FILES;
    const maxTotalBytes = budget.maxTotalBytes ?? DEFAULT_TREE_HASH_MAX_TOTAL_BYTES;
    const maxDepth = budget.maxDepth ?? DEFAULT_TREE_HASH_MAX_DEPTH;
    const resolved = path.resolve(rootDir);
    const entries = [];
    let filesVisited = 0;
    let totalBytes = 0;
    let truncated = false;
    const visit = (current, baseDir, depth) => {
        if (truncated)
            return;
        if (depth > maxDepth) {
            truncated = true;
            const rel = path.relative(baseDir, current).split(path.sep).join("/") || ".";
            entries.push({ tag: "E", relPath: rel, digest: "budget-depth-exceeded" });
            return;
        }
        let dirEntries;
        try {
            dirEntries = fs.readdirSync(current, { withFileTypes: true });
        }
        catch {
            const rel = path.relative(baseDir, current).split(path.sep).join("/") || ".";
            entries.push({ tag: "E", relPath: rel, digest: "unreadable-dir" });
            return;
        }
        dirEntries.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
        for (const entry of dirEntries) {
            if (truncated)
                return;
            if (entry.name === ".git" || entry.name === MARKER_FILENAME)
                continue;
            const fullPath = path.join(current, entry.name);
            const relPosix = path.relative(baseDir, fullPath).split(path.sep).join("/");
            let stat;
            try {
                stat = fs.lstatSync(fullPath);
            }
            catch {
                entries.push({ tag: "E", relPath: relPosix, digest: "lstat-failed" });
                continue;
            }
            if (stat.isSymbolicLink()) {
                try {
                    const target = fs.readlinkSync(fullPath);
                    entries.push({ tag: "L", relPath: relPosix, digest: sha256Hex(target) });
                }
                catch {
                    entries.push({ tag: "E", relPath: relPosix, digest: "readlink-failed" });
                }
            }
            else if (stat.isDirectory()) {
                visit(fullPath, baseDir, depth + 1);
            }
            else if (stat.isFile()) {
                if (filesVisited >= maxFiles || totalBytes + stat.size > maxTotalBytes) {
                    truncated = true;
                    entries.push({ tag: "E", relPath: relPosix, digest: "budget-exceeded" });
                    return;
                }
                filesVisited += 1;
                totalBytes += stat.size;
                try {
                    const hashed = hashCanonicalFile(fullPath, stat.size);
                    entries.push({ tag: hashed.tag, relPath: relPosix, digest: hashed.digest });
                }
                catch {
                    entries.push({ tag: "E", relPath: relPosix, digest: "unreadable-file" });
                }
            }
            else {
                entries.push({ tag: "E", relPath: relPosix, digest: "special-entry" });
            }
        }
    };
    try {
        const rootStat = fs.lstatSync(resolved);
        if (rootStat.isSymbolicLink()) {
            const target = fs.realpathSync(resolved);
            const targetStat = fs.lstatSync(target);
            if (targetStat.isDirectory())
                visit(target, target, 0);
            else if (targetStat.isFile()) {
                if (targetStat.size > maxTotalBytes) {
                    entries.push({ tag: "E", relPath: path.basename(resolved), digest: "budget-exceeded" });
                }
                else {
                    const hashed = hashCanonicalFile(target, targetStat.size);
                    entries.push({
                        tag: hashed.tag,
                        relPath: path.basename(resolved),
                        digest: hashed.digest,
                    });
                }
            }
        }
        else if (rootStat.isDirectory()) {
            visit(resolved, resolved, 0);
        }
        else if (rootStat.isFile()) {
            if (rootStat.size > maxTotalBytes) {
                entries.push({ tag: "E", relPath: path.basename(resolved), digest: "budget-exceeded" });
            }
            else {
                const hashed = hashCanonicalFile(resolved, rootStat.size);
                entries.push({
                    tag: hashed.tag,
                    relPath: path.basename(resolved),
                    digest: hashed.digest,
                });
            }
        }
    }
    catch {
        // Missing or inaccessible root yields empty deterministic tree hash.
    }
    entries.sort((a, b) => (a.relPath < b.relPath ? -1 : a.relPath > b.relPath ? 1 : 0));
    const outer = crypto.createHash("sha256");
    for (const item of entries) {
        outer.update(`${item.tag}\0${item.relPath}\0${item.digest}\0`, "utf-8");
    }
    return {
        algorithm: "sha256",
        normalization: "utf8-lf-text-raw-binary",
        treeHash: `sha256:${outer.digest("hex")}`,
        fileCount: entries.length,
        ...(truncated ? { truncated: true } : {}),
    };
}
