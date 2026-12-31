import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { assertPathSegmentsSafe, resolveUserToolsDir } from "./fs/paths.js";

/** Wire/manifest protocol version shared between `zealakit` core and `@zealakit/zlk-pack-*` satellites. */
export const SATELLITE_PROTOCOL_VERSION = 1 as const;

/** Frozen allowlist mapping pack/satellite IDs to their scoped npm package names. */
export const SATELLITE_ALLOWLIST = Object.freeze({
  coding: "@zealakit/zlk-pack-coding",
  uxui: "@zealakit/zlk-pack-uxui",
  multimedia: "@zealakit/zlk-pack-multimedia",
  "3d": "@zealakit/zlk-pack-3d",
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
  /** Running core CLI version used to enforce `manifest.minCoreVersion`. */
  coreVersion?: string;
};

function parseSemverTuple(raw: string): {
  core: [number, number, number];
  pre: string[];
} | null {
  const m = /^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?$/.exec(raw.trim());
  if (!m) return null;
  return {
    core: [Number(m[1]), Number(m[2]), Number(m[3])],
    pre: m[4] ? m[4].split(".") : [],
  };
}

function compareSemver(a: string, b: string): number | null {
  const pa = parseSemverTuple(a);
  const pb = parseSemverTuple(b);
  if (!pa || !pb) return null;
  for (let i = 0; i < 3; i += 1) {
    if (pa.core[i]! !== pb.core[i]!) return pa.core[i]! < pb.core[i]! ? -1 : 1;
  }
  if (pa.pre.length === 0 && pb.pre.length === 0) return 0;
  if (pa.pre.length === 0) return 1;
  if (pb.pre.length === 0) return -1;
  const len = Math.max(pa.pre.length, pb.pre.length);
  for (let i = 0; i < len; i += 1) {
    const ai = pa.pre[i];
    const bi = pb.pre[i];
    if (ai === undefined) return -1;
    if (bi === undefined) return 1;
    if (ai === bi) continue;
    const aNum = /^\d+$/.test(ai);
    const bNum = /^\d+$/.test(bi);
    if (aNum && bNum) return Number(ai) < Number(bi) ? -1 : 1;
    if (aNum !== bNum) return aNum ? -1 : 1;
    return ai < bi ? -1 : 1;
  }
  return 0;
}

function isWorldWritablePosix(dirPath: string): boolean {
  if (process.platform === "win32") return false;
  try {
    const real = fs.realpathSync(dirPath);
    const mode = fs.statSync(real).mode;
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
  coreVersion?: string,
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

  if (coreVersion) {
    const cmp = compareSemver(coreVersion, manifest.minCoreVersion);
    if (cmp !== null && cmp < 0) {
      return {
        ok: false,
        id,
        packageName: expectedPkgName,
        code: "protocol-mismatch",
        reason: `Satellite '${expectedPkgName}' requires core >= ${manifest.minCoreVersion}, but running core is ${coreVersion}.`,
        foundVersion: typeof pkg.data.version === "string" ? pkg.data.version : undefined,
        foundProtocolVersion: toolRec.protocolVersion,
        checkedRoots,
      };
    }
  }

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
    const startPath = fromUrlOrFile.startsWith("file:")
      ? fileURLToPath(fromUrlOrFile)
      : fromUrlOrFile;
    let dir = path.resolve(path.dirname(startPath));
    // Walk only ancestor node_modules so ambient NODE_PATH (e.g. tsx/.pnpm) cannot leak satellites.
    for (;;) {
      const pkgJsonPath = path.join(dir, "node_modules", packageName, "package.json");
      if (fs.existsSync(pkgJsonPath)) {
        return path.dirname(pkgJsonPath);
      }
      const parent = path.dirname(dir);
      if (parent === dir) break;
      dir = parent;
    }
    return undefined;
  } catch {
    return undefined;
  }
}

/**
 * Resolve an installed `@zealakit/zlk-pack-*` satellite without scanning `PATH` or
 * trusting CWD `./node_modules` by default.
 *
 * Resolution order:
 * 1. Co-installed package store adjacent to `fromMetaUrl` (running `zealakit`).
 * 2. Dedicated user-owned store (`$XDG_DATA_HOME/zealakit/tools/`, non-world-writable).
 * 3. CWD `node_modules/@zealakit/zlk-pack-*` ONLY when `allowLocalTools: true` is explicitly passed.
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
        undefined,
        options.coreVersion,
      );
    }
  }

  // 2. Dedicated user-owned satellite store.
  const userToolsDir = options.userToolsDir ?? resolveUserToolsDir(options.env ?? process.env);
  checkedRoots.push(userToolsDir);
  if (fs.existsSync(userToolsDir)) {
    let isLink = false;
    try {
      isLink = fs.lstatSync(userToolsDir).isSymbolicLink();
    } catch {
      isLink = false;
    }
    if (isLink || isWorldWritablePosix(userToolsDir)) {
      return {
        ok: false,
        id,
        packageName: expectedPkgName,
        code: "insecure-store",
        reason: isLink
          ? `Refusing to load satellites from symlinked store directory '${userToolsDir}'.`
          : `Refusing to load satellites from world-writable directory '${userToolsDir}'.`,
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
          options.coreVersion,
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
        options.coreVersion,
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
