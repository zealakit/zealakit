import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { sanitizeExcerpt } from "@zealakit/zlk-sdk/security";

import { ensureCursorAgentsSymlink } from "../scaffold/agent-docs.js";
import {
  assertPathSegmentsSafe,
  assertStagingRealPath,
  readTextInsideRoot,
  resolveStagingPath,
} from "../scaffold/paths.js";
import { writeStagedFile } from "../scaffold/staged-files.js";
import { auditSkillDirectory } from "../security/workspace-audit.js";
import {
  getProgressiveSkill,
  listProgressiveSkills,
  resolveBundledProgressiveSkillDir,
  resolveKitSkillsRoot,
} from "./skills-catalog.js";
import type {
  InstalledSkillStatus,
  ProgressiveSkillEntry,
  SkillAddResult,
  SkillListFilter,
  SkillManagedMarker,
  SkillUpgradeItem,
  SkillUpgradeReport,
  UpgradePolicyMode,
} from "./types.js";

const MARKER_FILE = ".zealakit-skill.json";
const DEFAULT_SKILL_FILE = "SKILL.md";
const MAX_BUNDLED_SKILL_DEPTH = 4;
const MAX_BUNDLED_SKILL_FILES = 64;

export type CompanionHarnessPlugin = {
  id: string;
  kind: "skill" | "tool";
  locations: string[];
  scope: "workspace" | "global-advisory";
  audited: boolean;
  auditVerdict?: "pass" | "warn" | "block";
};

const COMPANION_SKILL_IDS = [
  "design-patterns",
  "system-design",
  "grill-me",
  "ba",
  "uxui",
  "terse-chat",
] as const;
const COMPANION_TOOL_IDS = ["graphify", "archify", "dify", "sculta"] as const;

function sha256(content: string): string {
  return crypto.createHash("sha256").update(content, "utf-8").digest("hex");
}

function readManagedMarker(projectDir: string, relSkillDir: string): SkillManagedMarker | null {
  try {
    const raw = readTextInsideRoot(projectDir, `${relSkillDir}/${MARKER_FILE}`, {
      maxBytes: 256 * 1024,
    });
    if (raw === undefined) return null;
    const parsed = JSON.parse(raw) as unknown;
    if (
      typeof parsed === "object" &&
      parsed !== null &&
      (parsed as { managedBy?: unknown }).managedBy === "zealakit" &&
      typeof (parsed as { id?: unknown }).id === "string" &&
      typeof (parsed as { version?: unknown }).version === "string" &&
      typeof (parsed as { fileHashes?: unknown }).fileHashes === "object" &&
      (parsed as { fileHashes?: unknown }).fileHashes !== null
    ) {
      return parsed as SkillManagedMarker;
    }
    return null;
  } catch {
    return null;
  }
}

function isSafeSkillRelPath(relPath: string): boolean {
  if (
    relPath.length === 0 ||
    relPath.startsWith("/") ||
    relPath.includes("\\") ||
    relPath.includes("\0")
  ) {
    return false;
  }
  const segments = relPath.split("/");
  return segments.every(
    (seg) => seg.length > 0 && seg !== "." && seg !== ".." && !seg.startsWith("."),
  );
}

function findModifiedSkillFiles(
  skillDir: string,
  relSkillDir: string,
  marker: SkillManagedMarker | null,
): string[] {
  if (!marker) {
    return fs.existsSync(path.join(skillDir, DEFAULT_SKILL_FILE))
      ? [`${relSkillDir}/${DEFAULT_SKILL_FILE}`]
      : [];
  }
  const modified: string[] = [];
  for (const [relFile, expectedHash] of Object.entries(marker.fileHashes)) {
    if (!isSafeSkillRelPath(relFile) || typeof expectedHash !== "string") {
      modified.push(`${relSkillDir}/${MARKER_FILE}`);
      continue;
    }
    let fullPath: string;
    try {
      fullPath = resolveStagingPath(skillDir, relFile);
      assertPathSegmentsSafe(skillDir, fullPath, { refuseLeafSymlink: true });
    } catch {
      modified.push(`${relSkillDir}/${relFile}`);
      continue;
    }
    try {
      const stat = fs.lstatSync(fullPath);
      if (stat.isSymbolicLink() || !stat.isFile() || stat.size > 1024 * 1024) {
        modified.push(`${relSkillDir}/${relFile}`);
        continue;
      }
      const actual = sha256(fs.readFileSync(fullPath, "utf-8"));
      if (actual !== expectedHash) {
        modified.push(`${relSkillDir}/${relFile}`);
      }
    } catch {
      modified.push(`${relSkillDir}/${relFile}`);
    }
  }

  // Detect unexpected extra files, nested subdirectories, or symlinks dropped into the managed skill folder.
  const declared = new Set(Object.keys(marker.fileHashes));
  const MAX_UNEXPECTED_ENTRIES = 500;
  const MAX_UNEXPECTED_DEPTH = 8;
  let visitedEntries = 0;
  let walkLimitHit = false;
  const visitUnexpected = (current: string, depth: number): void => {
    if (walkLimitHit) return;
    if (depth > MAX_UNEXPECTED_DEPTH) {
      walkLimitHit = true;
      modified.push(`${relSkillDir}/<unexpected-walk-limit>`);
      return;
    }
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(current, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (walkLimitHit) return;
      if (current === skillDir && entry.name === MARKER_FILE) continue;
      visitedEntries += 1;
      if (visitedEntries > MAX_UNEXPECTED_ENTRIES) {
        walkLimitHit = true;
        modified.push(`${relSkillDir}/<unexpected-walk-limit>`);
        return;
      }
      const fullPath = path.join(current, entry.name);
      const relPosix = path.relative(skillDir, fullPath).split(path.sep).join("/");
      let stat: fs.Stats;
      try {
        stat = fs.lstatSync(fullPath);
      } catch {
        continue;
      }
      if (stat.isSymbolicLink()) {
        modified.push(sanitizeExcerpt(`${relSkillDir}/${relPosix}`, 160));
      } else if (stat.isDirectory()) {
        visitUnexpected(fullPath, depth + 1);
      } else if (stat.isFile() && !declared.has(relPosix)) {
        modified.push(sanitizeExcerpt(`${relSkillDir}/${relPosix}`, 160));
      }
    }
  };
  visitUnexpected(skillDir, 0);

  return [...new Set(modified)];
}

function isSkillModifiedByUser(
  skillDir: string,
  relSkillDir: string,
  marker: SkillManagedMarker | null,
): boolean {
  return findModifiedSkillFiles(skillDir, relSkillDir, marker).length > 0;
}

export function listBundledSkillFiles(sourceDir: string): string[] {
  if (!fs.existsSync(sourceDir)) return [];
  const files: string[] = [];
  const visit = (dir: string, relPrefix: string, depth: number): void => {
    if (depth > MAX_BUNDLED_SKILL_DEPTH) {
      throw new Error(
        `Bundled skill at '${sourceDir}' exceeds max directory depth (${MAX_BUNDLED_SKILL_DEPTH}).`,
      );
    }
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    entries.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
    for (const entry of entries) {
      if (entry.name.startsWith(".") || entry.isSymbolicLink()) continue;
      const fullPath = path.join(dir, entry.name);
      const stat = fs.lstatSync(fullPath);
      if (stat.isSymbolicLink()) continue;
      const relPosix = relPrefix ? `${relPrefix}/${entry.name}` : entry.name;
      if (stat.isDirectory()) {
        visit(fullPath, relPosix, depth + 1);
        continue;
      }
      if (!stat.isFile()) continue;
      if (!isSafeSkillRelPath(relPosix)) {
        throw new Error(`Unsafe bundled skill asset path '${relPosix}' in '${sourceDir}'.`);
      }
      if (files.length >= MAX_BUNDLED_SKILL_FILES) {
        throw new Error(
          `Bundled skill at '${sourceDir}' exceeds max file count (${MAX_BUNDLED_SKILL_FILES}).`,
        );
      }
      files.push(relPosix);
    }
  };
  visit(sourceDir, "", 0);
  return files.sort();
}

export function inspectCompanionHarness(
  projectDir: string,
  homeDir: string = process.env.HOME ?? process.env.USERPROFILE ?? os.homedir(),
): CompanionHarnessPlugin[] {
  const root = path.resolve(projectDir);
  const workspaceBases = new Set<string>([
    path.join(root, ".agents/skills"),
    path.join(root, ".cursor/skills"),
    path.join(root, ".claude/skills"),
  ]);
  const globalBases = new Set<string>();
  if (homeDir) {
    const resolvedHome = path.resolve(homeDir);
    globalBases.add(path.join(resolvedHome, ".agents/skills"));
    globalBases.add(path.join(resolvedHome, ".cursor/skills"));
    globalBases.add(path.join(resolvedHome, ".claude/skills"));
    globalBases.add(path.join(resolvedHome, ".claude/plugins"));
  }

  const found: CompanionHarnessPlugin[] = [];
  const checkIds = (ids: readonly string[], kind: "skill" | "tool"): void => {
    for (const id of ids) {
      const locations = new Set<string>();
      let sawWorkspace = false;
      let worstVerdict: "pass" | "warn" | "block" | undefined;
      const bumpVerdict = (verdict: "pass" | "warn" | "block"): void => {
        if (verdict === "block") worstVerdict = "block";
        else if (verdict === "warn" && worstVerdict !== "block") worstVerdict = "warn";
        else if (!worstVerdict) worstVerdict = verdict;
      };

      for (const base of workspaceBases) {
        const candidate = path.join(base, id);
        if (!fs.existsSync(candidate)) continue;
        try {
          if (fs.existsSync(root)) {
            assertPathSegmentsSafe(root, candidate, { refuseLeafSymlink: true });
          }
          locations.add(candidate);
          sawWorkspace = true;
          const report = auditSkillDirectory(candidate);
          bumpVerdict(report.verdict);
        } catch {
          // Skip escaping symlinks or unreadable entries safely.
        }
      }

      for (const base of globalBases) {
        const candidate = path.join(base, id);
        if (!fs.existsSync(candidate)) continue;
        locations.add(candidate);
      }

      if (locations.size > 0) {
        found.push({
          id,
          kind,
          locations: [...locations],
          scope: sawWorkspace ? "workspace" : "global-advisory",
          audited: worstVerdict !== undefined,
          ...(worstVerdict ? { auditVerdict: worstVerdict } : {}),
        });
      }
    }
  };
  checkIds(COMPANION_SKILL_IDS, "skill");
  checkIds(COMPANION_TOOL_IDS, "tool");
  return found;
}

function matchesSkillFilter(skill: ProgressiveSkillEntry, filter?: SkillListFilter): boolean {
  if (!filter) return true;
  if (filter.discipline !== undefined && skill.discipline !== filter.discipline) {
    return false;
  }
  if (filter.query !== undefined) {
    const needle = filter.query.trim().toLowerCase();
    if (needle.length > 0) {
      const haystacks = [
        skill.id,
        skill.name,
        skill.summary,
        ...skill.tags,
        ...(skill.docTypes ?? []),
      ];
      if (!haystacks.some((h) => h.toLowerCase().includes(needle))) {
        return false;
      }
    }
  }
  return true;
}

export function inspectInstalledSkills(
  projectDir: string,
  kitSkillsRoot: string = resolveKitSkillsRoot(),
  filter?: SkillListFilter,
): InstalledSkillStatus[] {
  const root = path.resolve(projectDir);
  return listProgressiveSkills()
    .filter((skill) => matchesSkillFilter(skill, filter))
    .map((skill) => {
      const relTarget = `.agents/skills/${skill.targetDirName}`;
      const targetDir = resolveStagingPath(root, relTarget);
      if (fs.existsSync(root)) {
        assertPathSegmentsSafe(root, targetDir, { refuseLeafSymlink: true });
      }
      const installed = fs.existsSync(path.join(targetDir, DEFAULT_SKILL_FILE));
      const marker = installed ? readManagedMarker(root, relTarget) : null;
      const modifiedByUser = installed
        ? isSkillModifiedByUser(targetDir, relTarget, marker)
        : false;
      const installedVersion = marker?.version ?? null;
      const bundledFiles = listBundledSkillFiles(
        resolveBundledProgressiveSkillDir(skill, kitSkillsRoot),
      );
      const missingBundledFile =
        installed && bundledFiles.some((file) => !fs.existsSync(path.join(targetDir, file)));
      const updateAvailable =
        installed && (installedVersion !== skill.version || missingBundledFile);
      const status: InstalledSkillStatus = {
        id: skill.id,
        name: skill.name,
        category: skill.category,
        bundledVersion: skill.version,
        installed,
        managedByZealakit: marker !== null,
        installedVersion,
        modifiedByUser,
        updateAvailable,
        targetDir: relTarget,
        summary: skill.summary,
        whenToUse: skill.whenToUse,
        source: skill.source ?? "lighthouse",
        installCommand: `zealakit skill add ${skill.id}`,
      };
      if (skill.discipline) status.discipline = skill.discipline;
      if (skill.docTypes) status.docTypes = [...skill.docTypes];
      if (filter?.includeTemplates === true && skill.templates) {
        status.templates = [...skill.templates];
      }
      return status;
    });
}

function writeSkillFromBundle(
  projectDir: string,
  skill: ProgressiveSkillEntry,
  kitSkillsRoot: string,
  options: { force: boolean; dryRun: boolean },
): { files: string[]; skippedFiles: string[]; alreadyInstalled: boolean } {
  const sourceDir = resolveBundledProgressiveSkillDir(skill, kitSkillsRoot);
  if (!fs.existsSync(sourceDir)) {
    throw new Error(`Bundled progressive skill '${skill.id}' was not found at '${sourceDir}'.`);
  }
  const bundledFiles = listBundledSkillFiles(sourceDir);
  const relSkillDir = `.agents/skills/${skill.targetDirName}`;
  const targetSkillDir = resolveStagingPath(projectDir, relSkillDir);
  if (fs.existsSync(projectDir)) {
    assertPathSegmentsSafe(projectDir, targetSkillDir, { refuseLeafSymlink: true });
  }
  const existingMarker = readManagedMarker(projectDir, relSkillDir);
  const alreadyInstalled = fs.existsSync(path.join(targetSkillDir, DEFAULT_SKILL_FILE));

  if (alreadyInstalled && !existingMarker && !options.force) {
    return {
      files: [],
      skippedFiles: bundledFiles.map((file) => `${relSkillDir}/${file}`),
      alreadyInstalled: true,
    };
  }

  const files: string[] = [];
  const skippedFiles: string[] = [];
  const hashes: Record<string, string> = {};

  for (const file of bundledFiles) {
    const sourceContent = fs.readFileSync(path.join(sourceDir, file), "utf-8");
    const relFile = `${relSkillDir}/${file}`;
    const targetFile = resolveStagingPath(targetSkillDir, file);
    if (fs.existsSync(targetSkillDir)) {
      assertPathSegmentsSafe(targetSkillDir, targetFile, { refuseLeafSymlink: true });
    }
    let targetStat: fs.Stats | undefined;
    try {
      targetStat = fs.lstatSync(targetFile);
    } catch {
      targetStat = undefined;
    }
    const exists = targetStat !== undefined;

    if (exists && !options.force) {
      if (targetStat?.isSymbolicLink() || !targetStat?.isFile() || targetStat.size > 1024 * 1024) {
        skippedFiles.push(relFile);
        continue;
      }
      const currentContent = fs.readFileSync(targetFile, "utf-8");
      const expectedHash = existingMarker?.fileHashes[file];
      const userEdited = !expectedHash || sha256(currentContent) !== expectedHash;
      if (userEdited) {
        skippedFiles.push(relFile);
        if (expectedHash) {
          hashes[file] = expectedHash;
        }
        continue;
      }
    }

    hashes[file] = sha256(sourceContent);
    files.push(relFile);
    if (!options.dryRun) {
      writeStagedFile(projectDir, relFile, sourceContent);
    }
  }

  const markerRel = `${relSkillDir}/${MARKER_FILE}`;
  const marker: SkillManagedMarker = {
    managedBy: "zealakit",
    id: skill.id,
    version: skill.version,
    source: skill.source ?? "lighthouse",
    fileHashes: hashes,
  };
  if (!options.dryRun && files.length > 0) {
    writeStagedFile(projectDir, markerRel, `${JSON.stringify(marker, null, 2)}\n`);
  }

  return { files, skippedFiles, alreadyInstalled };
}

function ensureCursorLinkIfAbsent(root: string): boolean {
  const cursorPath = path.join(root, ".cursor");
  try {
    const stat = fs.lstatSync(cursorPath);
    return stat.isSymbolicLink() && fs.readlinkSync(cursorPath) === ".agents";
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
      throw error;
    }
  }
  ensureCursorAgentsSymlink(root);
  try {
    return fs.lstatSync(cursorPath).isSymbolicLink();
  } catch {
    return false;
  }
}

export function addProgressiveSkill(
  projectDir: string,
  skillId: string,
  options: { force?: boolean; dryRun?: boolean; kitSkillsRoot?: string } = {},
): SkillAddResult {
  const skill = getProgressiveSkill(skillId);
  if (!skill) {
    const available = listProgressiveSkills()
      .map((item) => item.id)
      .join(", ");
    throw new Error(`Unknown progressive skill '${skillId}'. Available: ${available}`);
  }
  const root = path.resolve(projectDir);
  const force = options.force === true;
  const dryRun = options.dryRun === true;
  const kitSkillsRoot = options.kitSkillsRoot ?? resolveKitSkillsRoot();

  if (!dryRun) {
    fs.mkdirSync(root, { recursive: true });
    assertStagingRealPath(root, root);
  }

  const { files, skippedFiles, alreadyInstalled } = writeSkillFromBundle(
    root,
    skill,
    kitSkillsRoot,
    {
      force,
      dryRun,
    },
  );

  let cursorLinked = false;
  if (!dryRun) {
    cursorLinked = ensureCursorLinkIfAbsent(root);
  }

  return {
    ok: true,
    dryRun,
    id: skill.id,
    dir: root,
    skillDir: `.agents/skills/${skill.targetDirName}`,
    version: skill.version,
    files,
    skippedFiles,
    cursorLinked,
    alreadyInstalled,
  };
}

export function upgradeInstalledSkills(
  projectDir: string,
  options: {
    id?: string;
    policy?: UpgradePolicyMode;
    force?: boolean;
    dryRun?: boolean;
    kitSkillsRoot?: string;
  } = {},
): SkillUpgradeReport {
  const root = path.resolve(projectDir);
  const policy = options.policy ?? "notify";
  const force = options.force === true;
  const dryRun = options.dryRun === true;
  const kitSkillsRoot = options.kitSkillsRoot ?? resolveKitSkillsRoot();

  const targets = options.id
    ? (() => {
        const match = getProgressiveSkill(options.id);
        if (!match) {
          throw new Error(`Unknown progressive skill '${options.id}'.`);
        }
        return [match];
      })()
    : listProgressiveSkills();

  if (!dryRun) {
    fs.mkdirSync(root, { recursive: true });
    assertStagingRealPath(root, root);
  }

  const items: SkillUpgradeItem[] = [];
  for (const skill of targets) {
    const relSkillDir = `.agents/skills/${skill.targetDirName}`;
    const targetSkillDir = resolveStagingPath(root, relSkillDir);
    if (fs.existsSync(root)) {
      assertPathSegmentsSafe(root, targetSkillDir, { refuseLeafSymlink: true });
    }
    const installed = fs.existsSync(path.join(targetSkillDir, DEFAULT_SKILL_FILE));
    if (!installed) {
      items.push({
        id: skill.id,
        fromVersion: null,
        toVersion: skill.version,
        status: "not-installed",
        files: [],
        skippedFiles: [],
      });
      continue;
    }

    const marker = readManagedMarker(root, relSkillDir);
    const modifiedFiles = findModifiedSkillFiles(targetSkillDir, relSkillDir, marker);
    const fromVersion = marker?.version ?? null;
    if (!force && modifiedFiles.length > 0) {
      items.push({
        id: skill.id,
        fromVersion,
        toVersion: skill.version,
        status: "skipped-modified",
        files: [],
        skippedFiles: modifiedFiles,
      });
      continue;
    }

    const bundledFiles = listBundledSkillFiles(
      resolveBundledProgressiveSkillDir(skill, kitSkillsRoot),
    );
    const missingBundledFile = bundledFiles.some(
      (file) => !fs.existsSync(path.join(targetSkillDir, file)),
    );

    if (!force && fromVersion === skill.version && !missingBundledFile) {
      items.push({
        id: skill.id,
        fromVersion,
        toVersion: skill.version,
        status: "up-to-date",
        files: [],
        skippedFiles: [],
      });
      continue;
    }

    if (dryRun) {
      items.push({
        id: skill.id,
        fromVersion,
        toVersion: skill.version,
        status: "planned",
        files: bundledFiles.map((file) => `${relSkillDir}/${file}`),
        skippedFiles: [],
      });
      continue;
    }

    const written = writeSkillFromBundle(root, skill, kitSkillsRoot, { force, dryRun: false });
    items.push({
      id: skill.id,
      fromVersion,
      toVersion: skill.version,
      status: written.files.length > 0 ? "upgraded" : "skipped-modified",
      files: written.files,
      skippedFiles: written.skippedFiles,
    });
  }

  let cursorLinked = false;
  if (!dryRun && fs.existsSync(path.join(root, ".agents"))) {
    cursorLinked = ensureCursorLinkIfAbsent(root);
  }

  return {
    ok: true,
    dryRun,
    dir: root,
    policy,
    items,
    cursorLinked,
  };
}
