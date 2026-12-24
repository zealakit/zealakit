import fs from "node:fs";
import path from "node:path";

import { detectPackageManager, runScriptCommand } from "../package-manager.js";
import { sanitizeExcerpt } from "../security/excerpt.js";
import { FORBIDDEN_KEYS, LIFECYCLE_SCRIPT_KEYS, sanitizeVersion } from "./cache.js";
import { compareSemver, parseSemver } from "./semver.js";
import type { DependencyRecord, DependencySection, DepsAdapter, DepsEcosystem } from "./types.js";

const MAX_RAW_DEPRECATED_CHARS = 16 * 1024;
const MAX_RAW_SCRIPT_CHARS = 32 * 1024;
const GO_MODULE_PATH_RE = /^[A-Za-z0-9._~/-]+$/;
const SAFE_NODE_PACKAGE_RE = /^(?:@[a-z0-9-~][a-z0-9-._~]*\/)?[a-z0-9-~][a-z0-9-._~]*$/i;

function readTextSafe(filePath: string): string | null {
  try {
    const stat = fs.lstatSync(filePath);
    if (stat.isSymbolicLink() || !stat.isFile() || stat.size > 4 * 1024 * 1024) return null;
    return fs.readFileSync(filePath, "utf-8");
  } catch {
    return null;
  }
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parsePnpmLockResolved(lockRaw: string): Map<string, Map<string, string>> {
  const byImporter = new Map<string, Map<string, string>>();
  const lines = lockRaw.split(/\r?\n/);
  let inImporters = false;
  let currentImporter: string | null = null;
  let currentMap: Map<string, string> | null = null;
  let inSection = false;
  let currentDep: string | null = null;
  for (const line of lines) {
    if (/^importers:\s*$/.test(line)) {
      inImporters = true;
      continue;
    }
    if (inImporters && /^[A-Za-z]/.test(line)) {
      inImporters = false;
      currentImporter = null;
      currentMap = null;
      inSection = false;
      currentDep = null;
      continue;
    }
    if (!inImporters) continue;
    const importerMatch = /^  (?:'([^']+)'|"([^"]+)"|([^:\s]+)):\s*$/.exec(line);
    if (importerMatch) {
      const imp = (importerMatch[1] ?? importerMatch[2] ?? importerMatch[3] ?? "").trim();
      if (imp) {
        currentImporter = imp;
        currentMap = byImporter.get(imp) ?? new Map<string, string>();
        byImporter.set(imp, currentMap);
      } else {
        currentImporter = null;
        currentMap = null;
      }
      inSection = false;
      currentDep = null;
      continue;
    }
    if (!currentImporter || !currentMap) continue;
    if (/^    (?:dependencies|devDependencies|optionalDependencies):\s*$/.test(line)) {
      inSection = true;
      currentDep = null;
      continue;
    }
    if (/^    \S/.test(line)) {
      inSection = false;
      currentDep = null;
      continue;
    }
    if (!inSection) continue;
    const depMatch = /^      (?:'([^']+)'|"([^"]+)"|([^:\s]+)):\s*$/.exec(line);
    if (depMatch) {
      currentDep = depMatch[1] ?? depMatch[2] ?? depMatch[3] ?? null;
      continue;
    }
    if (currentDep) {
      const verMatch = /^        version:\s*['"]?([^\s('"]+)/.exec(line);
      if (verMatch?.[1] && !currentMap.has(currentDep)) {
        currentMap.set(currentDep, verMatch[1]);
      }
    }
  }
  return byImporter;
}

function listWorkspacePackageJsons(projectDir: string): string[] {
  const found = new Set<string>();
  const rootPkg = path.join(projectDir, "package.json");
  if (fs.existsSync(rootPkg)) found.add("package.json");

  const scanContainer = (relContainer: string): void => {
    const abs = path.join(projectDir, relContainer);
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(abs, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (!entry.isDirectory() || entry.name.startsWith(".") || entry.name === "node_modules") {
        continue;
      }
      const relPkg = `${relContainer}/${entry.name}/package.json`;
      if (fs.existsSync(path.join(projectDir, relPkg))) {
        found.add(relPkg);
      }
    }
  };

  for (const dir of ["apps", "packages"]) {
    scanContainer(dir);
  }
  return [...found].sort();
}

function extractNodePackageInfo(body: unknown): {
  latest: string | null;
  latestPrerelease: string | null;
  deprecated: string | null;
  lifecycleScripts: Record<string, string>;
  hasInstallScript: boolean;
  rawDeprecated: string | null;
  rawLifecycleScripts: Record<string, string>;
} {
  if (!isPlainObject(body)) {
    return {
      latest: null,
      latestPrerelease: null,
      deprecated: null,
      lifecycleScripts: {},
      hasInstallScript: false,
      rawDeprecated: null,
      rawLifecycleScripts: {},
    };
  }
  const hasDistTags = isPlainObject(body["dist-tags"]);
  let latest: string | null = null;
  let latestPrerelease: string | null = null;
  let targetMeta: Record<string, unknown> | null = null;

  if (hasDistTags) {
    const distTags = body["dist-tags"] as Record<string, unknown>;
    latest = sanitizeVersion(Object.hasOwn(distTags, "latest") ? distTags.latest : undefined);
    for (const tag of ["next", "beta", "rc", "alpha", "canary"]) {
      if (!Object.hasOwn(distTags, tag)) continue;
      const candidate = sanitizeVersion(distTags[tag]);
      if (candidate) {
        const parsed = parseSemver(candidate);
        if (parsed && parsed.prerelease.length > 0) {
          const best = latestPrerelease ? parseSemver(latestPrerelease) : null;
          if (!best || compareSemver(parsed, best) > 0) {
            latestPrerelease = candidate;
          }
        }
      }
    }
    const versions = isPlainObject(body.versions) ? body.versions : null;
    if (latest && versions && !FORBIDDEN_KEYS.has(latest) && Object.hasOwn(versions, latest)) {
      const candidateMeta = versions[latest];
      if (isPlainObject(candidateMeta)) targetMeta = candidateMeta;
    }
  } else if (typeof body.version === "string") {
    latest = sanitizeVersion(body.version);
    targetMeta = body;
  }

  const rawDeprecated =
    targetMeta && typeof targetMeta.deprecated === "string"
      ? targetMeta.deprecated.slice(0, MAX_RAW_DEPRECATED_CHARS)
      : null;
  const deprecated = rawDeprecated !== null ? sanitizeExcerpt(rawDeprecated, 240) : null;
  const lifecycleScripts: Record<string, string> = {};
  const rawLifecycleScripts: Record<string, string> = {};
  const scripts = targetMeta && isPlainObject(targetMeta.scripts) ? targetMeta.scripts : null;
  if (scripts) {
    for (const [k, v] of Object.entries(scripts)) {
      if (!FORBIDDEN_KEYS.has(k) && LIFECYCLE_SCRIPT_KEYS.has(k) && typeof v === "string") {
        rawLifecycleScripts[k] = v.slice(0, MAX_RAW_SCRIPT_CHARS);
        lifecycleScripts[k] = sanitizeExcerpt(v, 300);
      }
    }
  }
  const hasInstallScript =
    targetMeta?.hasInstallScript === true || Object.keys(lifecycleScripts).length > 0;
  return {
    latest,
    latestPrerelease,
    deprecated,
    lifecycleScripts,
    hasInstallScript,
    rawDeprecated,
    rawLifecycleScripts,
  };
}

export const nodeDepsAdapter: DepsAdapter = {
  ecosystem: "node",
  detect: (dir) => fs.existsSync(path.join(dir, "package.json")),
  parseDependencies(projectDir) {
    const lockRaw = readTextSafe(path.join(projectDir, "pnpm-lock.yaml"));
    const resolvedByImporter = lockRaw
      ? parsePnpmLockResolved(lockRaw)
      : new Map<string, Map<string, string>>();
    const records: DependencyRecord[] = [];
    const sections: DependencySection[] = [
      "dependencies",
      "devDependencies",
      "peerDependencies",
      "optionalDependencies",
    ];
    for (const relManifest of listWorkspacePackageJsons(projectDir)) {
      const raw = readTextSafe(path.join(projectDir, relManifest));
      if (!raw) continue;
      let parsed: unknown;
      try {
        parsed = JSON.parse(raw);
      } catch {
        continue;
      }
      if (!isPlainObject(parsed)) continue;
      const pkgName = typeof parsed.name === "string" ? parsed.name : path.dirname(relManifest);
      const importerKey = relManifest === "package.json" ? "." : path.posix.dirname(relManifest);
      const importerResolved = resolvedByImporter.get(importerKey);
      for (const section of sections) {
        const block = parsed[section];
        if (!isPlainObject(block)) continue;
        for (const [dep, declared] of Object.entries(block)) {
          if (typeof declared !== "string") continue;
          const isLocal =
            declared.startsWith("workspace:") ||
            declared.startsWith("file:") ||
            declared.startsWith("link:") ||
            declared === "catalog:";
          records.push({
            ecosystem: "node",
            location: relManifest,
            packageName: pkgName,
            dependency: dep,
            section,
            declared,
            resolved: importerResolved?.get(dep) ?? null,
            isLocal,
          });
        }
      }
    }
    return records;
  },
  registryUrl(dependency) {
    if (!SAFE_NODE_PACKAGE_RE.test(dependency) || FORBIDDEN_KEYS.has(dependency)) return null;
    return `https://registry.npmjs.org/${dependency.startsWith("@") ? `@${encodeURIComponent(dependency.slice(1))}` : encodeURIComponent(dependency)}`;
  },
  parseRegistryResponse: extractNodePackageInfo,
  verificationCommands(projectDir) {
    const pm = fs.existsSync(path.join(projectDir, "pnpm-lock.yaml"))
      ? "pnpm"
      : fs.existsSync(path.join(projectDir, "yarn.lock"))
        ? "yarn"
        : fs.existsSync(path.join(projectDir, "bun.lock")) ||
            fs.existsSync(path.join(projectDir, "bun.lockb"))
          ? "bun"
          : fs.existsSync(path.join(projectDir, "package-lock.json"))
            ? "npm"
            : detectPackageManager(process.env.npm_config_user_agent);
    return [
      runScriptCommand(pm, "typecheck"),
      runScriptCommand(pm, "test"),
      runScriptCommand(pm, "build"),
    ];
  },
};

export const goDepsAdapter: DepsAdapter = {
  ecosystem: "go",
  detect: (dir) => fs.existsSync(path.join(dir, "go.mod")),
  parseDependencies(projectDir) {
    const raw = readTextSafe(path.join(projectDir, "go.mod"));
    if (!raw) return [];
    let moduleName = "go-module";
    const records: DependencyRecord[] = [];
    let inRequire = false;
    for (const rawLine of raw.split(/\r?\n/)) {
      const line = rawLine.split("//")[0]?.trim() ?? "";
      if (!line) continue;
      const modMatch = /^module\s+(\S+)/.exec(line);
      if (modMatch?.[1]) {
        moduleName = modMatch[1];
        continue;
      }
      if (/^require\s*\($/.test(line)) {
        inRequire = true;
        continue;
      }
      if (inRequire && line === ")") {
        inRequire = false;
        continue;
      }
      const reqMatch = inRequire
        ? /^(\S+)\s+(\S+)$/.exec(line)
        : /^require\s+(\S+)\s+(\S+)$/.exec(line);
      if (reqMatch?.[1] && reqMatch[2]) {
        records.push({
          ecosystem: "go",
          location: "go.mod",
          packageName: moduleName,
          dependency: reqMatch[1],
          section: "dependencies",
          declared: reqMatch[2],
          resolved: reqMatch[2],
          isLocal: false,
        });
      }
    }
    return records;
  },
  registryUrl(dependency) {
    if (
      !GO_MODULE_PATH_RE.test(dependency) ||
      dependency.startsWith("/") ||
      dependency.endsWith("/")
    ) {
      return null;
    }
    const segments = dependency.split("/");
    if (segments.some((seg) => seg === "" || seg === "." || seg === "..")) {
      return null;
    }
    const escaped = dependency.replace(/[A-Z]/g, (ch) => `!${ch.toLowerCase()}`);
    return `https://proxy.golang.org/${escaped}/@latest`;
  },
  parseRegistryResponse(body) {
    const version =
      isPlainObject(body) && Object.hasOwn(body, "Version") ? sanitizeVersion(body.Version) : null;
    return { latest: version, latestPrerelease: null, deprecated: null, lifecycleScripts: {} };
  },
  verificationCommands: () => ["go vet ./...", "go test ./...", "go build ./..."],
};

function parsePyRequirement(spec: string): { name: string; version: string } | null {
  const cleaned = spec.split(";")[0]?.trim() ?? "";
  if (!cleaned || cleaned.startsWith("#")) return null;
  const match = /^([A-Za-z0-9][A-Za-z0-9._-]*)(?:\[[^\]]*\])?\s*(.*)$/.exec(cleaned);
  if (!match?.[1]) return null;
  return { name: match[1], version: match[2]?.trim() || "*" };
}

export const pythonDepsAdapter: DepsAdapter = {
  ecosystem: "python",
  detect: (dir) =>
    fs.existsSync(path.join(dir, "pyproject.toml")) ||
    fs.existsSync(path.join(dir, "requirements.txt")),
  parseDependencies(projectDir) {
    const records: DependencyRecord[] = [];
    const pyproject = readTextSafe(path.join(projectDir, "pyproject.toml"));
    if (pyproject) {
      let pkgName = "python-project";
      const nameMatch = /^\s*name\s*=\s*["']([^"']+)["']/m.exec(pyproject);
      if (nameMatch?.[1]) pkgName = nameMatch[1];
      const projectSectionMatch = /^\[project\][ \t]*\r?\n([\s\S]*?)(?=^\[|(?![\s\S]))/m.exec(
        pyproject,
      );
      const searchScope = projectSectionMatch?.[1] ?? pyproject;
      const depsBlock = /^dependencies\s*=\s*\[([\s\S]*?)\]/m.exec(searchScope);
      if (depsBlock?.[1]) {
        for (const item of depsBlock[1].matchAll(/["']([^"']+)["']/g)) {
          const parsed = item[1] ? parsePyRequirement(item[1]) : null;
          if (!parsed) continue;
          records.push({
            ecosystem: "python",
            location: "pyproject.toml",
            packageName: pkgName,
            dependency: parsed.name,
            section: "dependencies",
            declared: parsed.version,
            resolved: null,
            isLocal: /^@\s*file:/i.test(parsed.version),
          });
        }
      }
    }
    const reqs = readTextSafe(path.join(projectDir, "requirements.txt"));
    if (reqs) {
      for (const line of reqs.split(/\r?\n/)) {
        const parsed = parsePyRequirement(line);
        if (!parsed) continue;
        records.push({
          ecosystem: "python",
          location: "requirements.txt",
          packageName: "requirements",
          dependency: parsed.name,
          section: "dependencies",
          declared: parsed.version,
          resolved: null,
          isLocal: false,
        });
      }
    }
    return records;
  },
  registryUrl: (dependency) => `https://pypi.org/pypi/${encodeURIComponent(dependency)}/json`,
  parseRegistryResponse(body) {
    const info = isPlainObject(body) && isPlainObject(body.info) ? body.info : null;
    const latest = info && Object.hasOwn(info, "version") ? sanitizeVersion(info.version) : null;
    return { latest, latestPrerelease: null, deprecated: null, lifecycleScripts: {} };
  },
  verificationCommands: () => ["uv run pytest", "uv run ruff check ."],
};

export const rustDepsAdapter: DepsAdapter = {
  ecosystem: "rust",
  detect: (dir) => fs.existsSync(path.join(dir, "Cargo.toml")),
  parseDependencies(projectDir) {
    const raw = readTextSafe(path.join(projectDir, "Cargo.toml"));
    if (!raw) return [];
    let crateName = "rust-crate";
    let section: DependencySection | null = null;
    const records: DependencyRecord[] = [];
    for (const rawLine of raw.split(/\r?\n/)) {
      const line = rawLine.split("#")[0]?.trim() ?? "";
      if (!line) continue;
      if (line.startsWith("[") && line.endsWith("]")) {
        const header = line.slice(1, -1).trim();
        if (header === "dependencies") section = "dependencies";
        else if (header === "dev-dependencies") section = "devDependencies";
        else if (header === "workspace.dependencies") section = "workspace";
        else section = null;
        continue;
      }
      if (section === null) {
        const nameMatch = /^name\s*=\s*["']([^"']+)["']/.exec(line);
        if (nameMatch?.[1] && crateName === "rust-crate") crateName = nameMatch[1];
        continue;
      }
      const simple = /^([A-Za-z0-9_-]+)\s*=\s*["']([^"']+)["']$/.exec(line);
      if (simple?.[1] && simple[2]) {
        records.push({
          ecosystem: "rust",
          location: "Cargo.toml",
          packageName: crateName,
          dependency: simple[1],
          section,
          declared: simple[2],
          resolved: null,
          isLocal: false,
        });
        continue;
      }
      const table = /^([A-Za-z0-9_-]+)\s*=\s*\{(.+)\}$/.exec(line);
      if (table?.[1] && table[2]) {
        const ver = /version\s*=\s*["']([^"']+)["']/.exec(table[2])?.[1];
        const hasPath = /\bpath\s*=/.test(table[2]);
        const isWorkspace = /\bworkspace\s*=\s*true\b/.test(table[2]);
        records.push({
          ecosystem: "rust",
          location: "Cargo.toml",
          packageName: crateName,
          dependency: table[1],
          section,
          declared: ver ?? (hasPath ? "path" : isWorkspace ? "workspace" : "*"),
          resolved: null,
          isLocal: hasPath || isWorkspace,
        });
      }
    }
    return records;
  },
  registryUrl: (dependency) => `https://crates.io/api/v1/crates/${encodeURIComponent(dependency)}`,
  parseRegistryResponse(body) {
    const crate = isPlainObject(body) && isPlainObject(body.crate) ? body.crate : null;
    const latest =
      crate && Object.hasOwn(crate, "max_stable_version")
        ? sanitizeVersion(crate.max_stable_version)
        : null;
    const newest =
      crate && Object.hasOwn(crate, "max_version") ? sanitizeVersion(crate.max_version) : null;
    const latestPrerelease =
      newest && latest && newest !== latest && parseSemver(newest)?.prerelease.length
        ? newest
        : null;
    return { latest, latestPrerelease, deprecated: null, lifecycleScripts: {} };
  },
  verificationCommands: () => [
    "cargo check --workspace",
    "cargo test --workspace",
    "cargo clippy --workspace --all-targets -- -D warnings",
  ],
};

export const DEPS_ADAPTERS: readonly DepsAdapter[] = Object.freeze([
  nodeDepsAdapter,
  goDepsAdapter,
  pythonDepsAdapter,
  rustDepsAdapter,
]);

export function getDepsAdapter(ecosystem: DepsEcosystem): DepsAdapter {
  const found = DEPS_ADAPTERS.find((a) => a.ecosystem === ecosystem);
  if (!found) throw new Error(`Unknown deps ecosystem: ${ecosystem}`);
  return found;
}
