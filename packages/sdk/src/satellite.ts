import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

import { assertPathSegmentsSafe, resolveUserToolsDir } from "./fs/paths.js";

/** Wire/manifest protocol version shared between `zealakit` core and `@zealakit/pack-*` satellites. */
export const SATELLITE_PROTOCOL_VERSION = 1 as const;

/** Frozen allowlist mapping pack/satellite IDs to their scoped npm package names. */
export const SATELLITE_ALLOWLIST = Object.freeze({
  coding: "@zealakit/pack-coding",
  uxui: "@zealakit/pack-uxui",
  multimedia: "@zealakit/pack-multimedia",
  "3d": "@zealakit/pack-3d",
} as const);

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

export type SatelliteResolutionErrorCode =
  | "not-installed"
  | "spoofed-package"
  | "protocol-mismatch"
  | "invalid-manifest"
  | "unsafe-path"
  | "insecure-store";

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

function isWorldWritablePosix(dirPath: string): boolean {
  if (process.platform === "win32") return false;
  try {
    const mode = fs.lstatSync(dirPath).mode;
    return (mode & 0o002) !== 0;
  } catch {
    return false;
  }
}

function readPackageJson(
  pkgRoot: string,
): { ok: true; data: Record<string, unknown> } | { ok: false; reason: string } {
  const pkgPath = path.join(pkgRoot, "package.json");
  try {
    const stat = fs.lstatSync(pkgPath);
    if (stat.isSymbolicLink() || !stat.isFile() || stat.size > 256 * 1024) {
      return { ok: false, reason: `Unsafe package.json at '${pkgPath}'.` };
    }
    const parsed = JSON.parse(fs.readFileSync(pkgPath, "utf-8")) as unknown;
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      return { ok: false, reason: `Invalid JSON object in '${pkgPath}'.` };
    }
    return { ok: true, data: parsed as Record<string, unknown> };
  } catch (error) {
    return {
      ok: false,
      reason: `Cannot read '${pkgPath}': ${error instanceof Error ? error.message : String(error)}`,
    };
  }
}

function validateSatellitePackage(
  id: SatelliteId,
  expectedPkgName: SatellitePackageName,
  candidateRoot: string,
  source: ResolvedSatellite["source"],
  checkedRoots: string[],
  trustRootBoundary?: string,
): SatelliteResolution {
  let realRoot: string;
  try {
    realRoot = fs.realpathSync(candidateRoot);
    if (trustRootBoundary) {
      const realBoundary = fs.realpathSync(trustRootBoundary);
      assertPathSegmentsSafe(realBoundary, realRoot, { refuseLeafSymlink: false });
    }
  } catch (error) {
    return {
      ok: false,
      id,
      packageName: expectedPkgName,
      code: "unsafe-path",
      reason: error instanceof Error ? error.message : String(error),
      checkedRoots,
    };
  }

  const pkg = readPackageJson(realRoot);
  if (!pkg.ok) {
    return {
      ok: false,
      id,
      packageName: expectedPkgName,
      code: "invalid-manifest",
      reason: pkg.reason,
      checkedRoots,
    };
  }

  const actualName = pkg.data.name;
  if (actualName !== expectedPkgName) {
    return {
      ok: false,
      id,
      packageName: expectedPkgName,
      code: "spoofed-package",
      reason: `Expected package '${expectedPkgName}', found '${String(actualName)}' at '${realRoot}'.`,
      checkedRoots,
    };
  }

  const rawTool = pkg.data.zealakitPack;
  if (typeof rawTool !== "object" || rawTool === null || Array.isArray(rawTool)) {
    return {
      ok: false,
      id,
      packageName: expectedPkgName,
      code: "invalid-manifest",
      reason: `Package '${expectedPkgName}' is missing a valid 'zealakitPack' manifest object.`,
      foundVersion: typeof pkg.data.version === "string" ? pkg.data.version : undefined,
      checkedRoots,
    };
  }

  const toolRec = rawTool as Record<string, unknown>;
  if (toolRec.protocolVersion !== SATELLITE_PROTOCOL_VERSION) {
    return {
      ok: false,
      id,
      packageName: expectedPkgName,
      code: "protocol-mismatch",
      reason: `Satellite '${expectedPkgName}' declares protocolVersion '${String(toolRec.protocolVersion)}', expected ${SATELLITE_PROTOCOL_VERSION}.`,
      foundVersion: typeof pkg.data.version === "string" ? pkg.data.version : undefined,
      foundProtocolVersion: toolRec.protocolVersion,
      checkedRoots,
    };
  }

  if (toolRec.id !== id || typeof toolRec.entry !== "string" || toolRec.entry.length === 0) {
    return {
      ok: false,
      id,
      packageName: expectedPkgName,
      code: "invalid-manifest",
      reason: `Satellite '${expectedPkgName}' has invalid 'id' or 'entry' in zealakitPack manifest.`,
      foundVersion: typeof pkg.data.version === "string" ? pkg.data.version : undefined,
      checkedRoots,
    };
  }

  const entryPath = path.resolve(realRoot, toolRec.entry);
  try {
    assertPathSegmentsSafe(realRoot, entryPath, { refuseLeafSymlink: true, label: toolRec.entry });
    const entryStat = fs.lstatSync(entryPath);
    if (!entryStat.isFile()) {
      return {
        ok: false,
        id,
        packageName: expectedPkgName,
        code: "invalid-manifest",
        reason: `Satellite entry '${toolRec.entry}' is not a regular file.`,
        checkedRoots,
      };
    }
  } catch (error) {
    return {
      ok: false,
      id,
      packageName: expectedPkgName,
      code: "unsafe-path",
      reason: error instanceof Error ? error.message : String(error),
      checkedRoots,
    };
  }

  const manifest: SatelliteManifest = {
    protocolVersion: SATELLITE_PROTOCOL_VERSION,
    minCoreVersion: typeof toolRec.minCoreVersion === "string" ? toolRec.minCoreVersion : "1.0.0",
    id,
    entry: toolRec.entry,
  };

  return {
    ok: true,
    id,
    packageName: expectedPkgName,
    version: typeof pkg.data.version === "string" ? pkg.data.version : "0.0.0",
    packageRoot: realRoot,
    entryPath,
    manifest,
    source,
  };
}

function tryResolvePackageRoot(fromUrlOrFile: string, packageName: string): string | undefined {
  try {
    const req = createRequire(fromUrlOrFile);
    const pkgJsonPath = req.resolve(`${packageName}/package.json`);
    return path.dirname(pkgJsonPath);
  } catch {
    return undefined;
  }
}

/**
 * Resolve an installed `@zealakit/pack-*` satellite without scanning `PATH` or
 * trusting CWD `./node_modules` by default.
 *
 * Resolution order:
 * 1. Co-installed package store adjacent to `fromMetaUrl` (running `zealakit`).
 * 2. Dedicated user-owned store (`$XDG_DATA_HOME/zealakit/tools/`, non-world-writable).
 * 3. CWD `node_modules/@zealakit/pack-*` ONLY when `allowLocalTools: true` is explicitly passed.
 */
export function resolveInstalledSatellite(
  id: SatelliteId,
  options: ResolveSatelliteOptions = {},
): SatelliteResolution {
  const expectedPkgName = SATELLITE_ALLOWLIST[id];
  const checkedRoots: string[] = [];

  // 1. Co-installed adjacent to running core package.
  if (options.fromMetaUrl) {
    checkedRoots.push(`co-installed:${options.fromMetaUrl}`);
    const coInstalledRoot = tryResolvePackageRoot(options.fromMetaUrl, expectedPkgName);
    if (coInstalledRoot) {
      return validateSatellitePackage(
        id,
        expectedPkgName,
        coInstalledRoot,
        "co-installed",
        checkedRoots,
      );
    }
  }

  // 2. Dedicated user-owned satellite store.
  const userToolsDir = options.userToolsDir ?? resolveUserToolsDir(options.env ?? process.env);
  checkedRoots.push(userToolsDir);
  if (fs.existsSync(userToolsDir)) {
    if (isWorldWritablePosix(userToolsDir)) {
      return {
        ok: false,
        id,
        packageName: expectedPkgName,
        code: "insecure-store",
        reason: `Refusing to load satellites from world-writable directory '${userToolsDir}'.`,
        checkedRoots,
      };
    }
    const storeCandidates = [
      path.join(userToolsDir, "node_modules", expectedPkgName),
      path.join(userToolsDir, expectedPkgName),
    ];
    for (const candidate of storeCandidates) {
      if (fs.existsSync(candidate)) {
        return validateSatellitePackage(
          id,
          expectedPkgName,
          candidate,
          "user-store",
          checkedRoots,
          userToolsDir,
        );
      }
    }
  }

  // 3. Explicit CWD opt-in only.
  if (options.allowLocalTools) {
    const cwd = path.resolve(options.cwd ?? process.cwd());
    const localCandidate = path.join(cwd, "node_modules", expectedPkgName);
    checkedRoots.push(localCandidate);
    if (fs.existsSync(localCandidate)) {
      return validateSatellitePackage(
        id,
        expectedPkgName,
        localCandidate,
        "local-opt-in",
        checkedRoots,
        cwd,
      );
    }
  }

  return {
    ok: false,
    id,
    packageName: expectedPkgName,
    code: "not-installed",
    reason: `Satellite '${expectedPkgName}' is not installed.`,
    checkedRoots,
  };
}
