export type SafeGitWorktreeState = "clean" | "dirty" | "unsafe" | "none";
/**
 * Inspect git worktree cleanliness without executing untrusted `.git/config`
 * hooks, fsmonitor daemons, or clean/smudge filter drivers.
 */
export declare function inspectGitWorktreeSafe(dir: string): SafeGitWorktreeState;
