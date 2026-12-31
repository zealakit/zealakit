export {
  DEPS_ADAPTERS,
  getDepsAdapter,
  goDepsAdapter,
  nodeDepsAdapter,
  pythonDepsAdapter,
  rustDepsAdapter,
} from "./adapters.js";
export {
  depsCacheKey,
  isDepsCacheEntryFresh,
  readDepsCache,
  resolveDepsCachePath,
  writeDepsCache,
} from "./cache.js";
export { checkProjectDeps, planProjectDepsUpgrade } from "./engine.js";
export {
  checkReactNativeDirectory,
  resolveRnDirectoryCachePath,
  type RnDirectoryCacheEntry,
  type RnDirectoryCheckOptions,
  type RnDirectoryCheckReport,
  type RnDirectoryPackageResult,
  type RnDirectorySource,
  type RnNewArchStatus,
  type RnOutOfTreePlatform,
} from "./rn-directory.js";
export {
  classifyUpdate,
  compareSemver,
  DEFAULT_DEPS_TTL_MS,
  parseSemver,
  parseTtlDuration,
  stripRangePrefix,
} from "./semver.js";
export {
  DEPS_ECOSYSTEMS,
  type DependencyRecord,
  type DependencySection,
  type DepsAdapter,
  type DepsCacheEntry,
  type DepsCacheFile,
  type DepsCheckOptions,
  type DepsCheckReport,
  type DepsCheckSummary,
  type DepsEcosystem,
  type DepsPlanReport,
  type DepUpdateItem,
  type LockstepGroup,
  type RegistryPackageInfo,
  type UpdateKind,
  type UpgradeStage,
  type UpgradeStageRisk,
} from "./types.js";
