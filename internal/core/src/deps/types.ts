import type { PreInstallGateReport } from "../lighthouse/preinstall-gate.js";
import type { RnDirectoryCheckReport } from "./rn-directory.js";

export const DEPS_ECOSYSTEMS = ["node", "go", "python", "rust"] as const;
export type DepsEcosystem = (typeof DEPS_ECOSYSTEMS)[number];

export type UpdateKind = "patch" | "minor" | "major" | "prerelease" | "up-to-date" | "unknown";

export type DependencySection =
  | "dependencies"
  | "devDependencies"
  | "peerDependencies"
  | "optionalDependencies"
  | "workspace";

export type DependencyRecord = {
  ecosystem: DepsEcosystem;
  /** Manifest path relative to project root (POSIX separators). */
  location: string;
  packageName: string;
  dependency: string;
  section: DependencySection;
  declared: string;
  resolved: string | null;
  /** True when declared via `workspace:` or local `file:`/`link:`/`path`. */
  isLocal: boolean;
};

export type RegistryPackageInfo = {
  latest: string | null;
  latestPrerelease: string | null;
  deprecated: string | null;
  /** Lifecycle scripts declared on the target version (Node only today). */
  lifecycleScripts: Record<string, string>;
  /** True when registry metadata reports an install script even if inline `scripts` were unavailable. */
  hasInstallScript?: boolean;
  source: "network" | "cache" | "stale-cache" | "offline" | "rate-limited" | "error";
  stale: boolean;
  checkedAt: string | null;
  error?: string;
};

export type DepUpdateItem = {
  ecosystem: DepsEcosystem;
  location: string;
  packageName: string;
  dependency: string;
  section: DependencySection;
  declared: string;
  resolved: string | null;
  currentVersion: string | null;
  latestVersion: string | null;
  latestPrerelease: string | null;
  updateKind: UpdateKind;
  deprecated: string | null;
  lifecycleScripts: Record<string, string>;
  hasInstallScript?: boolean;
  lockstepGroup: string | null;
  source: RegistryPackageInfo["source"];
  stale: boolean;
  checkedAt: string | null;
  error?: string;
};

export type LockstepGroup = {
  id: string;
  ecosystem: DepsEcosystem;
  dependencies: string[];
  reason: string;
};

export type DepsCheckSummary = {
  total: number;
  patch: number;
  minor: number;
  major: number;
  prerelease: number;
  upToDate: number;
  unknown: number;
  deprecated: number;
  withLifecycleScripts: number;
  offlineOrFallback: number;
};

export type DepsCheckReport = {
  schemaVersion: 1;
  ok: true;
  readOnly: true;
  neverAutoMutate: true;
  untrustedDataNotice: string;
  dir: string;
  scopes: DepsEcosystem[];
  onlyMajor: boolean;
  offline: boolean;
  ttlMs: number;
  rateLimited: boolean;
  cacheUsed: boolean;
  fallbackUsed: boolean;
  summary: DepsCheckSummary;
  lockstepGroups: LockstepGroup[];
  preInstallGate: PreInstallGateReport;
  items: DepUpdateItem[];
  rnDirectory?: RnDirectoryCheckReport;
};

export type UpgradeStageRisk = "low" | "medium" | "high" | "review";

export type UpgradeStage = {
  stage: number;
  id: string;
  title: string;
  risk: UpgradeStageRisk;
  ecosystem: DepsEcosystem;
  rationale: string;
  items: DepUpdateItem[];
  verificationCommands: string[];
  requiresExplicitApproval: true;
};

export type DepsPlanReport = {
  schemaVersion: 1;
  ok: true;
  readOnly: true;
  neverAutoMutate: true;
  requiresExplicitApproval: true;
  untrustedDataNotice: string;
  dir: string;
  scopes: DepsEcosystem[];
  onlyMajor: boolean;
  offline: boolean;
  ttlMs: number;
  fallbackUsed: boolean;
  rateLimited: boolean;
  stageCount: number;
  stages: UpgradeStage[];
  lockstepGroups: LockstepGroup[];
  preInstallGate: PreInstallGateReport;
  notes: string[];
};

export type DepsCacheEntry = {
  key: string;
  ecosystem: DepsEcosystem;
  name: string;
  checkedAt: string;
  latest: string | null;
  latestPrerelease: string | null;
  deprecated: string | null;
  lifecycleScripts: Record<string, string>;
  hasInstallScript?: boolean;
  status: "ok" | "offline" | "rate-limited" | "error";
  error?: string;
};

export type DepsCacheFile = {
  schemaVersion: 1;
  entries: Record<string, DepsCacheEntry>;
};

export type DepsAdapter = {
  ecosystem: DepsEcosystem;
  detect: (projectDir: string) => boolean;
  parseDependencies: (projectDir: string) => DependencyRecord[];
  registryUrl: (dependency: string) => string | null;
  parseRegistryResponse: (body: unknown) => {
    latest: string | null;
    latestPrerelease: string | null;
    deprecated: string | null;
    lifecycleScripts: Record<string, string>;
    hasInstallScript?: boolean;
    rawDeprecated?: string | null;
    rawLifecycleScripts?: Record<string, string>;
  };
  verificationCommands: (projectDir: string) => string[];
};

export type DepsCheckOptions = {
  scopes?: readonly DepsEcosystem[];
  onlyMajor?: boolean;
  offline?: boolean;
  ttlMs?: number;
  force?: boolean;
  cachePath?: string;
  env?: NodeJS.ProcessEnv;
  fetchImpl?: typeof fetch;
  persistCache?: boolean;
  timeoutMs?: number;
  now?: () => number;
  rnCompat?: boolean;
  includeOutOfTree?: boolean;
  rnDirectoryCachePath?: string;
};
