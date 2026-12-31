/** Registration surface for non-code discipline packages (e.g. product). */
export type { DisciplineRegistration } from "./client.js";
export { DISCIPLINES, type DisciplineId } from "./constants/disciplines.js";
export type { ProgressiveSkillEntry } from "./lighthouse/types.js";
export type {
  CheckAnalyzer,
  CheckAnalyzerContext,
  CheckAnalyzerResult,
  DocAuditSummary,
  StructureDiagnostic,
} from "./project/check-types.js";
export {
  walkProjectSourceFiles,
  walkProjectSourceFilesWithStats,
  type WalkSourceStats,
} from "./project/source-utils.js";
export type { ProductDocCheckConfig } from "./project-manifest.js";
export {
  type DisciplineMetadataInput,
  getAllCatalogPackages,
  registerCheckAnalyzer,
  registerDiscipline,
  registerProgressiveSkill,
} from "./registry/catalog.js";
export {
  auditProductDocs,
  type AuditProductDocsOptions,
  type AuditProductDocsResult,
} from "@zealakit/zlk-sdk/docs";
export {
  assertPathSegmentsSafe,
  readTextInsideRoot,
  resolveStagingPath,
} from "./scaffold/paths.js";
export { sanitizeExcerpt } from "./security/excerpt.js";
