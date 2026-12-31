export type {
  CatalogEntityKind,
  CatalogRegistration,
  CatalogRuntimeTarget,
  CatalogSubpathExport,
  EcosystemPackageCatalog,
  EcosystemPackageEntry,
} from "./catalog/index.js";
/** Registration surface for ecosystem packages (Node, Go, …). */
export type { EcosystemRegistration } from "./client.js";
export {
  adaptRunCommand,
  installCommand,
  isPackageManager,
  type PackageManager,
} from "./package-manager.js";
export {
  resolveExecutable,
  runProcess,
  type RunProcessOptions,
  type RunProcessResult,
  type ToolchainDetector,
  type ToolchainIssue,
  type ToolchainReport,
  type ToolchainStatus,
} from "./process/run-process.js";
export {
  type PostFinalizeHook,
  registerPackageCatalog,
  registerPostFinalizeHook,
  registerRecipe,
  registerTemplate,
  registerToolchainDetector,
} from "./registry/catalog.js";
export {
  getNpmManifest,
  getRecipe,
  getTemplate,
  getTemplateDevCommand,
  getTemplateOverlayId,
  getToolchainDetector,
} from "./registry/index.js";
export { getRecipeAgentEntry } from "./scaffold/agent-docs.js";
export {
  buildDocsProfile,
  copyDocsChecker,
  DOCS_CHECK_SCRIPT,
  DOCS_PROFILE_FILE,
  DOCS_SKILL_DIR,
  type DocsLayout,
  type DocsLinkStyle,
  type DocsProfile,
  type DocsProfileOptions,
  type DocsSectionId,
  type DocsUnit,
  docsCheckCommand,
  docsLayoutForTemplate,
  docsSectionsForRecipes,
  writeDocsProfile,
} from "./scaffold/docs-profile.js";
export {
  type DependencyStatus,
  emptyPackagePlan,
  type ManifestAdapter,
  type ManifestDiagnostic,
  type ManifestFieldConflict,
  type NextSteps,
  type NextStepsOptions,
  type PackagePlan,
  type PostGenerateOptions,
  type PostGenerateResult,
  type ProjectDependency,
  type ProjectFileMerge,
  setManifestAdapter,
} from "./scaffold/manifest.js";
export { assertStagingRealPath, getRecipeDir, resolveStagingPath } from "./scaffold/paths.js";
export { appendEnvSection, writeStagedFile } from "./scaffold/staged-files.js";
export type {
  EcosystemId,
  FinalizeContext,
  GodotRecipeManifest,
  GoRecipeManifest,
  NpmRecipeManifest,
  PythonRecipeManifest,
  RecipeConfig,
  RecipeFileTransform,
  RecipeManifest,
  RuntimeMode,
  ScaffoldConfig,
  TemplateConfig,
  ValidationResult,
} from "./types.js";
