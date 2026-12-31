import fs from "node:fs";
import os from "node:os";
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

function parseYamlPatternToken(raw: string): string | undefined {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.startsWith("#")) return undefined;
  if (trimmed.startsWith('"') || trimmed.startsWith("'")) {
    const quote = trimmed.startsWith('"') ? '"' : "'";
    const endIdx = trimmed.indexOf(quote, 1);
    return endIdx > 1 ? trimmed.slice(1, endIdx) : undefined;
  }
  const commentIdx = trimmed.indexOf(" #");
  return (commentIdx >= 0 ? trimmed.slice(0, commentIdx) : trimmed).trim() || undefined;
}

function globMatchesRelativePath(rawPattern: string, rel: string): boolean {
  const normalized = rawPattern.replace(/^\.\//, "").replace(/\/+$/, "");
  if (!normalized || normalized === ".") return rel === "";
  let regexSource = "^";
  for (let i = 0; i < normalized.length; i += 1) {
    const ch = normalized[i]!;
    if (ch === "*") {
      if (normalized[i + 1] === "*") {
        i += 1;
        if (normalized[i + 1] === "/") {
          i += 1;
          regexSource += "(?:.*/)?";
        } else {
          regexSource += ".*";
        }
      } else {
        regexSource += "[^/]*";
      }
    } else if (/[.+?^${}()|[\]\\]/.test(ch)) {
      regexSource += `\\${ch}`;
    } else {
      regexSource += ch;
    }
  }
  regexSource += "$";
  return new RegExp(regexSource).test(rel);
}

function workspaceIncludesDir(workspaceFile: string, targetDir: string): boolean {
  const workspaceRoot = path.dirname(workspaceFile);
  const rel = path.relative(workspaceRoot, path.resolve(targetDir)).split(path.sep).join("/");
  if (!rel || rel.startsWith("..")) return false;
  try {
    const raw = fs.readFileSync(workspaceFile, "utf-8");
    const lines = raw.split(/\r?\n/);
    const patterns: string[] = [];
    let inPackages = false;
    for (const line of lines) {
      if (!inPackages) {
        const inlineMatch = /^packages\s*:\s*\[([^\]]*)\]/.exec(line);
        if (inlineMatch?.[1] !== undefined) {
          for (const item of inlineMatch[1].split(",")) {
            const token = parseYamlPatternToken(item);
            if (token) patterns.push(token);
          }
          break;
        }
        if (/^packages\s*:/.test(line)) {
          inPackages = true;
        }
        continue;
      }
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      if (/^\S/.test(line) && !/^-(\s|$)/.test(line)) break;
      const itemMatch = /^\s*-\s*(.+)$/.exec(line);
      const token = itemMatch?.[1] ? parseYamlPatternToken(itemMatch[1]) : undefined;
      if (token) patterns.push(token);
    }

    let matched = false;
    for (const pattern of patterns) {
      if (pattern.startsWith("!")) {
        if (globMatchesRelativePath(pattern.slice(1), rel)) matched = false;
      } else if (globMatchesRelativePath(pattern, rel)) {
        matched = true;
      }
    }
    return matched;
  } catch {
    return false;
  }
}

function hasAncestorPnpmWorkspace(dir: string): boolean {
  let current = path.dirname(path.resolve(dir));
  while (true) {
    const workspaceFile = path.join(current, "pnpm-workspace.yaml");
    if (fs.existsSync(workspaceFile) && workspaceIncludesDir(workspaceFile, dir)) {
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
        cwd: os.tmpdir(),
        timeoutMs: 15_000,
        trustTier: "untrusted",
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
          const st = fs.lstatSync(file);
          if (st.isSymbolicLink() || !st.isFile()) {
            return { install: "failed", message: "package.json must be a regular file." };
          }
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
    let parsed: unknown;
    try {
      const st = fs.lstatSync(file);
      if (st.isSymbolicLink() || !st.isFile()) return [];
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
