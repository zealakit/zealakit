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
  type FileChange,
  type InfoFilter,
  type MetadataQuery,
  type OutdatedEntry,
  type OutdatedReport,
  type ProjectCheckReport,
  type ProjectClient,
  type ProjectTopology,
  type ProjectTopologySibling,
  type RecipeMetadata,
  type ScaffoldClient,
  ScaffoldCommitError,
  type ScaffoldConfig,
  type ScaffoldExecutionResult,
  type ScaffoldPlan,
  ScaffoldValidationError,
  type StackCreateInput,
  type StackExecutionResult,
  type StackMemberPlan,
  type StackMemberSpec,
  type StackMode,
  type StackPlan,
  type StructureDiagnostic,
  type StructureRuleSet,
  type TemplateMetadata,
  type ValidationResult,
  type Zealakit,
  type ZealakitOptions,
} from "../../../packages/core/src/index.js";

import type { EcosystemRegistration } from "../../../packages/core/src/index.js";
import { goEcosystem as goRegistration } from "../../../packages/ecosystem-go/src/index.js";
import { nodeEcosystem as nodeRegistration } from "../../../packages/ecosystem-node/src/index.js";
import { pythonEcosystem as pythonRegistration } from "../../../packages/ecosystem-python/src/index.js";

// Typed through core so the emitted declarations do not depend on ecosystem internals.
export const nodeEcosystem: EcosystemRegistration = nodeRegistration;
export const goEcosystem: EcosystemRegistration = goRegistration;
export const pythonEcosystem: EcosystemRegistration = pythonRegistration;
