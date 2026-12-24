import type { MarkdownScanOptions } from "./rules.js";
import type { SecurityFinding } from "./types.js";
/**
 * SC10: Deterministic dependency source redirection scanner.
 * Scans dependency config files, executable scripts, and shell-language Markdown fences.
 * Ignores canonical public default registries, redacts embedded URL credentials, and
 * marks dynamic variable destinations as `unresolved` instead of ignoring them.
 */
export declare function scanDependencyRedirection(text: string, relPath: string, contentHash: string, options?: MarkdownScanOptions): SecurityFinding[];
