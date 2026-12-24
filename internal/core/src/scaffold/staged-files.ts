import fs from "node:fs";
import path from "node:path";

import { assertPathSegmentsSafe, assertStagingRealPath, resolveStagingPath } from "./paths.js";

/**
 * Safely write a generated file inside `targetDir`.
 * Verifies every existing path segment (including chained/dangling symlinks)
 * before `mkdirSync`, confirms the created parent real path, and refuses to
 * write through symlinks.
 */
export function writeStagedFile(
  targetDir: string,
  relativePath: string,
  content: string | Buffer,
): void {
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
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
      throw error;
    }
  }

  fs.writeFileSync(target, content, typeof content === "string" ? "utf-8" : undefined);
}

/** Strip concrete values from non-comment `KEY=value` lines so `.env.example` holds keys only. */
export function stripEnvExampleValues(content: string): string {
  const eol = content.includes("\r\n") ? "\r\n" : "\n";
  return content
    .split(/\r?\n/)
    .map((line) => {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) return line;
      const match = /^(\s*(?:export\s+)?)([A-Za-z_][A-Za-z0-9_]*)\s*=.*$/.exec(line);
      return match ? `${match[1]}${match[2]}=` : line;
    })
    .join(eol);
}

function appendEnvBlock(
  targetDir: string,
  relativePath: string,
  marker: string,
  section: string,
  createIfMissing: boolean,
): void {
  const file = resolveStagingPath(targetDir, relativePath);
  let existing = "";
  let fileExists = true;
  try {
    const stat = fs.lstatSync(file);
    if (stat.isSymbolicLink()) {
      throw new Error(`Refusing to read '${relativePath}' through a symbolic link.`);
    }
    assertStagingRealPath(targetDir, file);
    existing = fs.readFileSync(file, "utf-8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      if (!createIfMissing) return;
      fileExists = false;
    } else {
      throw error;
    }
  }

  if (fileExists && existing.includes(marker)) return;
  const eol = existing.includes("\r\n") ? "\r\n" : "\n";
  const body = section.trimEnd();
  const normalizedBlock = eol === "\r\n" ? body.replace(/\r?\n/g, "\r\n") : body;
  const trimmed = existing.trimEnd();
  const next = trimmed
    ? `${trimmed}${eol}${eol}${normalizedBlock}${eol}`
    : `${normalizedBlock}${eol}`;
  writeStagedFile(targetDir, relativePath, next);
}

/**
 * Append a recipe's env section to `.env` (with runnable local defaults) and
 * `.env.example` (stripped to `KEY=` only) if `marker` is not already present.
 */
export function appendEnvSection(targetDir: string, marker: string, section: string): void {
  const hasExample = fs.existsSync(resolveStagingPath(targetDir, ".env.example"));
  appendEnvBlock(targetDir, ".env", marker, section, hasExample);
  appendEnvBlock(targetDir, ".env.example", marker, stripEnvExampleValues(section), false);
}
