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

function hashCanonicalFile(buf: Buffer): { tag: "T" | "B"; digest: string } {
  if (isBinaryBuffer(buf)) {
    return { tag: "B", digest: sha256Hex(buf) };
  }
  const normalized = buf.toString("utf-8").replace(/\r\n|\r/g, "\n");
  return { tag: "T", digest: sha256Hex(Buffer.from(normalized, "utf-8")) };
}

type TreeEntry = {
  tag: "T" | "B" | "L";
  relPath: string;
  digest: string;
};

/**
 * Compute a deterministic cross-platform SHA-256 tree hash.
 * Text files are LF-normalized UTF-8; binary files are hashed raw.
 * Never follows symlinks and excludes `.git` and `.zealakit-skill.json`.
 */
export function computeCanonicalTreeHash(rootDir: string): TreeHashResult {
  const resolved = path.resolve(rootDir);
  const entries: TreeEntry[] = [];

  const visit = (current: string): void => {
    const dirEntries = fs.readdirSync(current, { withFileTypes: true });
    for (const entry of dirEntries) {
      if (entry.name === ".git" || entry.name === MARKER_FILENAME) continue;
      const fullPath = path.join(current, entry.name);
      const relPosix = path.relative(resolved, fullPath).split(path.sep).join("/");
      const stat = fs.lstatSync(fullPath);

      if (stat.isSymbolicLink()) {
        const target = fs.readlinkSync(fullPath);
        entries.push({ tag: "L", relPath: relPosix, digest: sha256Hex(target) });
      } else if (stat.isDirectory()) {
        visit(fullPath);
      } else if (stat.isFile()) {
        const buf = fs.readFileSync(fullPath);
        const hashed = hashCanonicalFile(buf);
        entries.push({ tag: hashed.tag, relPath: relPosix, digest: hashed.digest });
      }
    }
  };

  if (fs.existsSync(resolved)) {
    visit(resolved);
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
