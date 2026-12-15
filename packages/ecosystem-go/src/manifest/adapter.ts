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
  resolveStagingPath,
  runProcess,
  type ScaffoldConfig,
  type ValidationResult,
} from "@zealakit/core/ecosystem";

import { mergeGoModRequires, readGoModRequires } from "../registry/recipes/shared.js";
import { validateGoOutput } from "../validation/output.js";
import { isValidGoProjectName } from "../validation/project-name.js";

export function modulePathForProject(projectName: string): string {
  return (projectName.split("/")[0] ?? "").includes(".")
    ? projectName
    : `example.com/${projectName}`;
}

/** Read the `module` path from go.mod contents. */
export function readGoModulePath(goMod: string): string | undefined {
  for (const raw of goMod.split(/\r?\n/)) {
    const line = raw.replace(/\/\/.*$/, "").trim();
    const match = /^module\s+(?:"([^"]+)"|(\S+))$/.exec(line);
    if (match) return match[1] ?? match[2];
  }
  return undefined;
}

function rewriteGoSources(targetDir: string, fromModule: string, toModule: string): void {
  const stack = [targetDir];
  while (stack.length > 0) {
    const dir = stack.pop();
    if (!dir) continue;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === "vendor" || entry.name === ".git") continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        stack.push(full);
        continue;
      }
      if (!entry.isFile()) continue;
      if (
        !entry.name.endsWith(".go") &&
        !entry.name.endsWith(".proto") &&
        entry.name !== "go.mod"
      ) {
        continue;
      }
      const original = fs.readFileSync(full, "utf-8");
      const GO_MODULE_PLACEHOLDER = "example.com/zealakit/GO_MODULE_PLACEHOLDER";
      const hasOld = fromModule !== toModule && original.includes(fromModule);
      const hasPlaceholder = original.includes(GO_MODULE_PLACEHOLDER);
      if (!hasOld && !hasPlaceholder) continue;
      const updated = (hasOld ? original.split(fromModule).join(toModule) : original)
        .split(GO_MODULE_PLACEHOLDER)
        .join(toModule);
      fs.writeFileSync(full, updated, "utf-8");
    }
  }
}

function applyGoModuleRewrite(targetDir: string, projectName: string): void {
  const goModPath = resolveStagingPath(targetDir, "go.mod");
  if (!fs.existsSync(goModPath)) {
    throw new Error(`go.mod not found in template at ${targetDir}`);
  }
  assertStagingRealPath(targetDir, goModPath);

  const goMod = fs.readFileSync(goModPath, "utf-8");
  const fromModule = readGoModulePath(goMod);
  if (!fromModule) {
    throw new Error("go.mod is missing a module declaration.");
  }

  const modulePath = modulePathForProject(projectName);
  rewriteGoSources(targetDir, fromModule, modulePath);

  const rewritten = fs.readFileSync(goModPath, "utf-8");
  if (!readGoModulePath(rewritten)) {
    throw new Error("go.mod is missing a module declaration after rewrite.");
  }
}

export const goManifestAdapter: ManifestAdapter = {
  planMerges(config: ScaffoldConfig): PackagePlan {
    const dependencies: Record<string, string> = {};
    const owners = new Map<string, { recipeId: string; value: string }>();
    const conflicts: ManifestFieldConflict[] = [];

    for (const recipeId of config.recipeIds) {
      const manifest = getRecipe(recipeId)?.manifest;
      if (manifest?.ecosystem !== "go") continue;
      for (const [mod, version] of Object.entries(manifest.goModules)) {
        const existing = owners.get(mod);
        if (existing && existing.value !== version) {
          conflicts.push({
            field: "dependencies",
            key: mod,
            left: existing,
            right: { recipeId, value: version },
          });
          continue;
        }
        owners.set(mod, { recipeId, value: version });
        dependencies[mod] = version;
      }
    }

    return {
      ...emptyPackagePlan(),
      dependencies,
      addedDependencies: Object.keys(dependencies).sort(),
      conflicts,
    };
  },
  applyMerges(targetDir: string, config: ScaffoldConfig): void {
    applyGoModuleRewrite(targetDir, config.projectName);
  },
  validateProjectName(name: string): ValidationResult {
    if (!name.trim()) {
      return { valid: false, errors: ["Project name cannot be empty."] };
    }
    if (!isValidGoProjectName(name)) {
      return {
        valid: false,
        errors: [
          `Project name "${name}" is invalid. Use a lowercase directory/module segment (letters, digits, hyphens, underscores, dots, and optional path segments).`,
        ],
      };
    }
    return { valid: true, errors: [] };
  },
  validateOutput(targetDir: string, config: ScaffoldConfig): string[] {
    return validateGoOutput(targetDir, config);
  },
  async postGenerate(
    targetDir: string,
    _config: ScaffoldConfig,
    options: PostGenerateOptions,
  ): Promise<PostGenerateResult> {
    if (!options.install) {
      return { install: "skipped" };
    }
    if (options.trustTier === "untrusted" && !options.allowUnsafePostGenerate) {
      return {
        install: "skipped",
        message:
          "Skipped automatic `go mod tidy` while an external recipe is active. Review go.mod and run `go mod tidy` manually.",
      };
    }
    const result = await runProcess("go", ["mod", "tidy"], {
      cwd: targetDir,
      timeoutMs: 180_000,
      stdio: "inherit-stderr",
      trustTier: options.trustTier,
      allowExtraEnv: options.allowExtraEnv,
    });
    if (result.timedOut) {
      return {
        install: "failed",
        message: "go mod tidy timed out after 180s.",
      };
    }
    if (result.spawnError) {
      return {
        install: "failed",
        message: `go toolchain not found (${result.spawnError.message})`,
      };
    }
    if (result.exitCode === 0) {
      return { install: "ok" };
    }
    return {
      install: "failed",
      message: result.stderr.trim() || `go mod tidy exited with code ${result.exitCode}`,
    };
  },
  nextSteps(config: ScaffoldConfig, options: NextStepsOptions): NextSteps {
    const template = getTemplate(config.templateId);
    const devCommand = template ? getTemplateDevCommand(template) : "go run .";
    return {
      commands: options.installed ? [devCommand] : ["go mod tidy", devCommand],
      tip: "Run `zealakit doctor` if the Go toolchain is missing.",
    };
  },
  mergeProjectFile(relativePath, { current, before, after }) {
    if (relativePath !== "go.mod") return undefined;
    const wasReqs = readGoModRequires(before.toString("utf-8"));
    const nowReqs = readGoModRequires(after.toString("utf-8"));
    const added: Record<string, string> = Object.create(null) as Record<string, string>;
    for (const [mod, info] of Object.entries(nowReqs)) {
      if (info.indirect) continue;
      const prev = wasReqs[mod];
      if (!prev || prev.indirect || prev.version !== info.version) {
        added[mod] = info.version;
      }
    }
    const merged = mergeGoModRequires(current.toString("utf-8"), added);
    return {
      content: Buffer.from(merged, "utf-8"),
      changed: {
        dependencies: Object.keys(added),
        devDependencies: [],
        scripts: [],
      },
    };
  },
  readDependencies(projectDir: string): ProjectDependency[] {
    const file = path.join(projectDir, "go.mod");
    if (!fs.existsSync(file)) return [];
    let raw: string;
    try {
      raw = fs.readFileSync(file, "utf-8");
    } catch {
      return [];
    }
    const deps: ProjectDependency[] = [];
    let inBlock = false;
    for (const lineRaw of raw.split(/\r?\n/)) {
      const line = lineRaw.replace(/\/\/.*$/, "").trim();
      if (/^require\s*\($/.test(line)) {
        inBlock = true;
        continue;
      }
      if (inBlock && line === ")") {
        inBlock = false;
        continue;
      }
      const single = /^require\s+(\S+)\s+(v\S+)$/.exec(line);
      const block = inBlock ? /^(\S+)\s+(v\S+)$/.exec(line) : null;
      const match = single ?? block;
      if (match?.[1] && match[2]) {
        deps.push({ package: match[1], field: "go.mod", range: match[2] });
      }
    }
    return deps;
  },
  dependencyStatus(projectDir: string) {
    const installed = fs.existsSync(path.join(projectDir, "go.sum"));
    return installed
      ? { ok: true, message: "go.sum present." }
      : { ok: false, message: "go.sum is missing.", fix: "go mod tidy" };
  },
};
