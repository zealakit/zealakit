import fs from "node:fs";
import {
  appendEnvSection,
  assertStagingRealPath,
  resolveStagingPath,
  writeStagedFile,
} from "@zealakit/core/ecosystem";

export { appendEnvSection, writeStagedFile };

/** Append missing `require` lines to the generated go.mod. */
export function addGoRequires(
  targetDir: string,
  modules: Record<string, string>,
  recipeName: string,
): void {
  const goModPath = resolveStagingPath(targetDir, "go.mod");
  if (!fs.existsSync(goModPath)) {
    throw new Error(`${recipeName} recipe requires a Go module (go.mod is missing).`);
  }
  assertStagingRealPath(targetDir, goModPath);

  let raw = fs.readFileSync(goModPath, "utf-8");
  for (const [modulePath, version] of Object.entries(modules)) {
    const escaped = modulePath.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const indirectRe = new RegExp(`^([\\t ]*${escaped})\\s+([^\\s]+)\\s+//\\s*indirect\\s*$`, "m");
    if (indirectRe.test(raw)) {
      raw = raw.replace(indirectRe, `$1 ${version}`);
      continue;
    }
    if (raw.includes(modulePath)) {
      continue;
    }
    raw = `${raw.trimEnd()}\n\nrequire ${modulePath} ${version}\n`;
  }
  writeStagedFile(targetDir, "go.mod", raw);
}

/** Merge a recipe's go.sum fragment into the generated go.sum. */
export function mergeGoSum(targetDir: string, fragmentPath: string): void {
  const sumPath = resolveStagingPath(targetDir, "go.sum");
  const fragment = fs.readFileSync(fragmentPath, "utf-8");
  let existing = "";
  try {
    const stat = fs.lstatSync(sumPath);
    if (stat.isSymbolicLink()) {
      throw new Error("Refusing to read 'go.sum' through a symbolic link.");
    }
    assertStagingRealPath(targetDir, sumPath);
    existing = fs.readFileSync(sumPath, "utf-8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }

  const lines = new Set(existing.split(/\r?\n/).filter(Boolean));
  for (const line of fragment.split(/\r?\n/).filter(Boolean)) {
    lines.add(line);
  }
  writeStagedFile(targetDir, "go.sum", `${[...lines].join("\n")}\n`);
}

/** Append Makefile targets once (no-op when the marker is already present or there is no Makefile). */
export function appendMakefileTargets(targetDir: string, marker: string, targets: string): void {
  const file = resolveStagingPath(targetDir, "Makefile");
  if (!fs.existsSync(file)) {
    return;
  }
  assertStagingRealPath(targetDir, file);
  const raw = fs.readFileSync(file, "utf-8");
  if (raw.includes(marker)) {
    return;
  }
  writeStagedFile(targetDir, "Makefile", `${raw.trimEnd()}\n\n${targets.trimEnd()}\n`);
}

export type SqlDialect = "postgres" | "mysql";

/** Which SQL database recipe is selected (`requiresAnyOf` guarantees one for migration/query tools). */
export function selectedSqlDialect(recipeIds: readonly string[]): SqlDialect {
  return recipeIds.includes("mysql") ? "mysql" : "postgres";
}
