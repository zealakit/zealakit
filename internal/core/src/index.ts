/**
 * Public API of `@zealakit/core`.
 *
 * - `@zealakit/core`            this file: the programmatic client, errors, metadata/scaffold/project APIs
 * - `@zealakit/core/ecosystem`  what ecosystem packages (Node, Go, Python…) register against
 * - `@zealakit/core/internal`   everything the CLI and tests reach into; no stability promise
 */
export {
  createZealakit,
  type DisciplineRegistration,
  type EcosystemRegistration,
  type LighthouseClient,
  type MetadataQuery,
  type ProjectClient,
  type ScaffoldClient,
  type ScaffoldExecutionResult,
  type SecurityClient,
  type StackCreateInput,
  type StackExecutionResult,
  type Zealakit,
  type ZealakitOptions,
} from "./client.js";
export type {
  ExternalToolEntry,
  InstalledSkillStatus,
  LighthouseDoctorSummary,
  LighthousePolicy,
  LighthouseRecommendation,
  LighthouseRecommendationContext,
  LighthouseTtlPreset,
  PreInstallCategory,
  PreInstallFinding,
  PreInstallGateReport,
  PreInstallGateStatus,
  PreInstallSeverity,
  ProgressiveSkillEntry,
  ReleaseSource,
  SkillAddResult,
  SkillListFilter,
  SkillUpgradeItem,
  SkillUpgradeReport,
  ToolCacheEntry,
  ToolCacheFile,
  ToolCategory,
  ToolSetupGuide,
  ToolUpgradeReport,
  ToolVersionCheckResult,
  UpgradePolicyMode,
} from "./lighthouse/index.js";
export {
  type Diagnostic,
  ExitCode,
  formatDiagnostic,
  ScaffoldValidationError,
} from "./diagnostics.js";
export type {
  DisciplineMetadata,
  EcosystemMetadata,
  InfoFilter,
  RecipeMetadata,
  TemplateMetadata,
} from "./info/index.js";
export type { AddPlan, ApplyAddResult, FileChange } from "./project/add.js";
export type {
  ContractStrategy,
  ProjectTopology,
  ProjectTopologySibling,
} from "./project-manifest.js";
export type { StackMemberPlan, StackMemberSpec, StackMode, StackPlan } from "./project/stack.js";
export {
  type AppliedStructureFix,
  type CheckCategory,
  type CheckProjectOptions,
  checkProjectStructure,
  type CheckSummary,
  type DiagnosticSeverity,
  type ProjectCheckReport,
  type StructureDiagnostic,
} from "./project/check.js";
export type { ProjectCheck, ProjectReport } from "./project/checks.js";
export { ScaffoldCommitError, type ScaffoldCommitErrorDetails } from "./scaffold/commit.js";
export type {
  ManifestFieldConflict,
  NextSteps,
  PackagePlan,
  ScaffoldPlan,
} from "./scaffold/index.js";
export type { PlanCheck, PlannedFile } from "./scaffold/plan.js";
export type {
  SecurityFinding,
  SecurityPolicy,
  SecurityScanBudget,
  SecurityScanReport,
  SecurityScanSummary,
  SecuritySeverity,
  SecurityTargetKind,
  SecurityVerdict,
  SecurityWaiver,
  TreeHashResult,
} from "./security/index.js";
export type { DisciplineId } from "./constants/disciplines.js";
export type {
  EcosystemId,
  RecipeCategory,
  RuntimeMode,
  ScaffoldConfig,
  Scope,
  StructureRuleSet,
  UiFramework,
  ValidationResult,
} from "./types.js";
export type { OutdatedEntry, OutdatedReport } from "./versions/outdated.js";
