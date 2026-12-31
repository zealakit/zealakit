import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import type {
  CatalogSubpathExport,
  EcosystemPackageCatalog,
  EcosystemPackageEntry,
} from "@zealakit/core/ecosystem";

import {
  ECOSYSTEM_FAMILIES,
  type EcosystemFamily,
  resolveCuratedMeta,
} from "../packages/pack-coding/ecosystems/node/src/catalog/curated-meta.js";

/**
 * Generates or verifies `packages/pack-coding/ecosystems/node/src/catalog/zealakit-packages.json`
 * from sibling `@zealakit/*` repositories inside the local workspace.
 *
 *   pnpm catalog:sync                  write updated catalog snapshot
 *   pnpm catalog:check                 exit non-zero if committed catalog drifted
 *
 * Remote GitHub Actions CI does NOT have sibling repos on disk; run offline
 * internal consistency checks via `tests/unit/ecosystem-catalog.test.ts` there.
 */

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CATALOG_PATH = path.join(
  ROOT,
  "packages/pack-coding/ecosystems/node/src/catalog/zealakit-packages.json",
);

type RawPkgJson = {
  name?: string;
  version?: string;
  description?: string;
  private?: boolean;
  sideEffects?: boolean | string[];
  exports?: Record<string, unknown>;
  dependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
  peerDependenciesMeta?: Record<string, { optional?: boolean }>;
};

function parseArgs(argv: readonly string[]): {
  mode: "write" | "check";
  workspaceRoot: string;
  families: EcosystemFamily[];
} {
  let mode: "write" | "check" = "write";
  let workspaceRoot = path.resolve(ROOT, "..");
  let families: EcosystemFamily[] = [...ECOSYSTEM_FAMILIES];

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--check") mode = "check";
    else if (arg === "--write") mode = "write";
    else if (arg === "--workspace-root" && argv[i + 1]) {
      workspaceRoot = path.resolve(argv[i + 1]!);
      i += 1;
    } else if (arg === "--families" && argv[i + 1]) {
      const requested = argv[i + 1]!.split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const invalid = requested.filter(
        (name) => !(ECOSYSTEM_FAMILIES as readonly string[]).includes(name),
      );
      if (invalid.length > 0) {
        throw new Error(`Unknown family name(s): ${invalid.join(", ")}`);
      }
      families = requested as EcosystemFamily[];
      i += 1;
    }
  }
  return { mode, workspaceRoot, families };
}

function sortRecord(input: Record<string, string> | undefined): Record<string, string> {
  if (!input) return {};
  return Object.fromEntries(
    Object.keys(input)
      .sort()
      .map((key) => [key, input[key]!]),
  );
}

function extractExports(
  pkg: RawPkgJson,
  subpathDescriptions?: Record<string, string>,
): CatalogSubpathExport[] {
  const rawExports = pkg.exports;
  const sideEffectList = Array.isArray(pkg.sideEffects)
    ? new Set(pkg.sideEffects.map((s) => s.replace(/^\.\/dist\//, "./")))
    : undefined;

  if (!rawExports || typeof rawExports !== "object") {
    return [
      {
        subpath: ".",
        description: subpathDescriptions?.["."] ?? "Default package entrypoint.",
      },
    ];
  }

  const keys = Object.keys(rawExports)
    .filter((k) => k !== "./package.json")
    .sort((a, b) => (a === "." ? -1 : b === "." ? 1 : a.localeCompare(b)));

  return keys.map((subpath) => {
    const desc =
      subpathDescriptions?.[subpath] ??
      (subpath === "."
        ? "Default package entrypoint."
        : subpath.endsWith(".css")
          ? `Stylesheet export (${subpath}).`
          : `Subpath export (${subpath}).`);
    const entry: CatalogSubpathExport = { subpath, description: desc };
    if (sideEffectList?.has(subpath) || (subpath.endsWith(".css") && pkg.sideEffects !== false)) {
      entry.sideEffects = true;
    }
    return entry;
  });
}

function collectPackageManifests(repoDir: string): string[] {
  const manifests: string[] = [];
  const rootManifest = path.join(repoDir, "package.json");
  if (fs.existsSync(rootManifest)) {
    manifests.push(rootManifest);
  }
  const packagesDir = path.join(repoDir, "packages");
  if (fs.existsSync(packagesDir) && fs.statSync(packagesDir).isDirectory()) {
    for (const entry of fs.readdirSync(packagesDir).sort()) {
      const candidate = path.join(packagesDir, entry, "package.json");
      if (fs.existsSync(candidate)) {
        manifests.push(candidate);
      }
    }
  }
  return manifests;
}

function readKitVersion(): string {
  const raw = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf-8")) as RawPkgJson;
  return raw.version ?? "0.0.0";
}

function buildCatalog(
  workspaceRoot: string,
  families: readonly EcosystemFamily[],
): EcosystemPackageCatalog {
  const missing: string[] = [];
  const packages: EcosystemPackageEntry[] = [];

  for (const family of families) {
    const repoDir = path.join(workspaceRoot, family);
    if (!fs.existsSync(repoDir) || !fs.statSync(repoDir).isDirectory()) {
      missing.push(repoDir);
      continue;
    }
    for (const manifestPath of collectPackageManifests(repoDir)) {
      const pkg = JSON.parse(fs.readFileSync(manifestPath, "utf-8")) as RawPkgJson;
      if (pkg.private === true) continue;
      if (!pkg.name || !pkg.name.startsWith("@zealakit/") || !pkg.version) continue;

      const meta = resolveCuratedMeta(family, pkg.name);
      const peerDependencies = sortRecord(pkg.peerDependencies);
      const optionalPeers = Object.keys(pkg.peerDependenciesMeta ?? {})
        .filter((k) => pkg.peerDependenciesMeta?.[k]?.optional === true && k in peerDependencies)
        .sort();
      const requiresUiEngine =
        "@zealakit/ui-engine" in (pkg.peerDependencies ?? {}) ||
        "@zealakit/ui-engine" in (pkg.dependencies ?? {});

      const entry: EcosystemPackageEntry = {
        name: pkg.name,
        family: meta.family,
        kind: meta.kind,
        version: pkg.version,
        summary: (pkg.description ?? "").trim(),
        whenToUse: meta.whenToUse,
        ...(meta.recipeId ? { recipeId: meta.recipeId } : {}),
        frameworks: [...meta.frameworks],
        exports: extractExports(pkg, meta.subpathDescriptions),
        peerDependencies,
        ...(optionalPeers.length > 0 ? { optionalPeers } : {}),
        requiresUiEngine,
        ssrSafe: meta.ssrSafe,
        ...(meta.keywords && meta.keywords.length > 0 ? { keywords: [...meta.keywords] } : {}),
      };
      packages.push(entry);
    }
  }

  if (missing.length > 0) {
    throw new Error(
      `Missing sibling repository directory(ies):\n${missing.map((d) => `  - ${d}`).join("\n")}`,
    );
  }

  packages.sort((a, b) => a.name.localeCompare(b.name));
  return {
    schemaVersion: 1,
    catalogVersion: readKitVersion(),
    packages,
  };
}

function main(): void {
  const { mode, workspaceRoot, families } = parseArgs(process.argv.slice(2));
  const catalog = buildCatalog(workspaceRoot, families);
  const serialized = `${JSON.stringify(catalog, null, 2)}\n`;

  if (mode === "check") {
    if (!fs.existsSync(CATALOG_PATH)) {
      console.error(`Catalog missing: ${CATALOG_PATH}. Run \`pnpm catalog:sync\`.`);
      process.exitCode = 1;
      return;
    }
    const existing = fs.readFileSync(CATALOG_PATH, "utf-8");
    let existingNormalized: string | undefined;
    try {
      existingNormalized = `${JSON.stringify(JSON.parse(existing), null, 2)}\n`;
    } catch {
      existingNormalized = undefined;
    }
    if (existingNormalized !== serialized) {
      console.error(
        "Ecosystem package catalog drifted from sibling repositories. Run `pnpm catalog:sync`.",
      );
      process.exitCode = 1;
      return;
    }
    console.log(
      `Ecosystem package catalog is up to date (${catalog.packages.length} packages, v${catalog.catalogVersion}).`,
    );
    return;
  }

  fs.mkdirSync(path.dirname(CATALOG_PATH), { recursive: true });
  fs.writeFileSync(CATALOG_PATH, serialized, "utf-8");
  console.log(
    `Wrote ${catalog.packages.length} packages to ${path.relative(ROOT, CATALOG_PATH)} (v${catalog.catalogVersion}).`,
  );
}

main();
