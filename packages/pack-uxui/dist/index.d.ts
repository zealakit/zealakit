export { analyzeUxDocument, type UxAnalyzeOptions, type UxAnalyzeResult } from "./analyzer.js";
export { computeContrastRatio, extractDesignTokens, type LintUxSlopOptions, lintUxSlopRules, type UxColorPair, type UxDesignTokens, type UxSlopFinding, type UxSlopPriority, } from "./slop-rules.js";
export declare const UXUI_PACK_META: {
    readonly id: "uxui";
    readonly packageName: "@zealakit/pack-uxui";
    readonly protocolVersion: 1;
    readonly textOnlyDefault: true;
};
export declare const UXUI_TOOL_META: {
    readonly id: "uxui";
    readonly packageName: "@zealakit/pack-uxui";
    readonly protocolVersion: 1;
    readonly textOnlyDefault: true;
};
export declare function getUxuiPackageRoot(): string;
