import type { StructureDiagnostic } from "@zealakit/sdk";
export type UxSlopPriority = "P0" | "P1" | "P2" | "P3";
export type UxColorPair = {
    fg: string;
    bg: string;
    usage: "body" | "large" | "ui";
};
export type UxDesignTokens = {
    colors?: {
        tokens?: Record<string, string>;
        pairs?: UxColorPair[];
    };
    typography?: {
        display?: string;
        body?: string;
        mono?: string;
        scale?: Record<string, string>;
    };
    spacing?: Record<string, string>;
    radius?: Record<string, string>;
    motion?: {
        duration?: Record<string, string>;
        easing?: Record<string, string>;
        reducedMotion?: "required" | "optional";
    };
};
export type UxSlopFinding = StructureDiagnostic & {
    priority: UxSlopPriority;
};
/** WCAG 2.x relative luminance contrast ratio (1.0–21.0). */
export declare function computeContrastRatio(fgHex: string, bgHex: string): number | null;
/** Extract optional JSON `design-tokens` code fence from a Markdown document. */
export declare function extractDesignTokens(markdown: string): UxDesignTokens | null;
export type LintUxSlopOptions = {
    relativePath: string;
    content: string;
    docType?: "ux-system" | "ux-spec";
    status?: string;
    tokens?: UxDesignTokens | null;
};
/**
 * Deterministic, zero-LLM UX/UI anti-slop & accessibility linter ranked P0–P3.
 */
export declare function lintUxSlopRules(options: LintUxSlopOptions): UxSlopFinding[];
