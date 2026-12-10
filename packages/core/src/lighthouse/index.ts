export {
  DEFAULT_LIGHTHOUSE_POLICY,
  formatTtlPresets,
  isCacheEntryFresh,
  isUpgradePolicyMode,
  isValidTtlDays,
  readToolCache,
  resolveToolCachePath,
  resolveUserConfigDir,
  writeToolCache,
} from "./cache.js";
export {
  addProgressiveSkill,
  type CompanionHarnessPlugin,
  inspectCompanionHarness,
  inspectInstalledSkills,
  upgradeInstalledSkills,
} from "./skill-ops.js";
export {
  BUILTIN_PROGRESSIVE_SKILLS,
  getProgressiveSkill,
  listProgressiveSkills,
  resolveBundledProgressiveSkillDir,
  resolveKitSkillsRoot,
} from "./skills-catalog.js";
export {
  BUILTIN_EXTERNAL_TOOLS,
  createExternalToolCatalog,
  type ExternalToolCatalog,
  getExternalTool,
  listExternalTools,
  recommendLighthouse,
} from "./tools-catalog.js";
export {
  type ExternalToolEntry,
  type InstalledSkillStatus,
  LIGHTHOUSE_TTL_PRESETS,
  type LighthouseDoctorSummary,
  type LighthousePolicy,
  type LighthouseRecommendation,
  type LighthouseRecommendationContext,
  type LighthouseTtlPreset,
  type ProgressiveSkillEntry,
  type ReleaseSource,
  type SkillAddResult,
  type SkillManagedMarker,
  type SkillUpgradeItem,
  type SkillUpgradeReport,
  TOOL_CATEGORIES,
  type ToolCacheEntry,
  type ToolCacheFile,
  type ToolCategory,
  type ToolSetupGuide,
  type ToolUpgradeReport,
  type ToolVersionCheckResult,
  UPGRADE_POLICY_MODES,
  type UpgradePolicyMode,
} from "./types.js";
export {
  checkExternalTools,
  checkExternalToolVersion,
  readDoctorLighthouseSummary,
  type VersionCheckOptions,
} from "./version-check.js";
