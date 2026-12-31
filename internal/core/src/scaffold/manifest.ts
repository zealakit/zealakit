import type { PackageManager } from "../package-manager.js";
import {
  getRegisteredManifestAdapter,
  getTemplate,
  registerManifestAdapter,
} from "../registry/catalog.js";
import type { ProcessTrustTier } from "../security/env-isolation.js";
import type { EcosystemId, ScaffoldConfig, ValidationResult } from "../types.js";

export type ManifestFieldConflict = {
  field: "dependencies" | "devDependencies" | "scripts";
  key: string;
  left: { recipeId: string; value: string };
  right: { recipeId: string; value: string };
};

/** Ecosystem-agnostic name kept as PackagePlan for existing call sites / preview. */
export type PackagePlan = {
  dependencies: Record<string, string>;
  devDependencies: Record<string, string>;
  scripts: Record<string, string>;
  addedDependencies: string[];
  addedDevDependencies: string[];
  addedScripts: string[];
  conflicts: ManifestFieldConflict[];
};

/** What the user should run after `cd <project>`. */
export type NextSteps = {
  commands: string[];
  /** Optional dim hint printed after the commands. */
  tip?: string;
};

export type PostGenerateOptions = {
  packageManager: PackageManager;
  /** Install dependencies (npm install, go mod tidy, …). */
  install: boolean;
  /** Disable package-manager lifecycle scripts during install (default for external recipes). */
  ignoreScripts?: boolean;
  /** Trust tier controlling env isolation and non-Node post-generate execution. */
  trustTier?: ProcessTrustTier;
  /** Explicitly permit Rust/Python/Go post-generate commands when external recipes are active. */
  allowUnsafePostGenerate?: boolean;
  /** Explicit extra env var names to forward when `trustTier === "untrusted"`. */
  allowExtraEnv?: readonly string[];
};

export type PostGenerateResult = {
  install: "skipped" | "ok" | "failed";
  /** Human-readable detail (failure reason, skipped reason). */
  message?: string;
};

export type NextStepsOptions = {
  packageManager: PackageManager;
  /** Dependencies were already installed by `postGenerate`. */
  installed: boolean;
};

/** A dependency range declared by a project (used by `outdated`). */
export type ProjectDependency = {
  package: string;
  /** Where it is declared (`dependencies`, `devDependencies`, a manifest file name, …). */
  field: string;
  range: string;
};

/** What an adapter reports about installed dependencies (used by `doctor`). */
export type DependencyStatus = {
  ok: boolean;
  message: string;
  /** Command that fixes it. */
  fix?: string;
};

/** Result of merging one manifest-like file during `add`. */
export type ProjectFileMerge = {
  content: Buffer;
  /** Package names the merge added or changed, for the add preview. */
  changed: { dependencies: string[]; devDependencies: string[]; scripts: string[] };
};

export type ManifestDiagnostic = {
  code: string;
  severity: "error" | "warn" | "info";
  rule: string;
  path?: string;
  message: string;
  fixHint?: string;
  autoFixable: boolean;
};

export type ManifestAdapter = {
  planMerges(config: ScaffoldConfig): PackagePlan;
  applyMerges(targetDir: string, config: ScaffoldConfig): void;
  validateProjectName(name: string): ValidationResult;
  /** Ecosystem-specific structural checks on the generated project; returns error messages. */
  validateOutput(targetDir: string, config: ScaffoldConfig): string[];
  /** Relative manifest file path (e.g. "package.json", "game/project.godot"). */
  manifestFile?(projectDir: string): string;
  /** Optional ecosystem-specific manifest validation diagnostics. */
  validateManifest?(
    projectDir: string,
    planned: PackagePlan,
    actual: ProjectDependency[],
  ): ManifestDiagnostic[];
  /**
   * Optional steps after the project is committed (set `packageManager`,
   * install). Must not throw for expected failures: report `failed` instead.
   */
  postGenerate?(
    targetDir: string,
    config: ScaffoldConfig,
    options: PostGenerateOptions,
  ): Promise<PostGenerateResult>;
  /** Commands shown after a successful scaffold. */
  nextSteps(config: ScaffoldConfig, options: NextStepsOptions): NextSteps;
  /**
   * `add`: merge a file the recipe changed into the user's version (e.g. add
   * dependencies to a manifest) instead of treating their edits as a conflict.
   * Return `undefined` to fall back to the generic rules.
   */
  mergeProjectFile?(
    relativePath: string,
    input: { current: Buffer; before: Buffer; after: Buffer },
  ): ProjectFileMerge | undefined;
  /** `outdated`: dependency ranges declared by a project directory. */
  readDependencies?(projectDir: string): ProjectDependency[];
  /** `doctor`: whether dependencies are installed. */
  dependencyStatus?(projectDir: string): DependencyStatus;
};

export function setManifestAdapter(ecosystem: EcosystemId, next: ManifestAdapter): void {
  registerManifestAdapter(ecosystem, next);
}

export function getManifestAdapter(ecosystem: EcosystemId = "node"): ManifestAdapter {
  const adapter = getRegisteredManifestAdapter(ecosystem);
  if (!adapter) {
    throw new Error(
      `No manifest adapter registered for ecosystem '${ecosystem}'. Call registerNodeEcosystem() / registerGoEcosystem() / registerPythonEcosystem() before scaffolding.`,
    );
  }
  return adapter;
}

export function resolveTemplateEcosystem(templateId: string): EcosystemId {
  return getTemplate(templateId)?.ecosystem ?? "node";
}

export function getManifestAdapterForConfig(config: ScaffoldConfig): ManifestAdapter {
  return getManifestAdapter(resolveTemplateEcosystem(config.templateId));
}

export function emptyPackagePlan(): PackagePlan {
  return {
    dependencies: {},
    devDependencies: {},
    scripts: {},
    addedDependencies: [],
    addedDevDependencies: [],
    addedScripts: [],
    conflicts: [],
  };
}
