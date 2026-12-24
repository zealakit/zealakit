import type { StructureDiagnostic } from "@zealakit/sdk";
import { type UxDesignTokens, type UxSlopFinding } from "./slop-rules.js";
export type UxAnalyzeOptions = {
    relativePath: string;
    content: string;
    /** Optional static JSON snapshot of known `@zealakit/*` primitives (no coding-pkg import). */
    knownPrimitives?: ReadonlySet<string>;
    /** Optional structured design tokens (overrides embedded `design-tokens` fence). */
    tokens?: UxDesignTokens | null;
};
export type UxAnalyzeResult = {
    diagnostics: StructureDiagnostic[];
    slopFindings: UxSlopFinding[];
    docType?: "ux-system" | "ux-spec";
};
/**
 * Pure text-only UX/UI document analyzer decoupled from `@zealakit/pack-coding`.
 * When `primitives` contains `@zealakit/*` entries but no catalog snapshot is supplied,
 * emits an explicit `info` diagnostic (`DOC_UX_CATALOG_UNAVAILABLE`) instead of importing coding packages.
 */
export declare function analyzeUxDocument(options: UxAnalyzeOptions): UxAnalyzeResult;
