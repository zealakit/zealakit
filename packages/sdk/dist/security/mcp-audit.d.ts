import { type MarkdownScanOptions } from "./rules.js";
import type { SecurityFinding } from "./types.js";
export type McpAuditOptions = MarkdownScanOptions & {
    sourceCodeText?: string;
    strict?: boolean;
};
/**
 * Audit MCP/plugin JSON manifests and `SKILL.md` frontmatter for tool poisoning (TP1–TP4)
 * and least-privilege violations (LP1–LP4).
 */
export declare function scanMcpAndPluginManifest(text: string, relPath: string, contentHash: string, options?: McpAuditOptions): SecurityFinding[];
