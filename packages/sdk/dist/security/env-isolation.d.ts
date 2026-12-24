export type ProcessTrustTier = "trusted" | "untrusted";
export type BuildChildEnvOptions = {
    /** Explicit variable names opted in by the user (CLI `--allow-env` or user config). */
    allowExtraEnv?: readonly string[];
    /** Explicit overrides injected after filtering (e.g., isolated HOME/TMPDIR). */
    overrides?: Readonly<Record<string, string>>;
    /** Override `process.platform` for deterministic unit tests. */
    platform?: NodeJS.Platform;
};
/**
 * Construct a fail-closed child-process environment using trust-tiered allowlists.
 * Case-insensitive on `win32` (preserving original key casing); exact on POSIX.
 */
export declare function buildChildEnv(tier: ProcessTrustTier, baseEnv?: NodeJS.ProcessEnv, options?: BuildChildEnvOptions): NodeJS.ProcessEnv;
