import type { SecurityFinding, SecurityPolicy, SecurityScanSummary, SecurityVerdict, SecurityWaiver } from "./types.js";
/** Apply hash-bound waivers (only downgrades to `info`, preserving `waivedFrom`). */
export declare function applySecurityWaivers(findings: readonly SecurityFinding[], treeHash: string | undefined, policy?: SecurityPolicy): SecurityFinding[];
export declare function loadBaselineFile(baselinePath: string): SecurityWaiver[];
export declare function summarizeFindings(findings: readonly SecurityFinding[], filesScanned: number, skippedOversized: number): {
    summary: SecurityScanSummary;
    verdict: SecurityVerdict;
};
/**
 * Check whether an external recipe source string matches an explicit `allowedSources`
 * allowlist (`github:owner/*`, `github:owner/repo`, or pinned 40-char SHA).
 */
export declare function isExternalSourceAllowed(spec: string, allowedSources: readonly string[] | undefined, cwd?: string): boolean;
