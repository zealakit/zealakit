import fs from "node:fs";
import path from "node:path";

import {
  assertStagingRealPath,
  emptyPackagePlan,
  getRecipe,
  getTemplate,
  getTemplateDevCommand,
  type ManifestAdapter,
  type ManifestFieldConflict,
  type NextSteps,
  type NextStepsOptions,
  type PackagePlan,
  type PostGenerateOptions,
  type PostGenerateResult,
  type ProjectDependency,
  type ProjectFileMerge,
  resolveStagingPath,
  runProcess,
  type ScaffoldConfig,
  type ValidationResult,
} from "@zealakit/core/ecosystem";

import {
  mergeCargoCrateFeatures,
  mergeCargoCrateSpecPair,
  readCargoDependencies,
  readCargoDependencySpecs,
  readCargoPackageName,
  setCargoPackageName,
} from "../cargo-toml.js";
import { isValidRustProjectName } from "../validation/project-name.js";

type Crates = Record<string, string>;

function recipeCrates(config: ScaffoldConfig): {
  crates: Crates;
  devCrates: Crates;
  conflicts: ManifestFieldConflict[];
} {
  const crates: Crates = {};
  const devCrates: Crates = {};
  const owners = new Map<string, { recipeId: string; version: string }>();
  const conflicts: ManifestFieldConflict[] = [];

  for (const recipeId of config.recipeIds) {
    const manifest = getRecipe(recipeId)?.manifest;
    if (manifest?.ecosystem !== "rust") continue;
    for (const [field, target, source] of [
      ["dependencies", crates, manifest.crates],
      ["devDependencies", devCrates, manifest.devCrates],
    ] as const) {
      for (const [name, version] of Object.entries(source)) {
        const key = `${field}:${name}`;
        const prev = owners.get(key);
        if (prev) {
          const merged = mergeCargoCrateSpecPair(prev.version, version);
          if (!merged.ok) {
            conflicts.push({
              field,
              key: name,
              left: { recipeId: prev.recipeId, value: prev.version },
              right: { recipeId, value: version },
            });
          } else {
            owners.set(key, { recipeId: prev.recipeId, version: merged.value });
            target[name] = merged.value;
          }
          continue;
        }
        owners.set(key, { recipeId, version });
        target[name] = version;
      }
    }
  }
  return { crates, devCrates, conflicts };
}

function resolveCargoTomlPath(dir: string): string | undefined {
  const rootFile = path.join(dir, "Cargo.toml");
  if (fs.existsSync(rootFile)) return rootFile;
  const tauriFile = path.join(dir, "src-tauri", "Cargo.toml");
  if (fs.existsSync(tauriFile)) return tauriFile;
  return undefined;
}

function readCargoToml(dir: string): string | undefined {
  const file = resolveCargoTomlPath(dir);
  return file ? fs.readFileSync(file, "utf-8") : undefined;
}

export const rustManifestAdapter: ManifestAdapter = {
  planMerges(config: ScaffoldConfig): PackagePlan {
    const { crates, devCrates, conflicts } = recipeCrates(config);
    return {
      ...emptyPackagePlan(),
      dependencies: crates,
      devDependencies: devCrates,
      addedDependencies: Object.keys(crates).sort(),
      addedDevDependencies: Object.keys(devCrates).sort(),
      conflicts,
    };
  },

  applyMerges(targetDir: string, config: ScaffoldConfig): void {
    const file = fs.existsSync(path.join(targetDir, "Cargo.toml"))
      ? resolveStagingPath(targetDir, "Cargo.toml")
      : resolveStagingPath(targetDir, "src-tauri/Cargo.toml");
    if (!fs.existsSync(file)) {
      throw new Error(`Cargo.toml not found in template at ${targetDir}`);
    }
    assertStagingRealPath(targetDir, file);
    const { crates, devCrates, conflicts } = recipeCrates(config);
    if (conflicts.length > 0) {
      throw new Error(
        `Conflicting crate contributions:\n${conflicts
          .map(
            (c) =>
              `${c.field} '${c.key}': '${c.left.recipeId}' wants '${c.left.value}', '${c.right.recipeId}' wants '${c.right.value}'`,
          )
          .join("\n")}`,
      );
    }
    let source = setCargoPackageName(fs.readFileSync(file, "utf-8"), config.projectName);
    source = mergeCargoCrateFeatures(source, "dependencies", crates);
    source = mergeCargoCrateFeatures(source, "dev-dependencies", devCrates);
    fs.writeFileSync(file, source, "utf-8");
  },

  validateProjectName(name: string): ValidationResult {
    if (!name.trim()) return { valid: false, errors: ["Project name cannot be empty."] };
    if (!isValidRustProjectName(name)) {
      return {
        valid: false,
        errors: [
          `Project name "${name}" is invalid for Cargo. Start with a letter and use letters, digits, '-' or '_'.`,
        ],
      };
    }
    return { valid: true, errors: [] };
  },

  validateOutput(targetDir: string): string[] {
    const errors: string[] = [];
    const source = readCargoToml(targetDir);
    if (source === undefined) return ["Cargo.toml is missing."];
    if (readCargoPackageName(source) === undefined) {
      errors.push("Cargo.toml has no [package] name.");
    }
    return errors;
  },

  async postGenerate(
    targetDir: string,
    config: ScaffoldConfig,
    options: PostGenerateOptions,
  ): Promise<PostGenerateResult> {
    if (!options.install) return { install: "skipped" };
    if (options.trustTier === "untrusted" && !options.allowUnsafePostGenerate) {
      return {
        install: "skipped",
        message:
          "Skipped automatic `cargo check` while an external recipe is active. Review Cargo.toml and run `cargo check` manually.",
      };
    }
    const template = getTemplate(config.templateId);
    const isNoStd = template?.runtime === "no_std" || template?.runtime === "no_std+std";
    const manifestArgs = fs.existsSync(path.join(targetDir, "Cargo.toml"))
      ? isNoStd
        ? ["check", "--lib"]
        : ["check"]
      : ["check", "--manifest-path", "src-tauri/Cargo.toml"];
    const result = await runProcess("cargo", manifestArgs, {
      cwd: targetDir,
      timeoutMs: 180_000,
      stdio: "inherit-stderr",
      trustTier: options.trustTier,
      allowExtraEnv: options.allowExtraEnv,
    });
    if (result.timedOut) {
      return { install: "failed", message: "cargo check timed out after 180s." };
    }
    if (result.spawnError) {
      return {
        install: "failed",
        message: "cargo was not found (install via https://rustup.rs/).",
      };
    }
    return result.exitCode === 0
      ? { install: "ok" }
      : {
          install: "failed",
          message: result.stderr.trim() || `cargo check exited with code ${result.exitCode}`,
        };
  },

  nextSteps(config: ScaffoldConfig, options: NextStepsOptions): NextSteps {
    const template = getTemplate(config.templateId);
    const dev = template ? getTemplateDevCommand(template) : "cargo test";
    const isNoStd = template?.runtime === "no_std" || template?.runtime === "no_std+std";
    const checkCmd =
      template?.id === "rust-tauri-app"
        ? "cargo check --manifest-path src-tauri/Cargo.toml"
        : isNoStd
          ? "cargo check --lib"
          : "cargo check";
    return {
      commands: options.installed ? [dev] : [checkCmd, dev],
      tip: isNoStd
        ? "Host checks run pure library logic (`cargo test --lib`); confirm before installing targets or flashing hardware."
        : "Rust projects use Cargo (https://rustup.rs/); run `cargo clippy --all-targets -- -D warnings` and `cargo test`.",
    };
  },

  mergeProjectFile(relativePath, { current, before, after }): ProjectFileMerge | undefined {
    if (relativePath !== "Cargo.toml" && relativePath !== "src-tauri/Cargo.toml") return undefined;
    const wasDeps = readCargoDependencySpecs(before.toString("utf-8"), "dependencies");
    const nowDeps = readCargoDependencySpecs(after.toString("utf-8"), "dependencies");
    const wasDev = readCargoDependencySpecs(before.toString("utf-8"), "dev-dependencies");
    const nowDev = readCargoDependencySpecs(after.toString("utf-8"), "dev-dependencies");
    const addedDeps: Crates = {};
    const addedDev: Crates = {};
    for (const [k, v] of Object.entries(nowDeps)) {
      if (!Object.hasOwn(wasDeps, k) || wasDeps[k] !== v) addedDeps[k] = v;
    }
    for (const [k, v] of Object.entries(nowDev)) {
      if (!Object.hasOwn(wasDev, k) || wasDev[k] !== v) addedDev[k] = v;
    }
    let next = mergeCargoCrateFeatures(current.toString("utf-8"), "dependencies", addedDeps);
    next = mergeCargoCrateFeatures(next, "dev-dependencies", addedDev);
    return {
      content: Buffer.from(next, "utf-8"),
      changed: {
        dependencies: Object.keys(addedDeps),
        devDependencies: Object.keys(addedDev),
        scripts: [],
      },
    };
  },

  readDependencies(projectDir: string): ProjectDependency[] {
    const source = readCargoToml(projectDir);
    if (source === undefined) return [];
    const deps = readCargoDependencies(source, "dependencies");
    const dev = readCargoDependencies(source, "dev-dependencies");
    return [
      ...Object.entries(deps).map(([pkg, range]) => ({
        package: pkg,
        field: "dependencies",
        range,
      })),
      ...Object.entries(dev).map(([pkg, range]) => ({
        package: pkg,
        field: "dev-dependencies",
        range,
      })),
    ];
  },

  dependencyStatus(projectDir: string) {
    const locked =
      fs.existsSync(path.join(projectDir, "Cargo.lock")) ||
      fs.existsSync(path.join(projectDir, "src-tauri", "Cargo.lock"));
    return locked
      ? { ok: true, message: "Cargo.lock present." }
      : { ok: false, message: "Cargo.lock is missing.", fix: "cargo check" };
  },
};
