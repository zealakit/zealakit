import type { SecurityFinding } from "./types.js";
export declare const PROSE_OVERRIDE_RE: RegExp;
export declare function normalizeForSecurityScan(text: string): string;
export declare function scanUnicodeStealth(text: string, relPath: string, contentHash: string): SecurityFinding[];
export declare function scanScriptContent(text: string, relPath: string, contentHash: string): SecurityFinding[];
/** Detect dangerous remote fetches or dynamic execution in `package.json` lifecycle scripts. */
export declare function scanPackageLifecycleScripts(text: string, relPath: string, contentHash: string): SecurityFinding[];
export type MarkdownScanOptions = {
    trustTier?: "first-party" | "external";
};
export declare function scanMarkdownContent(text: string, relPath: string, contentHash: string, options?: MarkdownScanOptions): SecurityFinding[];
export declare function scanTextPayload(text: string, relPath: string, contentHash: string, mode: "markdown" | "script" | "generic", options?: MarkdownScanOptions): SecurityFinding[];
