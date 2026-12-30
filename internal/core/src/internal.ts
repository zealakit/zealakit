export {
  checkRecipeCompatibility,
  getCompatibleRecipes,
  getRecipeIncompatibility,
  isRecipeCompatible,
  suggestAlternatives,
} from "./compat.js";
export { DISCIPLINES, ECOSYSTEMS, RECIPE_CATEGORIES, SCOPES, UI_FRAMEWORKS } from "./constants.js";
export { inspectGitWorktreeSafe, type SafeGitWorktreeState } from "./process/git-safe.js";
export {
  resolveExecutable,
  runProcess,
  runProcessSync,
  type ToolchainIssue,
  type ToolchainStatus,
} from "./process/run-process.js";
export {
  type Diagnostic,
  ExitCode,
  formatDiagnostic,
  recipeConflictDiagnostic,
  ScaffoldValidationError,
  unknownTemplateDiagnostic,
} from "./diagnostics.js";
export {
  type CliMetadata,
  getEcosystemMetadata,
  getInfo,
  getRecipeCategoryMetadata,
  getRecipeIds,
  getRecipeMetadata,
  getScopeMetadata,
  getTemplateIds,
  getTemplateMetadata,
  getUiFrameworkMetadata,
  INFO_COMMAND,
  INFO_SCHEMA_VERSION,
  type InfoFilterInput,
  type InfoResponse,
  type InfoSchemaVersion,
  type MetadataQueryResult,
  normalizeInfoFilter,
  queryMetadata,
} from "./info/index.js";
export {
  adaptRunCommand,
  detectPackageManager,
  isPackageManager,
  PACKAGE_MANAGERS,
  type PackageManager,
} from "./package-manager.js";
export { type AddPlan, applyAddPlan, planAddRecipes } from "./project/add.js";
export {
  type AppliedStructureFix,
  type CheckCategory,
  type CheckSummary,
  type DocAuditSummary,
  type ProjectCheckReport,
  runDisciplineCheckAnalyzers,
  type StructureDiagnostic,
} from "./project/check.js";
export {
  checkProject,
  checkProjectStructure,
  compareKitVersions,
  type ProjectReport,
  toLegacyProjectReport,
} from "./project/checks.js";
export { unifiedDiff } from "./project/diff.js";
export { analyzeModularity } from "./project/modularity.js";
export { countSloc } from "./project/source-utils.js";
export {
  buildStackPlan,
  DEFAULT_STACK_MODE,
  executeStackPlan,
  isStackMode,
  parseStackSpec,
  readStackManifest,
  STACK_MODES,
  type StackMode,
  type StackPlan,
  stackMemberDir,
} from "./project/stack.js";
export {
  buildProjectManifest,
  parseProjectManifest,
  readProjectManifest,
  resolveLocalSchemaPath,
} from "./project-manifest.js";
export {
  getStepInitialValue,
  getStepOptions,
  type PromptStep,
  shouldRunStep,
  STEPS_BY_SCOPE,
} from "./prompts/steps.js";
export {
  loadRecipeDirectory,
  parseRecipeData,
  RECIPE_DATA_SCHEMA_VERSION,
} from "./recipes/data.js";
export {
  checkArchiveBudget,
  type FetchLike,
  type InspectedExternalSpec,
  inspectExternalSpec,
  isExternalRecipeSpec,
  parseExternalSpec,
  resolveExternalRecipe,
  unsafeArchiveEntries,
} from "./recipes/external.js";
export {
  clearRegistry,
  DEFAULT_TEMPLATE_ID,
  getAllCatalogPackages,
  getAllRecipeIds,
  getAllRecipes,
  getAllTemplateIds,
  getAllTemplates,
  getNpmManifest,
  getPackageCatalog,
  getRecipe,
  getRecipeCategories,
  getTemplate,
  getTemplateOverlayId,
  getToolchainDetector,
  recipeSupportsScope,
  registerRecipe,
  withDefaultRecipes,
} from "./registry/index.js";
export {
  formatRecipeResolveError,
  normalizeEcosystemRecipeAliases,
  resolveEcosystemRecipeAlias,
  resolveRecipeDependencies,
  resolveRecipeCapability,
} from "./resolve-recipes.js";
export {
  applyAgentEntry,
  ensureCursorAgentsSymlink,
  getRecipeAgentEntry,
  insertAgentEntry,
} from "./scaffold/agent-docs.js";
export { PACKED_DOTFILES } from "./scaffold/copy.js";
export {
  buildScaffoldPlan,
  executeScaffoldPlan,
  getManifestAdapter,
  getManifestAdapterForConfig,
  type ManifestAdapter,
  planIsReady,
  type ScaffoldPlan,
  scaffoldProject,
  setManifestAdapter,
  stagePlan,
  validateGeneratedOutput,
} from "./scaffold/index.js";
export type { PostGenerateResult } from "./scaffold/manifest.js";
export { resolveWindowsLaunchSpec } from "./process/run-process.js";
export {
  assertPathSegmentsSafe,
  assertStagingRealPath,
  assertStagingSymlinksSafe,
  getPackageRoot,
  getRecipeDir,
  getTemplateDir,
  isPathInsideRoot,
  PACKAGE_ROOT,
  resolveStagingPath,
} from "./scaffold/paths.js";
export { writeStagedFile } from "./scaffold/staged-files.js";
export {
  applyFileTransforms,
  getRecipeTransforms,
  transformSource,
} from "./scaffold/transforms.js";
export type {
  EcosystemId,
  RecipeConfig,
  ScaffoldConfig,
  Scope,
  TemplateConfig,
  UiFramework,
  ValidationResult,
} from "./types.js";
export {
  checkTargetDirectory,
  nonEmptyTargetMessage,
  type OverwritePolicy,
  resolveScaffoldTargetDir,
  validateRecipeConflicts,
  validateRecipeIds,
  validateScaffoldConfig,
  validateTemplate,
} from "./validation/index.js";
export { computeOutdated, type OutdatedReport } from "./versions/outdated.js";
export {
  checkProjectDeps,
  checkReactNativeDirectory,
  classifyUpdate,
  DEFAULT_DEPS_TTL_MS,
  DEPS_ECOSYSTEMS,
  type DepsCheckReport,
  type DepsEcosystem,
  type DepsPlanReport,
  parseTtlDuration,
  planProjectDepsUpgrade,
  resolveRnDirectoryCachePath,
  type RnDirectoryCheckReport,
} from "./deps/index.js";
export {
  addProgressiveSkill,
  type AnalyticDomain,
  type AnalyticStageId,
  type AnalyzeFocus,
  buildStagePacket,
  checkExternalTools,
  collectWorkspaceMicroFacts,
  DEFAULT_LIGHTHOUSE_POLICY,
  detectFailureLoopHint,
  dispatchSatelliteCli,
  formatMissingSatelliteGrill,
  getExternalTool,
  inspect3dModelingSupport,
  inspectCompanionHarness,
  inspectInstalledSkills,
  isUpgradePolicyMode,
  isValidTtlDays,
  isYieldMode,
  type LighthouseDoctorSummary,
  type LighthousePolicy,
  listExternalTools,
  listLoadedSatellites,
  type LoadedSatelliteSummary,
  missingSatelliteJson,
  NON_YIELDABLE_STAGES,
  PREINSTALL_UNTRUSTED_NOTICE,
  readDoctorLighthouseSummary,
  renderPromptPacket,
  resolveYieldDecision,
  type ReviewDispatchSummary,
  type ReviewIsolationMode,
  type ReviewMode,
  runDeterministicReview,
  scanExternalToolPreInstall,
  scanPreInstallText,
  type StagePacket,
  TOOL_CATEGORIES,
  type ToolCategory,
  upgradeInstalledSkills,
  type UpgradePolicyMode,
  buildWorkflowPacket,
  computeResourceBudget,
  DEFAULT_MODEL_LABEL,
  detectPerStepGateIntent,
  parseWorkflowInlineSpec,
  parseWorkflowSteps,
  partitionSubagentQueue,
  renderWorkflowPrompt,
  resolveWorkflowConfig,
  type ResourceBudget,
  TASK_WEIGHTS,
  type TaskWeight,
  WORKFLOW_BRANCHES,
  type WorkflowBranch,
  WORKFLOW_GATE_MODES,
  type WorkflowGateMode,
  type WorkflowPacket,
  WORKFLOW_STEPS,
  UsageValidationError,
  type YieldMode,
} from "./lighthouse/index.js";
export { sanitizeExcerpt } from "./security/excerpt.js";
export {
  auditGlobalSkills,
  auditSkillDirectory,
  auditWorkspaceSkills,
  buildChildEnv,
  computeCanonicalTreeHash,
  type SecurityPolicy,
  type SecurityScanReport,
  type SecurityWaiver,
} from "./security/index.js";
export { verifyExternalRecipeInTempWorkspace } from "./security/sandbox-verify.js";

export {
  checkProductArtifacts,
  initProductArtifacts,
  inspectProductArtifacts,
  ProductArtifactError,
  recordProductArtifact,
} from "./lighthouse/review-dispatch.js";

export { buildWorkflowSummary } from "./lighthouse/workflow-summary.js";
