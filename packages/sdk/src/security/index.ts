export { scanDependencyRedirection } from "./dep-redirect.js";
export {
  buildChildEnv,
  type BuildChildEnvOptions,
  type ProcessTrustTier,
} from "./env-isolation.js";
export { sanitizeDiffLine, sanitizeExcerpt } from "./excerpt.js";
export { lexMarkdown, type MarkdownSpan, type MarkdownSpanKind } from "./markdown-lexer.js";
export { type McpAuditOptions, scanMcpAndPluginManifest } from "./mcp-audit.js";
export {
  applySecurityWaivers,
  isExternalSourceAllowed,
  loadBaselineFile,
  summarizeFindings,
} from "./policy.js";
export {
  buildPreInstallReport,
  PREINSTALL_UNTRUSTED_NOTICE,
  type PreInstallCategory,
  type PreInstallFinding,
  type PreInstallGateReport,
  type PreInstallGateStatus,
  type PreInstallSeverity,
  type PreInstallToolRef,
  scanExternalToolPreInstall,
  scanPreInstallText,
} from "./preinstall-gate.js";
export {
  LIFECYCLE_FETCH_RE,
  type MarkdownScanOptions,
  normalizeForSecurityScan,
  PROSE_OVERRIDE_RE,
  scanMarkdownContent,
  scanPackageLifecycleScripts,
  scanScriptContent,
  scanTextPayload,
  scanUnicodeStealth,
} from "./rules.js";
export {
  formatSecurityReportSarif,
  type SarifLevel,
  type SarifLog,
  type SarifResult,
  type SarifRule,
} from "./sarif.js";
export {
  DEFAULT_SECURITY_BUDGET,
  scanDirectory,
  type ScanDirectoryOptions,
  scanExternalRecipeDirectory,
} from "./scanner.js";
export { computeCanonicalTreeHash, hashContentSha256, streamSha256File } from "./tree-hash.js";
export {
  type ScanCompletenessLedger,
  SECURITY_SEVERITIES,
  SECURITY_TARGET_KINDS,
  SECURITY_VERDICTS,
  type SecurityFinding,
  type SecurityPolicy,
  type SecurityScanBudget,
  type SecurityScanReport,
  type SecurityScanSummary,
  type SecuritySeverity,
  type SecurityTargetKind,
  type SecurityVerdict,
  type SecurityWaiver,
  type TreeHashResult,
} from "./types.js";
