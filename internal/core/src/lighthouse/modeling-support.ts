import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export type ModelingSupportKind = "plugin" | "skill" | "tool";

export type ModelingSupportMatch = {
  kind: ModelingSupportKind;
  id: string;
  location: string;
};

export type ModelingSupportReport = {
  present: boolean;
  action: "use-existing" | "suggest-sculta";
  matches: ModelingSupportMatch[];
  guideCommand: "zealakit tools guide sculta" | null;
};

const MODELING_IDS = new Set([
  "sculta",
  "sculta-3d",
  "sculta-mcp",
  "blender",
  "blender-mcp",
  "mcp-blender",
  "3d",
  "3d-modeling",
  "gltf",
  "cad",
]);

const PATH_TOOLS = ["sculta", "sculta-mcp", "blender"] as const;

export type ModelingSupportOptions = {
  homeDir?: string;
  pathEnv?: string;
};

function skillBases(
  projectDir: string,
  homeDir: string,
): Array<{ base: string; kind: ModelingSupportKind }> {
  const root = path.resolve(projectDir);
  const bases: Array<{ base: string; kind: ModelingSupportKind }> = [
    { base: path.join(root, ".agents/skills"), kind: "skill" },
    { base: path.join(root, ".cursor/skills"), kind: "skill" },
    { base: path.join(root, ".claude/skills"), kind: "skill" },
    { base: path.join(root, ".claude/plugins"), kind: "plugin" },
  ];
  if (homeDir) {
    const home = path.resolve(homeDir);
    bases.push(
      { base: path.join(home, ".agents/skills"), kind: "skill" },
      { base: path.join(home, ".cursor/skills"), kind: "skill" },
      { base: path.join(home, ".claude/skills"), kind: "skill" },
      { base: path.join(home, ".claude/plugins"), kind: "plugin" },
    );
  }
  return bases;
}

function listModelingDirs(base: string, kind: ModelingSupportKind): ModelingSupportMatch[] {
  if (!fs.existsSync(base)) return [];
  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(base, { withFileTypes: true });
  } catch {
    return [];
  }
  const matches: ModelingSupportMatch[] = [];
  for (const entry of entries) {
    if (!entry.isDirectory() || entry.isSymbolicLink()) continue;
    const id = entry.name.toLowerCase();
    if (!MODELING_IDS.has(id)) continue;
    matches.push({
      kind,
      id,
      location: path.join(base, entry.name),
    });
  }
  return matches;
}

function findOnPath(name: string, pathEnv: string): string | undefined {
  const extensions = process.platform === "win32" ? [".exe", ".cmd", ".bat", ""] : [""];
  for (const dir of pathEnv.split(path.delimiter)) {
    if (!dir) continue;
    for (const extension of extensions) {
      const candidate = path.join(dir, `${name}${extension}`);
      try {
        const stat = fs.statSync(candidate);
        if (stat.isFile()) return candidate;
      } catch {
        // Missing or unreadable PATH entries are ignored.
      }
    }
  }
  return undefined;
}

export function inspect3dModelingSupport(
  projectDir: string,
  options: ModelingSupportOptions = {},
): ModelingSupportReport {
  const homeDir = options.homeDir ?? process.env.HOME ?? process.env.USERPROFILE ?? os.homedir();
  const pathEnv = options.pathEnv ?? process.env.PATH ?? "";
  const matches: ModelingSupportMatch[] = [];
  const seen = new Set<string>();

  for (const { base, kind } of skillBases(projectDir, homeDir)) {
    for (const match of listModelingDirs(base, kind)) {
      if (seen.has(match.location)) continue;
      seen.add(match.location);
      matches.push(match);
    }
  }

  for (const name of PATH_TOOLS) {
    const location = findOnPath(name, pathEnv);
    if (!location || seen.has(location)) continue;
    seen.add(location);
    matches.push({ kind: "tool", id: name, location });
  }

  const present = matches.length > 0;
  return {
    present,
    action: present ? "use-existing" : "suggest-sculta",
    matches,
    guideCommand: present ? null : "zealakit tools guide sculta",
  };
}
