import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

import type { TreeHashResult } from "./types.js";

const MARKER_FILENAME = ".zealakit-skill.json";
const utf8Decoder = new TextDecoder("utf-8", { fatal: true });

function sha256Hex(data: Buffer | string): string {
  return crypto.createHash("sha256").update(data).digest("hex");
}

export function hashContentSha256(content: Buffer | string): string {
  return `sha256:${sha256Hex(content)}`;
}

function isBinaryBuffer(buf: Buffer): boolean {
  if (buf.includes(0)) return true;
  try {
    utf8Decoder.decode(buf);
    return false;
  } catch {
    return true;
  }
}

const LARGE_BINARY_THRESHOLD_BYTES = 1024 * 1024;

function streamSha256File(filePath: string): string {
  const hash = crypto.createHash("sha256");
  const fd = fs.openSync(filePath, "r");
  try {
    const chunk = Buffer.allocUnsafe(64 * 1024);
    while (true) {
      const bytesRead = fs.readSync(fd, chunk, 0, chunk.length, null);
      if (bytesRead === 0) break;
      hash.update(bytesRead === chunk.length ? chunk : chunk.subarray(0, bytesRead));
    }
  } finally {
    fs.closeSync(fd);
  }
  return hash.digest("hex");
}

function hashCanonicalFile(filePath: string, size: number): { tag: "T" | "B"; digest: string } {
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

type TreeEntry = {
  tag: "T" | "B" | "L";
  relPath: string;
  digest: string;
};

/**
 * Compute a deterministic cross-platform SHA-256 tree hash.
 * Text files are LF-normalized UTF-8; binary / >1 MiB files are hashed raw.
 * Never follows symlinks and excludes `.git` and `.zealakit-skill.json`.
 */
export function computeCanonicalTreeHash(rootDir: string): TreeHashResult {
  const resolved = path.resolve(rootDir);
  const entries: TreeEntry[] = [];

  const visit = (current: string): void => {
    let dirEntries: fs.Dirent[];
    try {
      dirEntries = fs.readdirSync(current, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of dirEntries) {
      if (entry.name === ".git" || entry.name === MARKER_FILENAME) continue;
      const fullPath = path.join(current, entry.name);
      const relPosix = path.relative(resolved, fullPath).split(path.sep).join("/");
      let stat: fs.Stats;
      try {
        stat = fs.lstatSync(fullPath);
      } catch {
        continue;
      }

      if (stat.isSymbolicLink()) {
        try {
          const target = fs.readlinkSync(fullPath);
          entries.push({ tag: "L", relPath: relPosix, digest: sha256Hex(target) });
        } catch {
          // Ignore disappearing symlink.
        }
      } else if (stat.isDirectory()) {
        visit(fullPath);
      } else if (stat.isFile()) {
        try {
          const hashed = hashCanonicalFile(fullPath, stat.size);
          entries.push({ tag: hashed.tag, relPath: relPosix, digest: hashed.digest });
        } catch {
          // Ignore unreadable file.
        }
      }
    }
  };

  try {
    const rootStat = fs.lstatSync(resolved);
    if (rootStat.isDirectory()) {
      visit(resolved);
    } else if (rootStat.isFile()) {
      const hashed = hashCanonicalFile(resolved, rootStat.size);
      entries.push({
        tag: hashed.tag,
        relPath: path.basename(resolved),
        digest: hashed.digest,
      });
    }
  } catch {
    // Missing or inaccessible root yields empty deterministic tree hash.
  }

  entries.sort((a, b) => (a.relPath < b.relPath ? -1 : a.relPath > b.relPath ? 1 : 0));

  const outer = crypto.createHash("sha256");
  for (const item of entries) {
    outer.update(`${item.tag}\t${item.relPath}\t${item.digest}\n`, "utf-8");
  }

  return {
    algorithm: "sha256",
    normalization: "utf8-lf-text-raw-binary",
    treeHash: `sha256:${outer.digest("hex")}`,
    fileCount: entries.length,
  };
}
