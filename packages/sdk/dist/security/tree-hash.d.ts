import type { TreeHashResult } from "./types.js";
export declare function hashContentSha256(content: Buffer | string): string;
export declare function streamSha256File(filePath: string): string;
export type TreeHashBudget = {
    maxFiles?: number;
    maxTotalBytes?: number;
    maxDepth?: number;
};
/**
 * Compute a deterministic cross-platform SHA-256 tree hash.
 * Text files are LF-normalized UTF-8; binary / >1 MiB files are hashed raw.
 * Never follows symlinks, excludes `.git` and `.zealakit-skill.json`, and
 * enforces file/byte/depth budgets with deterministic sentinel entries.
 */
export declare function computeCanonicalTreeHash(rootDir: string, budget?: TreeHashBudget): TreeHashResult;
