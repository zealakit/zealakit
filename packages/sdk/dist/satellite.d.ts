/** Wire/manifest protocol version shared between `zealakit` core and `@zealakit/pack-*` satellites. */
export declare const SATELLITE_PROTOCOL_VERSION: 1;
/** Frozen allowlist mapping pack/satellite IDs to their scoped npm package names. */
export declare const SATELLITE_ALLOWLIST: Readonly<{
    readonly coding: "@zealakit/pack-coding";
    readonly uxui: "@zealakit/pack-uxui";
    readonly multimedia: "@zealakit/pack-multimedia";
    readonly "3d": "@zealakit/pack-3d";
}>;
export type SatelliteId = keyof typeof SATELLITE_ALLOWLIST;
export type SatellitePackageName = (typeof SATELLITE_ALLOWLIST)[SatelliteId];
export type SatelliteManifest = {
    protocolVersion: typeof SATELLITE_PROTOCOL_VERSION;
    minCoreVersion: string;
    id: SatelliteId;
    entry: string;
};
export type ResolvedSatellite = {
    ok: true;
    id: SatelliteId;
    packageName: SatellitePackageName;
    version: string;
    packageRoot: string;
    entryPath: string;
    manifest: SatelliteManifest;
    source: "co-installed" | "user-store" | "local-opt-in";
};
export type SatelliteResolutionErrorCode = "not-installed" | "spoofed-package" | "protocol-mismatch" | "invalid-manifest" | "unsafe-path" | "insecure-store";
export type SatelliteResolutionFailure = {
    ok: false;
    id: SatelliteId;
    packageName: SatellitePackageName;
    code: SatelliteResolutionErrorCode;
    reason: string;
    foundVersion?: string;
    foundProtocolVersion?: unknown;
    checkedRoots: string[];
};
export type SatelliteResolution = ResolvedSatellite | SatelliteResolutionFailure;
export type ResolveSatelliteOptions = {
    /** `import.meta.url` of the running `zealakit` core entrypoint for co-installed store lookup. */
    fromMetaUrl?: string;
    /** Override user-owned satellite store (defaults to `$XDG_DATA_HOME/zealakit/tools`). */
    userToolsDir?: string;
    /** Environment variables used to compute default user store directory. */
    env?: NodeJS.ProcessEnv;
    /** Opt-in flag to allow resolving from CWD `node_modules` (disabled by default for security). */
    allowLocalTools?: boolean;
    /** Explicit CWD used only when `allowLocalTools` is `true`. */
    cwd?: string;
};
/**
 * Resolve an installed `@zealakit/pack-*` satellite without scanning `PATH` or
 * trusting CWD `./node_modules` by default.
 *
 * Resolution order:
 * 1. Co-installed package store adjacent to `fromMetaUrl` (running `zealakit`).
 * 2. Dedicated user-owned store (`$XDG_DATA_HOME/zealakit/tools/`, non-world-writable).
 * 3. CWD `node_modules/@zealakit/pack-*` ONLY when `allowLocalTools: true` is explicitly passed.
 */
export declare function resolveInstalledSatellite(id: SatelliteId, options?: ResolveSatelliteOptions): SatelliteResolution;
