import path from "node:path";

import { confirm } from "@clack/prompts";
import {
  buildScaffoldPlan,
  DEFAULT_TEMPLATE_ID,
  detectPackageManager,
  ExitCode,
  executeScaffoldPlan,
  getAllRecipeIds,
  getAllTemplateIds,
  getManifestAdapterForConfig,
  getRecipe,
  getTemplate,
  normalizeEcosystemRecipeAliases,
  PACKAGE_MANAGERS,
  type PackageManager,
  type PostGenerateResult,
  planIsReady,
  type RecipeConfig,
  resolveEcosystemRecipeAlias,
  type ScaffoldConfig,
  type ScaffoldPlan,
  ScaffoldValidationError,
  validateTemplate,
} from "@zealakit/core/internal";
import type { Command } from "commander";
import pc from "picocolors";

import { parsePackageManagerOption, parseRecipeList, unwrapPrompt } from "./cli-helpers.js";
import { loadConfigDefaults, loadSecurityPolicy } from "./config.js";
import {
  describeExternalNetworkSpecs,
  describeExternals,
  inspectExternalSpecs,
  loadExternalSpecs,
  splitRecipeList,
} from "./external.js";
import { emitJson, emitJsonError, jsonErrorCodeForExit } from "./json-output.js";
import type { CliOptions } from "./options.js";
import {
  failDiagnostic,
  printError,
  printInfo,
  printValidationErrors,
  printWarning,
} from "./output.js";
import { type GitResult, initGitRepository } from "./post-generate.js";
import { formatScaffoldPreview } from "./preview.js";
import { runInteractivePrompts } from "./prompts.js";
import { runStackCreate } from "./stack.js";
import { resolveOverwritePolicy } from "./target-dir.js";

type ResolvedCreateConfig = {
  config: ScaffoldConfig;
  /** True when the user answered prompts (so we may also ask about install/git). */
  interactive: boolean;
};

function appendDockerRecipeIfRequested(
  templateId: string,
  recipeIds: string[],
  dockerFlag: boolean | undefined,
): string[] {
  const ecosystem = getTemplate(templateId)?.ecosystem ?? "node";
  const normalized = normalizeEcosystemRecipeAliases(recipeIds, ecosystem);
  if (!dockerFlag) return normalized;
  const dockerRecipe = resolveEcosystemRecipeAlias("docker", ecosystem);
  return normalized.includes(dockerRecipe) ? normalized : [...normalized, dockerRecipe];
}

function hasRecipeCategory(recipe: RecipeConfig, category: string): boolean {
  return Array.isArray(recipe.category)
    ? recipe.category.includes(category as never)
    : recipe.category === category;
}

function validateAndAppendUiAndStylingFlags(
  recipeIds: string[],
  uiFlag: string | undefined,
  stylingFlag: string | undefined,
): { ok: true; recipeIds: string[] } | { ok: false; errors: string[] } {
  const errors: string[] = [];
  const next = [...recipeIds];
  const uiTrimmed = uiFlag?.trim();
  const stylingTrimmed = stylingFlag?.trim();

  let uiRecipe: RecipeConfig | undefined;
  if (uiTrimmed && uiTrimmed !== "none") {
    uiRecipe = getRecipe(uiTrimmed);
    if (!uiRecipe) {
      errors.push(`Unknown UI library recipe '${uiTrimmed}'.`);
    } else if (!hasRecipeCategory(uiRecipe, "ui") && uiRecipe.id !== "zealakit-headless-kit") {
      errors.push(
        `Flag --ui expects a UI library recipe, but '${uiTrimmed}' is in category '${Array.isArray(uiRecipe.category) ? uiRecipe.category.join(", ") : uiRecipe.category}'.`,
      );
    } else if (!next.includes(uiRecipe.id)) {
      next.push(uiRecipe.id);
    }
  }

  if (stylingTrimmed && stylingTrimmed !== "none") {
    const stylingRecipe = getRecipe(stylingTrimmed);
    if (!stylingRecipe) {
      errors.push(`Unknown styling system recipe '${stylingTrimmed}'.`);
    } else if (!hasRecipeCategory(stylingRecipe, "css")) {
      errors.push(
        `Flag --styling expects a styling system recipe, but '${stylingTrimmed}' is in category '${Array.isArray(stylingRecipe.category) ? stylingRecipe.category.join(", ") : stylingRecipe.category}'.`,
      );
    } else if (!next.includes(stylingRecipe.id)) {
      next.push(stylingRecipe.id);
    }
  } else if (stylingTrimmed === "none" && uiRecipe?.dependsOn?.length) {
    const cssDeps = uiRecipe.dependsOn.filter((depId) => {
      const dep = getRecipe(depId);
      return dep ? hasRecipeCategory(dep, "css") : false;
    });
    if (cssDeps.length > 0) {
      errors.push(
        `Flag --styling none conflicts with --ui ${uiRecipe.id}, which requires ${cssDeps.join(", ")}. Omit --styling or pass --styling ${cssDeps[0]}.`,
      );
    }
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }
  return { ok: true, recipeIds: next };
}

/**
 * Non-interactive when a project name is given together with `-w`, `--ui`, `--styling`, or `-y`;
 * otherwise prompts for whatever is missing (keeping `-t` if provided).
 */
export async function resolveScaffoldConfig(
  projectName: string | undefined,
  options: CliOptions,
): Promise<ResolvedCreateConfig | null> {
  if (options.yes && !projectName) {
    usageError(
      "Flag -y requires a project name.",
      "Run: zealakit create <project-name> -y …",
      options.json === true,
    );
  }

  const hasUiOrStyling = Boolean(options.ui?.trim() || options.styling?.trim());
  if (hasUiOrStyling && !projectName) {
    usageError(
      "Flags --ui and --styling require a project name.",
      "Run: zealakit create <project-name> -t <template> --ui <recipe> …",
      options.json === true,
    );
  }

  if (options.template) {
    const templateCheck = validateTemplate(options.template);
    if (!templateCheck.valid) {
      if (options.json) emitJsonError("validation", templateCheck.errors);
      else printValidationErrors(templateCheck.errors);
      process.exit(ExitCode.VALIDATION);
    }
  }

  const recipesFlag = options.with?.trim();
  if (
    projectName &&
    (recipesFlag || hasUiOrStyling || options.yes || options.dryRun || options.docker)
  ) {
    const templateId = options.template ?? DEFAULT_TEMPLATE_ID;
    const uiStylingResult = validateAndAppendUiAndStylingFlags(
      parseRecipeList(recipesFlag ?? ""),
      options.ui,
      options.styling,
    );
    if (!uiStylingResult.ok) {
      if (options.json) emitJsonError("validation", uiStylingResult.errors);
      else printValidationErrors(uiStylingResult.errors);
      process.exit(ExitCode.VALIDATION);
    }
    return {
      interactive: false,
      config: {
        projectName,
        templateId,
        recipeIds: appendDockerRecipeIfRequested(
          templateId,
          uiStylingResult.recipeIds,
          options.docker,
        ),
      },
    };
  }

  const prompted = await runInteractivePrompts({
    projectName,
    templateId: options.template,
  });
  if (!prompted) {
    return null;
  }
  return {
    interactive: true,
    config: {
      ...prompted,
      recipeIds: appendDockerRecipeIfRequested(
        prompted.templateId,
        prompted.recipeIds,
        options.docker,
      ),
    },
  };
}

type PostGenerateSummary = {
  packageManager: PackageManager;
  install: PostGenerateResult["install"];
  git: GitResult["git"];
  warnings: string[];
};

function formatSafeShellCd(relativePath: string): string {
  const safePath =
    relativePath.startsWith("~") || relativePath.startsWith("-")
      ? `./${relativePath}`
      : relativePath;
  return /^[A-Za-z0-9_./-]+$/.test(safePath)
    ? `cd ${safePath}`
    : `cd '${safePath.replaceAll("'", "'\\''")}'`;
}

function nextStepLines(
  plan: ScaffoldPlan,
  targetDir: string,
  post: PostGenerateSummary,
): { commands: string[]; tip?: string } {
  const relativePath = path.relative(process.cwd(), targetDir) || plan.config.projectName;
  const steps = getManifestAdapterForConfig(plan.config).nextSteps(plan.config, {
    packageManager: post.packageManager,
    installed: post.install === "ok",
  });
  return { commands: [formatSafeShellCd(relativePath), ...steps.commands], tip: steps.tip };
}

function printSuccess(plan: ScaffoldPlan, targetDir: string, post: PostGenerateSummary): void {
  const config = plan.config;
  const steps = nextStepLines(plan, targetDir, post);

  printInfo("");
  printInfo(`${pc.green("✔")} Project ${pc.cyan(config.projectName)} created successfully!`);
  if (plan.warnings.length > 0 || post.warnings.length > 0) {
    printInfo("");
  }
  for (const warning of plan.warnings) {
    printWarning(`⚠ ${warning}`);
  }
  for (const warning of post.warnings) {
    printWarning(`⚠ ${warning}`);
  }
  printInfo("");
  printInfo(pc.bold("Next steps:"));
  const [cd, ...rest] = steps.commands;
  printInfo(`  ${pc.cyan("cd")} ${(cd ?? "").replace(/^cd /, "")}`);
  for (const command of rest) {
    printInfo(`  ${pc.cyan(command)}`);
  }
  if (steps.tip) {
    printInfo(pc.dim(`  Tip: ${steps.tip}`));
  }
  printInfo("");
}

function formatSimpleInternal(message: string): string {
  return message.startsWith("✖") ? message : `✖ Error: ${message}`;
}

/**
 * Map a thrown create/scaffold error to the documented CLI exit codes.
 * Validation errors keep their identity from `@zealakit/core`; filesystem,
 * commit, and programming failures stay internal.
 */
export function exitCodeForError(error: unknown): ExitCode {
  return error instanceof ScaffoldValidationError ? ExitCode.VALIDATION : ExitCode.INTERNAL;
}

function usageError(reason: string, resolution: string, json = false): never {
  if (json) {
    emitJsonError("usage", [reason]);
    process.exit(ExitCode.USAGE);
  }
  return failDiagnostic({ title: "Invalid usage", reason, resolution }, ExitCode.USAGE);
}

function assertJsonUsage(projectName: string | undefined, options: CliOptions): void {
  const hasUiOrStyling = Boolean(options.ui?.trim() || options.styling?.trim());
  if (
    !projectName ||
    !(
      options.yes ||
      options.with ||
      hasUiOrStyling ||
      options.dryRun ||
      options.docker ||
      options.stack !== undefined
    )
  ) {
    usageError(
      "Flag --json is non-interactive: it needs a project name plus -y, -w, --ui, --styling, --dry-run, or --stack.",
      "Run: zealakit create <project-name> -t <template> -w <recipes> --json",
      true,
    );
  }
}

/** Fold config `defaults` under explicit flags (flags win). */
function applyConfigDefaults(base: CliOptions): CliOptions {
  const json = base.json === true;
  // Never trust project CWD install/git silently.
  try {
    const defaults = loadConfigDefaults(process.cwd(), process.env, base.config, {
      allowCwdInstall: false,
    });
    return {
      ...base,
      pm: base.pm ?? defaults.packageManager,
      install: base.install ?? defaults.install,
      git: base.git ?? defaults.git,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (json) emitJsonError("validation", [message]);
    else printValidationErrors([message]);
    process.exit(ExitCode.VALIDATION);
  }
}

async function askYesNo(message: string, initialValue = true): Promise<boolean> {
  const answer = unwrapPrompt(await confirm({ message, initialValue }));
  if (answer === null) {
    process.exit(ExitCode.OK);
  }
  return answer;
}

type CreateResult =
  | { kind: "cancelled" }
  | { kind: "dry-run"; plan: ScaffoldPlan }
  | { kind: "failed"; code: ExitCode; messages: string[] }
  | {
      kind: "created";
      plan: ScaffoldPlan;
      targetDir: string;
      post: PostGenerateSummary;
    };

function failed(code: ExitCode, messages: string[]): CreateResult {
  return { kind: "failed", code, messages };
}

/** Runs the create flow and reports what happened (no `process.exit` inside). */
async function runCreate(
  projectName: string | undefined,
  options: CliOptions,
): Promise<CreateResult> {
  const resolved = await resolveScaffoldConfig(projectName, options);
  if (!resolved) {
    return { kind: "cancelled" };
  }

  if (options.dryRun && !resolved.config.projectName) {
    usageError(
      "Flag --dry-run requires a project name.",
      "Run: zealakit create <project-name> --dry-run …",
      options.json === true,
    );
  }

  const detectedPm = process.env.npm_config_user_agent
    ? detectPackageManager(process.env.npm_config_user_agent)
    : undefined;
  const packageManager =
    parsePackageManagerOption(options.pm, Boolean(options.json)) ??
    (detectedPm && detectedPm !== "npm" ? detectedPm : "pnpm");

  // External recipes (`./dir`, `github:owner/repo/path#ref`) are inspected offline first.
  // Any uncached GitHub fetch requires `--trust-external` or interactive confirmation BEFORE network/tar.
  const split = splitRecipeList(resolved.config.recipeIds);
  let externals: RecipeConfig[] = [];
  const networkTrustedSpecs = new Set<string>();
  if (split.external.length > 0) {
    const inspected = inspectExternalSpecs(split.external, process.cwd());
    const invalidSpecs = inspected.filter((item) => item.kind === "invalid");
    if (invalidSpecs.length > 0) {
      const errors = invalidSpecs.map((item) => `${item.spec}: ${item.error}`);
      if (!options.json) printValidationErrors(errors);
      return failed(ExitCode.VALIDATION, errors);
    }
    const needsNetwork = inspected.some((item) => item.requiresNetwork);
    let allowNetwork = options.trustExternal === true;
    if (needsNetwork && !allowNetwork) {
      if (options.dryRun || options.yes || options.json || !process.stdin.isTTY) {
        const message =
          "External GitHub recipes require network download: pass --trust-external to fetch and apply them non-interactively.";
        if (!options.json) printValidationErrors([message]);
        return failed(ExitCode.USAGE, [message]);
      }
      printInfo(describeExternalNetworkSpecs(inspected));
      if (!(await askYesNo("Fetch and apply these uncached external GitHub recipes?", false))) {
        printInfo("Cancelled; no network calls were made and no files were changed.");
        return { kind: "cancelled" };
      }
      allowNetwork = true;
      for (const item of inspected) {
        if (item.requiresNetwork) networkTrustedSpecs.add(item.spec);
      }
    }

    const loaded = await loadExternalSpecs(split.external, process.cwd(), {
      allowNetwork,
      allowUnsafeRecipe: options.allowUnsafeRecipe === true,
      explicitConfig: options.config,
    });
    if (loaded.errors.length > 0) {
      if (!options.json) printValidationErrors(loaded.errors);
      return failed(ExitCode.VALIDATION, loaded.errors);
    }
    externals = loaded.recipes;
    resolved.config = {
      ...resolved.config,
      recipeIds: [...split.builtin, ...externals.map((recipe) => recipe.id)],
    };
  }

  // One plan: defaults, id validation, dependency resolution and config
  // validation happen here, and the same plan is previewed or executed.
  const plan = buildScaffoldPlan({ ...resolved.config, packageManager }, process.cwd(), {
    requestedRecipeIds: resolved.config.recipeIds,
    manifest: options.manifest !== false,
    inPlace: options.inPlace === true,
  });

  for (const recipe of externals) {
    plan.warnings.push(
      `External recipe '${recipe.id}' from ${recipe.external?.source ?? "?"}${recipe.external?.sha ? ` @ ${recipe.external.sha}` : ""} (data only).`,
    );
  }

  if (options.dryRun) {
    return { kind: "dry-run", plan };
  }

  if (!planIsReady(plan)) {
    if (!options.json) printValidationErrors(plan.blockers);
    return failed(ExitCode.VALIDATION, plan.blockers);
  }

  const needsExternalConfirm = externals.filter(
    (recipe) => !recipe.external?.source || !networkTrustedSpecs.has(recipe.external.source),
  );
  if (needsExternalConfirm.length > 0 && options.trustExternal !== true) {
    // Never apply untrusted recipes silently: a person must confirm, or opt in with a flag.
    if (options.yes || !process.stdin.isTTY) {
      const message =
        "External recipes need confirmation: pass --trust-external to apply them non-interactively.";
      if (!options.json) printValidationErrors([message]);
      return failed(ExitCode.USAGE, [message]);
    }
    printInfo(describeExternals(needsExternalConfirm));
    if (!(await askYesNo("Apply these external recipes?", false))) {
      printInfo("Cancelled; no files were changed.");
      return { kind: "cancelled" };
    }
  }

  const overwrite = await resolveOverwritePolicy(plan.config.projectName, process.cwd(), options);
  if (!overwrite.result.valid) {
    if (!options.json) printValidationErrors(overwrite.result.errors);
    return failed(ExitCode.VALIDATION, overwrite.result.errors);
  }

  // Ask only when the user answered prompts; scripted runs default to "no".
  const install =
    options.install ?? (resolved.interactive ? await askYesNo("Install dependencies?") : false);
  const useGit =
    options.git ?? (resolved.interactive ? await askYesNo("Initialize a git repository?") : false);

  const targetDir = await executeScaffoldPlan(plan, { overwrite: overwrite.policy });

  // The project is committed on disk: nothing below may fail the scaffold.
  const warnings: string[] = [];
  let installResult: PostGenerateResult = { install: "skipped" };
  const adapter = getManifestAdapterForConfig(plan.config);
  if (adapter.postGenerate) {
    try {
      const secPolicy = loadSecurityPolicy(targetDir);
      installResult = await adapter.postGenerate(targetDir, plan.config, {
        packageManager,
        install,
        ignoreScripts: externals.length > 0 && options.allowUnsafeRecipe !== true,
        trustTier: externals.length > 0 ? "untrusted" : "trusted",
        allowUnsafePostGenerate: options.allowUnsafeRecipe === true,
        allowExtraEnv: secPolicy.allowEnvForExternal,
      });
    } catch (error) {
      installResult = {
        install: "failed",
        message: error instanceof Error ? error.message : String(error),
      };
    }
  }
  if (installResult.install === "failed") {
    warnings.push(
      `Install failed (${installResult.message ?? "unknown error"}). The project was created; run the install command below to retry.`,
    );
  }

  let gitResult: GitResult = { git: "skipped" };
  if (useGit) {
    gitResult = initGitRepository(targetDir);
    if (gitResult.git !== "ok") {
      warnings.push(`git: ${gitResult.message ?? gitResult.git}`);
    }
  }

  return {
    kind: "created",
    plan,
    targetDir,
    post: {
      packageManager,
      install: installResult.install,
      git: gitResult.git,
      warnings,
    },
  };
}

/** Shared create / root-scaffold action. */
export async function runCreateAction(
  projectName: string | undefined,
  rawOptions: CliOptions,
): Promise<void> {
  const json = rawOptions.json === true;
  if (json) {
    assertJsonUsage(projectName, rawOptions);
  }

  if (rawOptions.stack !== undefined && rawOptions.template) {
    usageError(
      "Flag --stack cannot be combined with -t/--template.",
      "Pass template ids inside --stack (for example --stack web=vite-react,api=hono).",
      json,
    );
  }
  if (rawOptions.stack !== undefined && (rawOptions.ui?.trim() || rawOptions.styling?.trim())) {
    usageError(
      "Flags --ui and --styling cannot be combined with --stack.",
      "Pass per-app recipes inside --stack or scaffold a single app with -t <template>.",
      json,
    );
  }
  if (rawOptions.mode !== undefined && rawOptions.stack === undefined) {
    usageError(
      "Flag --mode requires --stack.",
      "Run: zealakit create <name> --stack web=next,api=hono --mode polyrepo -y",
      json,
    );
  }
  if (rawOptions.turbo && rawOptions.stack === undefined) {
    usageError(
      "Flag --turbo requires --stack.",
      "Run: zealakit create <name> --stack web=vite-react,api=hono --turbo -y",
      json,
    );
  }

  const defaultedOptions = applyConfigDefaults(rawOptions);
  const normalizedInPlace = Boolean(defaultedOptions.inPlace || defaultedOptions.here);
  // JSON mode never prompts: a non-empty target is refused unless --force.
  const options: CliOptions = json
    ? { ...defaultedOptions, inPlace: normalizedInPlace, yes: true }
    : { ...defaultedOptions, inPlace: normalizedInPlace };

  if (rawOptions.stack !== undefined) {
    await runStackCreate(projectName, options);
    return;
  }

  let result: CreateResult;
  try {
    result = await runCreate(projectName, options);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (!json) {
      if (error instanceof ScaffoldValidationError) {
        // Validation messages are already actionable; keep them verbatim.
        printError(message);
      } else {
        printError(message.includes("\n") ? message : formatSimpleInternal(message));
      }
    }
    result = failed(exitCodeForError(error), [message]);
  }

  let code: ExitCode = ExitCode.OK;
  switch (result.kind) {
    case "cancelled":
      break;
    case "failed":
      code = result.code;
      if (json) {
        emitJsonError(jsonErrorCodeForExit(code), result.messages);
      }
      break;
    case "dry-run": {
      code = planIsReady(result.plan) ? ExitCode.OK : ExitCode.VALIDATION;
      if (json) {
        emitJson({ ok: code === ExitCode.OK, ...result.plan });
      } else {
        printInfo(formatScaffoldPreview(result.plan));
      }
      break;
    }
    case "created": {
      const { plan, targetDir, post } = result;
      if (json) {
        emitJson({
          ok: true,
          outputDirectory: targetDir,
          template: plan.config.templateId,
          recipes: plan.config.recipeIds,
          requestedRecipes: plan.selectedIds,
          files: plan.files.length,
          warnings: [...plan.warnings, ...post.warnings],
          postGenerate: {
            packageManager:
              getTemplate(plan.config.templateId)?.ecosystem === "go"
                ? "go"
                : getTemplate(plan.config.templateId)?.ecosystem === "python"
                  ? "uv"
                  : getTemplate(plan.config.templateId)?.ecosystem === "rust"
                    ? "cargo"
                    : getTemplate(plan.config.templateId)?.ecosystem === "godot"
                      ? null
                      : post.packageManager,
            install: post.install,
            git: post.git,
          },
          nextSteps: nextStepLines(plan, targetDir, post).commands,
        });
      } else {
        printSuccess(plan, targetDir, post);
      }
      break;
    }
  }

  process.exit(code);
}

/** Attach shared create options to a Commander command. */
export function attachCreateOptions(command: Command): Command {
  return command
    .argument("[project-name]", "Project name (npm naming rules)")
    .option(
      "-t, --template <template>",
      `Choose a base template yourself (default: ${DEFAULT_TEMPLATE_ID}). Available: ${getAllTemplateIds().join(", ")}`,
    )
    .option(
      "-w, --with <recipes>",
      `Recipes to apply, comma-separated (e.g. oxc). Available: ${getAllRecipeIds().join(", ")}`,
    )
    .option("--ui <recipe>", "UI library recipe id (or none)")
    .option("--styling <recipe>", "Styling system recipe id (or none)")
    .option("-y, --yes", "Non-interactive: never prompt; refuses a non-empty target")
    .option("--force", "Overwrite a non-empty target directory without asking")
    .option(
      "--in-place, --here",
      "Scaffold directly into the current directory instead of creating <project-name>/",
    )
    .option("--dry-run", "Resolve and validate without writing files")
    .option(
      "--pm <manager>",
      `Package manager for install and next steps: ${PACKAGE_MANAGERS.join(", ")} (default: detected)`,
    )
    .option("--install", "Install dependencies after generating (go mod tidy for Go)")
    .option("--no-install", "Do not install dependencies")
    .option("--git", "Run git init and make an initial commit")
    .option("--no-git", "Do not initialize a git repository")
    .option("--no-manifest", "Do not write zealakit.json into the project")
    .option(
      "--config <file>",
      "Config file with `defaults` (highest precedence over project/user config)",
    )
    .option(
      "--stack <members>",
      "Create a workspace of several apps, e.g. web=next,api=hono (recipes: -w web:mui,api:prisma)",
    )
    .option("--mode <mode>", "Multi-app topology for --stack: monorepo (default) or polyrepo")
    .option("--turbo", "Include Turborepo (turbo.json) in a monorepo --stack")
    .option(
      "--trust-external",
      "Apply external (path or github:) recipes without asking; required with -y or --json",
    )
    .option(
      "--allow-unsafe-recipe",
      "Allow unsafe external recipe files, manifest transforms, and install lifecycle scripts",
    )
    .option(
      "--docker",
      "Include multi-stage Dockerfile and .dockerignore (plus compose.yaml when backing services exist)",
    );
}
