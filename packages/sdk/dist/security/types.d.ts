export declare const SECURITY_SEVERITIES: readonly ["block", "warn", "info"];
export type SecuritySeverity = (typeof SECURITY_SEVERITIES)[number];
export declare const SECURITY_VERDICTS: readonly ["pass", "warn", "block"];
export type SecurityVerdict = (typeof SECURITY_VERDICTS)[number];
export declare const SECURITY_TARGET_KINDS: readonly ["external-recipe", "skill-dir", "workspace-skills", "global-skills", "agent-doc"];
export type SecurityTargetKind = (typeof SECURITY_TARGET_KINDS)[number];
export type SecurityFinding = {
    ruleId: string;
    severity: SecuritySeverity;
    /** Original severity before waiver downgrade (present only when waived). */
    waivedFrom?: SecuritySeverity;
    /** Relative POSIX path inside the scanned target (or virtual path like `recipe.json#transforms[0]`). */
    path: string;
    line?: number;
    column?: number;
    rationale: string;
    /** Inert, control/BiDi/ANSI-escaped excerpt capped at 120 chars. */
    excerpt: string;
    /** SHA-256 of the offending file/payload used to bind explicit waivers. */
    contentHash: string;
};
export type SecurityScanBudget = {
    /** Max bytes read per file (default: 1 MiB). */
    maxFileBytes: number;
    /** Max total files inspected per scan (default: 2000). */
    maxFiles: number;
    /** Max cumulative bytes read per scan (default: 16 MiB). */
    maxTotalBytes: number;
};
export type SecurityWaiver = {
    /** Full or >=12-hex-char prefix of `sha256:<hex>` matching either `treeHash` or finding `contentHash`. */
    hash: string;
    /** Optional rule scope; omit to waive all findings matching `hash`. */
    ruleId?: string;
    reason: string;
};
export type SecurityPolicy = {
    /** Optional allowlist of external sources, e.g. `github:org/*`, `github:org/repo`, or pinned 40-char SHA. */
    allowedSources?: readonly string[];
    /** Hash-bound waivers sourced ONLY from CLI flags or user/explicit config. */
    waivers?: readonly SecurityWaiver[];
};
export type TreeHashResult = {
    algorithm: "sha256";
    normalization: "utf8-lf-text-raw-binary";
    /** Formatted as `sha256:<64-hex>`. */
    treeHash: string;
    fileCount: number;
    /** True when the tree hash stopped early due to file/byte/depth budgets. */
    truncated?: boolean;
};
export type SecurityScanSummary = {
    blocked: number;
    warnings: number;
    info: number;
    waived: number;
    filesScanned: number;
    skippedOversized: number;
};
export type ScanCompletenessLedger = {
    maxDepth: number;
    maxScanMs: number;
    partialAnalysis: boolean;
    truncatedReasons: readonly string[];
    skippedBinaries: number;
    skippedSymlinks: number;
};
export type SecurityScanReport = {
    schemaVersion: 1;
    targetKind: SecurityTargetKind;
    targetPath: string;
    verdict: SecurityVerdict;
    treeHash?: TreeHashResult;
    completeness?: ScanCompletenessLedger;
    summary: SecurityScanSummary;
    findings: SecurityFinding[];
};
