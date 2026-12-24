/**
 * `zealakit/api` — the published programmatic API.
 *
 * No prompts, no `process.exit`, no terminal output: safe to use from servers,
 * scripts, editors and MCP servers.
 */
export {
  type AddPlan,
  type ApplyAddResult,
  type AppliedStructureFix,
  type CheckCategory,
  type CheckProjectOptions,
  type CheckSummary,
  createZealakit,
  type DiagnosticSeverity,
  type EcosystemId,
  type EcosystemMetadata,
  type EcosystemRegistration,
  ExitCode,
  type ExternalToolEntry,
  type FileChange,
  type InfoFilter,
  type InstalledSkillStatus,
  type LighthouseClient,
  type LighthouseDoctorSummary,
  type LighthousePolicy,
  type LighthouseRecommendation,
  type LighthouseRecommendationContext,
  type LighthouseTtlPreset,
  type MetadataQuery,
  type OutdatedEntry,
  type OutdatedReport,
  type PreInstallCategory,
  type PreInstallFinding,
  type PreInstallGateReport,
  type PreInstallGateStatus,
  type PreInstallSeverity,
  type ProgressiveSkillEntry,
  type ProjectCheckReport,
  type ContractStrategy,
  type ProjectClient,
  type ProjectTopology,
  type ProjectTopologySibling,
  type RecipeMetadata,
  type ReleaseSource,
  type RuntimeMode,
  type ScaffoldClient,
  ScaffoldCommitError,
  type ScaffoldConfig,
  type ScaffoldExecutionResult,
  type ScaffoldPlan,
  ScaffoldValidationError,
  type SecurityClient,
  type SecurityFinding,
  type SecurityPolicy,
  type SecurityScanBudget,
  type SecurityScanReport,
  type SecurityScanSummary,
  type SecuritySeverity,
  type SecurityTargetKind,
  type SecurityVerdict,
  type SecurityWaiver,
  type SkillAddResult,
  type SkillUpgradeItem,
  type SkillUpgradeReport,
  type StackCreateInput,
  type StackExecutionResult,
  type StackMemberPlan,
  type StackMemberSpec,
  type StackMode,
  type StackPlan,
  type StructureDiagnostic,
  type StructureRuleSet,
  type TemplateMetadata,
  type ToolCacheEntry,
  type ToolCacheFile,
  type ToolCategory,
  type ToolSetupGuide,
  type ToolUpgradeReport,
  type ToolVersionCheckResult,
  type TreeHashResult,
  type UpgradePolicyMode,
  type ValidationResult,
  type Zealakit,
  type ZealakitOptions,
} from "../../../internal/core/src/index.js";

import type { EcosystemRegistration } from "../../../internal/core/src/index.js";
import { goEcosystem as goRegistration } from "../../../packages/pack-coding/ecosystems/go/src/index.js";
import { godotEcosystem as godotRegistration } from "../../../packages/pack-coding/ecosystems/godot/src/index.js";
import { nodeEcosystem as nodeRegistration } from "../../../packages/pack-coding/ecosystems/node/src/index.js";
import { pythonEcosystem as pythonRegistration } from "../../../packages/pack-coding/ecosystems/python/src/index.js";
import { rustEcosystem as rustRegistration } from "../../../packages/pack-coding/ecosystems/rust/src/index.js";

// Typed through core so the emitted declarations do not depend on ecosystem internals.
export const nodeEcosystem: EcosystemRegistration = nodeRegistration;
export const goEcosystem: EcosystemRegistration = goRegistration;
export const godotEcosystem: EcosystemRegistration = godotRegistration;
export const pythonEcosystem: EcosystemRegistration = pythonRegistration;
export const rustEcosystem: EcosystemRegistration = rustRegistration;
