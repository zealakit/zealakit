import fs from "node:fs";
import path from "node:path";

import {
  adaptRunCommand,
  getTemplate,
  getTemplateDevCommand,
  installCommand,
  isPackageManager,
  type ManifestAdapter,
  type NextSteps,
  type NextStepsOptions,
  type PackagePlan,
  type PostGenerateOptions,
  type PostGenerateResult,
  type ProjectDependency,
  runProcess,
  type ScaffoldConfig,
  type ValidationResult,
} from "@zealakit/core/ecosystem";

import { isJsonObject } from "../json.js";
import zealakitUiEngine from "../registry/recipes/zealakit-ui-engine.js";
import { validateNpmOutput } from "../validation/output.js";
import { validateProjectName } from "../validation/project-name.js";
import { mergePackageJson } from "./package-json.js";
import { planPackageMerges } from "./package-plan.js";

const STRICT_SEMVER_RE = /^(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)$/;

const PNPM_ALLOW_BUILDS = [
  '"@parcel/watcher": true',
  '"@prisma/engines": true',
  '"@swc/core": true',
  '"@tailwindcss/oxide": true',
  "esbuild: true",
  "prisma: true",
  "sharp: true",
];

function hasAncestorPnpmWorkspace(dir: string): boolean {
  let current = path.dirname(path.resolve(dir));
  while (true) {
    if (fs.existsSync(path.join(current, "pnpm-workspace.yaml"))) {
      return true;
    }
    const parent = path.dirname(current);
    if (parent === current) return false;
    current = parent;
  }
}

function ensurePnpmWorkspaceConfig(targetDir: string, config: ScaffoldConfig): void {
  if (hasAncestorPnpmWorkspace(targetDir)) return;
  const file = path.join(targetDir, "pnpm-workspace.yaml");
  try {
    fs.lstatSync(file);
    return;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") return;
  }
  const lines = ["allowBuilds:", ...PNPM_ALLOW_BUILDS.map((entry) => `  ${entry}`)];
  if (config.recipeIds.includes("zealakit-chrono")) {
    const uiEngineManifest = zealakitUiEngine.manifest;
    const uiEngineVersion =
      (uiEngineManifest && "packages" in uiEngineManifest
        ? uiEngineManifest.packages?.["@zealakit/ui-engine"]
        : undefined) ?? "1.0.0-beta.3";
    lines.push(
      "",
      "peerDependencyRules:",
      "  allowedVersions:",
      `    "@zealakit/ui-engine": "${uiEngineVersion}"`,
    );
  }
  fs.writeFileSync(file, `${lines.join("\n")}\n`, "utf-8");
}

export const nodeManifestAdapter: ManifestAdapter = {
  planMerges(config: ScaffoldConfig): PackagePlan {
    return planPackageMerges(config);
  },
  applyMerges(targetDir: string, config: ScaffoldConfig): void {
    mergePackageJson(targetDir, config);
  },
  validateProjectName(name: string): ValidationResult {
    return validateProjectName(name);
  },
  validateOutput(targetDir: string, config: ScaffoldConfig): string[] {
    return validateNpmOutput(targetDir, config);
  },
  async postGenerate(
    targetDir: string,
    config: ScaffoldConfig,
    options: PostGenerateOptions,
  ): Promise<PostGenerateResult> {
    const pm = options.packageManager;
    if (!isPackageManager(pm)) {
      return {
        install: "failed",
        message: `Unsupported package manager '${String(pm)}'.`,
      };
    }

    // npm records no `packageManager`; pnpm/yarn (corepack) do.
    if (pm === "pnpm" || pm === "yarn") {
      const versionResult = await runProcess(pm, ["--version"], {
        cwd: targetDir,
        timeoutMs: 15_000,
        trustTier: options.trustTier,
        allowExtraEnv: options.allowExtraEnv,
      });
      const versionText = versionResult.stdout.trim();
      const match =
        !versionResult.timedOut && !versionResult.spawnError && versionResult.exitCode === 0
          ? STRICT_SEMVER_RE.exec(versionText)
          : null;
      if (match?.[1]) {
        const file = path.join(targetDir, "package.json");
        try {
          const parsed: unknown = JSON.parse(fs.readFileSync(file, "utf-8"));
          if (!isJsonObject(parsed)) {
            return { install: "failed", message: "package.json must contain a JSON object." };
          }
          parsed.packageManager = `${pm}@${match[1]}`;
          fs.writeFileSync(file, `${JSON.stringify(parsed, null, 2)}\n`, "utf-8");
        } catch (error) {
          return {
            install: "failed",
            message: `Failed to update package.json packageManager field: ${error instanceof Error ? error.message : String(error)}`,
          };
        }
      }
    }
    if (pm === "pnpm") {
      fs.rmSync(path.join(targetDir, "package-lock.json"), { force: true });
      ensurePnpmWorkspaceConfig(targetDir, config);
    }
    if (!options.install) {
      return { install: "skipped" };
    }
    const useIgnoreScripts =
      options.ignoreScripts ??
      (options.trustTier === "untrusted" && !options.allowUnsafePostGenerate);
    const installArgs = useIgnoreScripts ? ["install", "--ignore-scripts"] : ["install"];
    const result = await runProcess(pm, installArgs, {
      cwd: targetDir,
      timeoutMs: 300_000,
      stdio: "inherit-stderr",
      trustTier: options.trustTier,
      allowExtraEnv: options.allowExtraEnv,
    });
    if (pm === "pnpm") {
      fs.rmSync(path.join(targetDir, "package-lock.json"), { force: true });
    }
    if (result.timedOut) {
      return { install: "failed", message: `${pm} install timed out.` };
    }
    if (result.spawnError) {
      return { install: "failed", message: `${pm}: ${result.spawnError.message}` };
    }
    return result.exitCode === 0
      ? { install: "ok" }
      : {
          install: "failed",
          message: result.stderr.trim() || `${pm} install exited with code ${result.exitCode}`,
        };
  },
  nextSteps(config: ScaffoldConfig, options: NextStepsOptions): NextSteps {
    const template = getTemplate(config.templateId);
    const devCommand = adaptRunCommand(
      template ? getTemplateDevCommand(template) : "npm run dev",
      options.packageManager,
    );
    return {
      commands: options.installed
        ? [devCommand]
        : [installCommand(options.packageManager), devCommand],
    };
  },
  readDependencies(projectDir: string): ProjectDependency[] {
    const file = path.join(projectDir, "package.json");
    if (!fs.existsSync(file)) return [];
    let parsed: unknown;
    try {
      parsed = JSON.parse(fs.readFileSync(file, "utf-8"));
    } catch {
      return [];
    }
    if (!isJsonObject(parsed)) return [];
    const deps: ProjectDependency[] = [];
    for (const field of ["dependencies", "devDependencies"] as const) {
      const section = parsed[field];
      if (!isJsonObject(section)) continue;
      for (const [pkg, range] of Object.entries(section)) {
        if (typeof range === "string") {
          deps.push({ package: pkg, field, range });
        }
      }
    }
    return deps;
  },
  dependencyStatus(projectDir: string) {
    const installed = fs.existsSync(path.join(projectDir, "node_modules"));
    return installed
      ? { ok: true, message: "node_modules present." }
      : { ok: false, message: "node_modules is missing.", fix: "pnpm install" };
  },
};
