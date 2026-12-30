import type { DisciplineId } from "../constants/disciplines.js";

export const TOOL_CATEGORIES = [
  "code-review",
  "token-optimization",
  "bug-hunting",
  "ai-platform",
  "architecture",
  "diagnostics",
  "3d-modeling",
] as const;
export type ToolCategory = (typeof TOOL_CATEGORIES)[number];

export const LIGHTHOUSE_TTL_PRESETS = [3, 7, 30] as const;
export type LighthouseTtlPreset = (typeof LIGHTHOUSE_TTL_PRESETS)[number];

export const UPGRADE_POLICY_MODES = ["notify", "auto"] as const;
export type UpgradePolicyMode = (typeof UPGRADE_POLICY_MODES)[number];

export type ReleaseSource =
  | { kind: "github-release"; owner: string; repo: string }
  | { kind: "github-tag"; owner: string; repo: string }
  | { kind: "npm"; packageName: string; distTag?: string };

export type ToolSetupGuide = {
  prerequisites: readonly string[];
  steps: readonly string[];
  verifyCommand?: string;
  harnessNotes: string;
};

export type ExternalToolEntry = {
  id: string;
  name: string;
  category: ToolCategory;
  repoUrl: string;
  releaseSource: ReleaseSource;
  summary: string;
  whenToUse: readonly string[];
  setupGuide: ToolSetupGuide;
  agentWorkflowHint: string;
  upgradeHint: string;
};

export type ProgressiveSkillEntry = {
  id: string;
  name: string;
  category: "architecture" | "patterns" | "quality" | "workflow" | "product";
  version: string;
  /** Relative path under kit `skills/` directory, e.g. `progressive/design-patterns`. */
  sourceRelPath: string;
  /** Target folder name under `.agents/skills/<targetDirName>/`. */
  targetDirName: string;
  summary: string;
  whenToUse: readonly string[];
  agentWorkflowHint: string;
  tags: readonly string[];
  /** Optional owning discipline id, e.g. `"product"`. */
  discipline?: DisciplineId;
  /** Provenance identifier (e.g. `"lighthouse"` or an optional discipline id). */
  source?: string;
  /** Document types produced by this skill (e.g. `["ux-system", "ux-spec"]`). */
  docTypes?: readonly string[];
  /** Template files relative to the skill directory (e.g. `["templates/ux-spec.md"]`). */
  templates?: readonly string[];
};

export type SkillListFilter = {
  discipline?: DisciplineId;
  query?: string;
  includeTemplates?: boolean;
};

export type LighthousePolicy = {
  /** Cache freshness interval in days (presets: 3, 7, 30; default: 7). */
  ttlDays: number;
  /** `"notify"` reports updates only; `"auto"` refreshes clean Zealakit-managed artifacts. */
  mode: UpgradePolicyMode;
  /** Whether `zealakit doctor` surfaces cached/stale Lighthouse status (default: true, cache-only). */
  checkInDoctor: boolean;
};

export type ToolCacheEntry = {
  id: string;
  kind: "tool" | "skill" | "kit";
  checkedAt: string;
  latestVersion: string | null;
  releaseUrl: string | null;
  etag?: string;
  status: "ok" | "offline" | "error";
  error?: string;
};

export type ToolCacheFile = {
  schemaVersion: 1;
  entries: Record<string, ToolCacheEntry>;
};

export type ToolVersionCheckResult = {
  id: string;
  name: string;
  category: ToolCategory;
  repoUrl: string;
  latestVersion: string | null;
  releaseUrl: string | null;
  checkedAt: string | null;
  source: "cache" | "network" | "offline-fallback";
  stale: boolean;
  status: "ok" | "offline" | "error";
  upgradeHint: string;
  error?: string;
};

export type ToolUpgradeReport = {
  policy: LighthousePolicy;
  cachePath: string;
  offlineFallback: boolean;
  tools: ToolVersionCheckResult[];
};

export type SkillManagedMarker = {
  managedBy: "zealakit";
  id: string;
  version: string;
  source?: string;
  fileHashes: Record<string, string>;
};

export type InstalledSkillStatus = {
  id: string;
  name: string;
  category: ProgressiveSkillEntry["category"];
  bundledVersion: string;
  installed: boolean;
  managedByZealakit: boolean;
  installedVersion: string | null;
  modifiedByUser: boolean;
  updateAvailable: boolean;
  targetDir: string;
  summary: string;
  whenToUse: readonly string[];
  discipline?: DisciplineId;
  source: string;
  docTypes?: readonly string[];
  templates?: readonly string[];
  installCommand: string;
};

export type SkillAddResult = {
  ok: boolean;
  dryRun: boolean;
  id: string;
  dir: string;
  skillDir: string;
  version: string;
  files: string[];
  skippedFiles: string[];
  cursorLinked: boolean;
  alreadyInstalled: boolean;
};

export type SkillUpgradeItem = {
  id: string;
  fromVersion: string | null;
  toVersion: string;
  status: "upgraded" | "up-to-date" | "skipped-modified" | "not-installed" | "planned";
  files: string[];
  skippedFiles: string[];
};

export type SkillUpgradeReport = {
  ok: boolean;
  dryRun: boolean;
  dir: string;
  policy: UpgradePolicyMode;
  items: SkillUpgradeItem[];
  cursorLinked: boolean;
};

export type LighthouseRecommendationContext = {
  hasLargeRepo?: boolean;
  highTokenUsage?: boolean;
  preReview?: boolean;
  bugHunting?: boolean;
  growingArchitecture?: boolean;
  complexDomainPatterns?: boolean;
};

export type LighthouseRecommendation = {
  kind: "tool" | "skill";
  id: string;
  name: string;
  reason: string;
  command: string;
};

export type LighthouseDoctorSummary = {
  cachePath: string;
  policy: LighthousePolicy;
  cachedTools: number;
  staleTools: number;
  offlineEntries: number;
  tools: ToolVersionCheckResult[];
};
