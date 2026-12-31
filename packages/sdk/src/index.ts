export {
  type AppliedStructureFix,
  type CheckCategory,
  type CheckSummary,
  compareKitVersions,
  type DiagnosticSeverity,
  type StructureDiagnostic,
} from "./check-types.js";
export {
  circularDependencyDiagnostic,
  type Diagnostic,
  ExitCode,
  formatDiagnostic,
  incompatDiagnostic,
  missingDependencyDiagnostic,
  recipeConflictDiagnostic,
  ScaffoldValidationError,
  unknownRecipesDiagnostic,
  unknownTemplateDiagnostic,
} from "./diagnostics.js";
export * from "./artifacts/index.js";
export * from "./docs/index.js";
export * from "./fs/index.js";
export * from "./process/index.js";
export * from "./satellite.js";
export * from "./security/index.js";
export {
  countSloc,
  IGNORED_SOURCE_DIRS,
  readStrippedSourceFile,
  SOURCE_EXTENSIONS,
  type SourceFileEntry,
  stripCStyleComments,
  stripSfcStyleBlocks,
  stripSourceComments,
  walkProjectSourceFiles,
  walkProjectSourceFilesWithStats,
  type WalkSourceOptions,
  type WalkSourceStats,
} from "./source-utils.js";
