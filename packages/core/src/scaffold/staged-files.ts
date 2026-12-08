import fs from "node:fs";
import path from "node:path";

import { assertStagingRealPath, resolveStagingPath } from "./paths.js";

/**
 * Safely write a generated file inside `targetDir`.
 * Verifies the deepest existing ancestor before `mkdirSync`, confirms the
 * created parent real path, and refuses to write through symlinks.
 */
export function writeStagedFile(
  targetDir: string,
  relativePath: string,
  content: string | Buffer,
): void {
  const target = resolveStagingPath(targetDir, relativePath);
  const parent = path.dirname(target);
  const resolvedRoot = path.resolve(targetDir);

  let ancestor = parent;
  while (!fs.existsSync(ancestor) && ancestor !== resolvedRoot) {
    const up = path.dirname(ancestor);
    if (up === ancestor) break;
    ancestor = up;
  }
  assertStagingRealPath(targetDir, ancestor);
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

/**
 * Append a recipe's `.env.example` section if `marker` is not already present,
 * validating every read and write inside `targetDir` (no-op when `.env.example`
 * does not exist in the template).
 */
export function appendEnvSection(targetDir: string, marker: string, section: string): void {
  const file = resolveStagingPath(targetDir, ".env.example");
  let existing: string;
  try {
    const stat = fs.lstatSync(file);
    if (stat.isSymbolicLink()) {
      throw new Error("Refusing to read '.env.example' through a symbolic link.");
    }
    assertStagingRealPath(targetDir, file);
    existing = fs.readFileSync(file, "utf-8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return;
    throw error;
  }

  if (existing.includes(marker)) return;
  const eol = existing.includes("\r\n") ? "\r\n" : "\n";
  const body = section.trimEnd();
  const normalizedBlock = eol === "\r\n" ? body.replace(/\r?\n/g, "\r\n") : body;
  const trimmed = existing.trimEnd();
  const next = trimmed
    ? `${trimmed}${eol}${eol}${normalizedBlock}${eol}`
    : `${normalizedBlock}${eol}`;
  writeStagedFile(targetDir, ".env.example", next);
}
