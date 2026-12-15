import fs from "node:fs";
import {
  appendEnvSection,
  assertStagingRealPath,
  resolveStagingPath,
  writeStagedFile,
} from "@zealakit/core/ecosystem";

export { appendEnvSection, writeStagedFile };

function compareGoSemver(a: string, b: string): number {
  const parse = (v: string): [number, number, number, string] | undefined => {
    const m = /^v(\d+)\.(\d+)\.(\d+)(.*)$/.exec(v.trim());
    if (!m) return undefined;
    return [Number(m[1]), Number(m[2]), Number(m[3]), m[4] ?? ""];
  };
  const pa = parse(a);
  const pb = parse(b);
  if (!pa || !pb) return 0;
  for (let i = 0; i < 3; i += 1) {
    if (pa[i]! !== pb[i]!) return (pa[i]! as number) - (pb[i]! as number);
  }
  if (pa[3] === pb[3]) return 0;
  if (pa[3] === "") return 1;
  if (pb[3] === "") return -1;
  return pa[3] < pb[3] ? -1 : 1;
}

/** Read declared `require` modules from go.mod (`modulePath -> { version, indirect }`). */
export function readGoModRequires(
  raw: string,
): Record<string, { version: string; indirect: boolean }> {
  const result: Record<string, { version: string; indirect: boolean }> = Object.create(
    null,
  ) as Record<string, { version: string; indirect: boolean }>;
  let inBlock = false;
  for (const rawLine of raw.split(/\r?\n/)) {
    const isIndirect = /\/\/\s*indirect\b/.test(rawLine);
    const line = rawLine.replace(/\/\/.*$/, "").trim();
    if (/^require\s*\($/.test(line)) {
      inBlock = true;
      continue;
    }
    if (inBlock && line === ")") {
      inBlock = false;
      continue;
    }
    const single = /^require\s+(?:"([^"]+)"|(\S+))\s+(v\S+)$/.exec(line);
    const block = inBlock ? /^(?:"([^"]+)"|(\S+))\s+(v\S+)$/.exec(line) : null;
    const match = single ?? block;
    const mod = match?.[1] ?? match?.[2];
    const ver = match?.[3];
    if (mod && ver && mod !== "__proto__" && mod !== "constructor" && mod !== "prototype") {
      result[mod] = { version: ver, indirect: isIndirect };
    }
  }
  return result;
}

/** Merge `require` entries into `go.mod` contents (promoting indirect entries without downgrading). */
export function mergeGoModRequires(rawInput: string, modules: Record<string, string>): string {
  let raw = rawInput;
  for (const [modulePath, requestedVersion] of Object.entries(modules)) {
    const escaped = modulePath.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const indirectRe = new RegExp(
      `^([\\t ]*(?:require[\\t ]+)?${escaped})[\\t ]+(v[^\\s]+)[\\t ]*\\/\\/[\\t ]*indirect\\s*$`,
      "m",
    );
    const indirectMatch = indirectRe.exec(raw);
    if (indirectMatch) {
      const existingVer = indirectMatch[2] ?? requestedVersion;
      const targetVer =
        compareGoSemver(existingVer, requestedVersion) > 0 ? existingVer : requestedVersion;
      raw = raw.replace(indirectRe, `$1 ${targetVer}`);
      continue;
    }
    const directRe = new RegExp(
      `^(?:[\\t ]+|require[\\t ]+)${escaped}[\\t ]+v[^\\s]+(?:[\\t ]|$)`,
      "m",
    );
    if (directRe.test(raw)) {
      continue;
    }
    raw = `${raw.trimEnd()}\n\nrequire ${modulePath} ${requestedVersion}\n`;
  }
  return raw;
}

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

  const raw = mergeGoModRequires(fs.readFileSync(goModPath, "utf-8"), modules);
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
