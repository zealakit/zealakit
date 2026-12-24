import type { SecurityPolicy, SecurityScanBudget, SecurityScanReport, SecurityTargetKind } from "./types.js";
export declare const DEFAULT_SECURITY_BUDGET: SecurityScanBudget;
export type ScanDirectoryOptions = {
    targetKind?: SecurityTargetKind;
    trustTier?: "first-party" | "external";
    policy?: SecurityPolicy;
    budget?: Partial<SecurityScanBudget>;
    computeTreeHash?: boolean;
    /** Optional suffix -> sha256:<hex> map injected by host/core so SDK never reads `RECIPES_DIR`. */
    verifiedScriptHashes?: ReadonlyMap<string, string>;
};
export declare function scanDirectory(rootDir: string, options?: ScanDirectoryOptions): SecurityScanReport;
/**
 * Scan an external recipe directory (files + inline `recipe.json` transforms & scripts).
 */
export declare function scanExternalRecipeDirectory(recipeDir: string, recipeJson: Record<string, unknown>, policy?: SecurityPolicy, verifiedScriptHashes?: ReadonlyMap<string, string>): SecurityScanReport;
