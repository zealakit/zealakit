import fs from "node:fs";
import path from "node:path";

import { confirm } from "@clack/prompts";
import {
  type AddPlan,
  applyAddPlan,
  detectPackageManager,
  ExitCode,
  getManifestAdapterForConfig,
  normalizeEcosystemRecipeAliases,
  PACKAGE_MANAGERS,
  type PackageManager,
  planAddRecipes,
  readProjectManifest,
  readStackManifest,
  stackMemberDir,
  validateRecipeIds,
} from "@zealakit/core/internal";
import type { Command } from "commander";
import pc from "picocolors";

import { gitWorktreeState, parsePackageManagerOption, unwrapPrompt } from "./cli-helpers.js";
import { loadSecurityPolicy } from "./config.js";
import {
  describeExternalNetworkSpecs,
  describeExternals,
  inspectExternalSpecs,
  inspectProjectExternals,
  loadExternalSpecs,
  loadProjectExternals,
  splitRecipeList,
} from "./external.js";
import { emitJson, emitJsonError, jsonErrorCodeForExit } from "./json-output.js";
import { printError, printInfo, printValidationErrors, printWarning } from "./output.js";

export type AddOptions = {
  cwd?: string;
  dryRun?: boolean;
  yes?: boolean;
  force?: boolean;
  overwriteFiles?: boolean;
  install?: boolean;
  pm?: string;
  json?: boolean;
  trustExternal?: boolean;
  allowUnsafeRecipe?: boolean;
  /** Stack member to add to (workspace projects). */
  app?: string;
};

const LOCKFILES: Array<[string, PackageManager]> = [
  ["pnpm-lock.yaml", "pnpm"],
  ["yarn.lock", "yarn"],
  ["bun.lock", "bun"],
  ["bun.lockb", "bun"],
  ["package-lock.json", "npm"],
];

function projectPackageManager(
  dir: string,
  flag: string | undefined,
  json = false,
): PackageManager {
  const parsed = parsePackageManagerOption(flag, json);
  if (parsed) return parsed;
  for (const [file, pm] of LOCKFILES) {
    if (fs.existsSync(path.join(dir, file))) return pm;
  }
  return detectPackageManager(process.env.npm_config_user_agent);
}

function colorDiff(diff: string): string {
  return diff
    .split("\n")
    .map((line) =>
      line.startsWith("+") && !line.startsWith("+++")
        ? pc.green(line)
        : line.startsWith("-") && !line.startsWith("---")
          ? pc.red(line)
          : line.startsWith("@@")
            ? pc.cyan(line)
            : line,
    )
    .join("\n");
}

function formatPreview(plan: AddPlan): string {
  const lines: string[] = [pc.bold("Zealakit — Add Preview"), ""];
  lines.push(`Project  ${plan.projectDir}`, `Template ${plan.manifest?.template ?? "(unknown)"}`);
  lines.push(`Adding   ${plan.added.join(", ")}`);
  if (plan.autoInjected.length > 0) lines.push(`Also     ${plan.autoInjected.join(", ")} (auto)`);
  if (plan.alreadyApplied.length > 0)
    lines.push(`Skipping ${plan.alreadyApplied.join(", ")} (already applied)`);
  lines.push("");

  const created = plan.changes.filter((c) => c.kind === "create");
  const modified = plan.changes.filter((c) => c.kind === "modify");
  const conflicts = plan.changes.filter((c) => c.kind === "conflict");
  if (created.length > 0) {
    lines.push(pc.bold(`Create (${created.length})`));
    for (const change of created) lines.push(`  + ${change.path}`);
    lines.push("");
  }
  if (modified.length > 0) {
    lines.push(pc.bold(`Modify (${modified.length})`));
    for (const change of modified) {
      lines.push(`  ~ ${change.path}`);
      if (change.diff) lines.push(colorDiff(change.diff).replace(/^/gm, "    ").trimEnd());
    }
    lines.push("");
  }
  const pkg = plan.packageChanges;
  const pkgParts = [
    pkg.dependencies.length
      ? `${pkg.dependencies.length} dependencies (${pkg.dependencies.join(", ")})`
      : "",
    pkg.devDependencies.length
      ? `${pkg.devDependencies.length} devDependencies (${pkg.devDependencies.join(", ")})`
      : "",
    pkg.scripts.length ? `scripts: ${pkg.scripts.join(", ")}` : "",
  ].filter(Boolean);
  if (pkgParts.length > 0) {
    lines.push(pc.bold("package.json"), ...pkgParts.map((part) => `  + ${part}`), "");
  }
  if (conflicts.length > 0) {
    lines.push(pc.yellow(pc.bold(`Needs your attention (${conflicts.length}) — kept as is`)));
    for (const change of conflicts) {
      lines.push(`  ! ${change.path}`, `    ${change.note ?? ""}`);
      if (change.diff) lines.push(colorDiff(change.diff).replace(/^/gm, "    ").trimEnd());
    }
    lines.push("");
  }
  if (plan.changes.length === 0) lines.push("No file changes needed.", "");
  for (const warning of plan.warnings) lines.push(pc.yellow(`⚠ ${warning}`));
  return lines.join("\n");
}

function jsonPlan(plan: AddPlan) {
  return {
    template: plan.manifest?.template,
    added: plan.added,
    autoInjected: plan.autoInjected,
    alreadyApplied: plan.alreadyApplied,
    changes: plan.changes.map((change) => ({
      path: change.path,
      kind: change.kind,
      diff: change.diff,
      note: change.note,
    })),
    packageChanges: plan.packageChanges,
    warnings: plan.warnings,
  };
}

async function ask(message: string, initialValue = true): Promise<boolean> {
  const answer = unwrapPrompt(await confirm({ message, initialValue }));
  if (answer === null) process.exit(ExitCode.OK);
  return answer;
}

export async function runAdd(recipeIds: string[], options: AddOptions): Promise<void> {
  const json = options.json === true;
  let dir = path.resolve(options.cwd ?? process.cwd());
  function fail(code: ExitCode, messages: string[]): never {
    if (json) {
      emitJsonError(jsonErrorCodeForExit(code), messages);
    } else if (code === ExitCode.INTERNAL) {
      for (const message of messages) printError(message);
    } else {
      printValidationErrors(messages);
    }
    process.exit(code);
  }

  // A stack root only indexes its apps: recipes are added to one member project.
  const stackRootDir = dir;
  const stack = readStackManifest(dir);
  if (stack && !stack.ok) {
    fail(ExitCode.VALIDATION, stack.errors);
  }
  if (stack?.ok) {
    const member = options.app ? stackMemberDir(dir, stack.manifest, options.app) : undefined;
    if (!member) {
      fail(ExitCode.USAGE, [
        `This is a stack workspace; choose an app with --app <name> (${Object.keys(stack.manifest.stack).join(", ")}).`,
      ]);
    } else {
      dir = member;
    }
  } else if (options.app) {
    fail(ExitCode.USAGE, [
      "--app only applies to stack workspaces (a root zealakit.json with schemaVersion 2).",
    ]);
  }

  const split = splitRecipeList([...new Set(recipeIds)]);
  const projectInspected = inspectProjectExternals(dir);
  const newInspected = inspectExternalSpecs(split.external, dir);
  const allInspected = [...projectInspected, ...newInspected];
  const invalidSpecs = allInspected.filter((item) => item.kind === "invalid");
  if (invalidSpecs.length > 0) {
    fail(
      ExitCode.VALIDATION,
      invalidSpecs.map((item) => `${item.spec}: ${item.error}`),
    );
  }

  const needsNetwork = allInspected.some((item) => item.requiresNetwork);
  let allowNetwork = options.trustExternal === true;
  const networkTrustedSpecs = new Set<string>();
  if (needsNetwork && !allowNetwork) {
    if (options.dryRun || options.yes || json || !process.stdin.isTTY) {
      fail(ExitCode.USAGE, [
        "External GitHub recipes require network download: pass --trust-external to fetch them non-interactively.",
      ]);
    }
    printInfo(describeExternalNetworkSpecs(allInspected));
    if (!(await ask("Fetch and apply these uncached external GitHub recipes?", false))) {
      printInfo("Cancelled; no network calls were made and no files were changed.");
      process.exit(ExitCode.OK);
    }
    allowNetwork = true;
    for (const item of allInspected) {
      if (item.requiresNetwork) networkTrustedSpecs.add(item.spec);
    }
  }

  // Recipes the project was generated with from outside the kit must be known to plan.
  const restored = await loadProjectExternals(dir, {
    allowNetwork,
    allowUnsafeRecipe: options.allowUnsafeRecipe === true,
    trustExternal: options.trustExternal === true,
  });
  if (restored.errors.length > 0) fail(ExitCode.VALIDATION, restored.errors);

  const loaded = await loadExternalSpecs(split.external, dir, {
    allowNetwork,
    allowUnsafeRecipe: options.allowUnsafeRecipe === true,
    reservedIds: new Set(restored.recipes.map((recipe) => recipe.id)),
  });
  if (loaded.errors.length > 0) fail(ExitCode.VALIDATION, loaded.errors);
  const loadedManifest = readProjectManifest(dir);
  const ecosystem = loadedManifest?.ok ? loadedManifest.manifest.ecosystem : undefined;
  const normalizedBuiltin = ecosystem
    ? normalizeEcosystemRecipeAliases(split.builtin, ecosystem)
    : split.builtin;
  const unique = [...normalizedBuiltin, ...loaded.recipes.map((recipe) => recipe.id)];
  if (loadedManifest?.ok) {
    const idsCheck = validateRecipeIds(unique);
    if (!idsCheck.valid) fail(ExitCode.VALIDATION, idsCheck.errors);
  }

  if (!options.dryRun && !options.yes && !process.stdin.isTTY) {
    fail(ExitCode.USAGE, [
      "`zealakit add` needs confirmation: run it in a terminal, or pass -y (or --dry-run).",
    ]);
  }
  if (json && !options.dryRun && !options.yes) {
    fail(ExitCode.USAGE, ["--json is non-interactive: pass -y to apply, or --dry-run to preview."]);
  }

  const memberGit = options.dryRun ? "clean" : gitWorktreeState(dir);
  const rootGit =
    stack?.ok && !options.dryRun && stackRootDir !== dir ? gitWorktreeState(stackRootDir) : "none";
  const git =
    memberGit === "unsafe" || rootGit === "unsafe"
      ? "unsafe"
      : memberGit === "dirty" || rootGit === "dirty"
        ? "dirty"
        : memberGit !== "none"
          ? memberGit
          : rootGit;
  if ((git === "dirty" || git === "unsafe") && !options.force && !options.dryRun) {
    fail(ExitCode.VALIDATION, [
      git === "unsafe"
        ? "Refusing `zealakit add`: `.git/config` contains unsafe hook/filter settings; inspect the repository or pass --force."
        : "The git working tree has uncommitted changes. Commit or stash them first so the changes are easy to review, or pass --force.",
    ]);
  }
  if (git === "none" && !json) {
    printWarning("⚠ Not a git repository: there is no easy way to undo these changes.");
  }

  let plan!: AddPlan;
  try {
    plan = planAddRecipes(dir, unique, {
      packageManager: projectPackageManager(dir, options.pm, json),
      securityPolicy: loadSecurityPolicy(dir).policy,
    });
  } catch (error) {
    return fail(ExitCode.INTERNAL, [error instanceof Error ? error.message : String(error)]);
  }
  if (plan.blockers.length > 0) fail(ExitCode.VALIDATION, plan.blockers);

  if (plan.added.length === 0) {
    if (json) emitJson({ ok: true, ...jsonPlan(plan), applied: false });
    else printInfo(`Nothing to add: ${plan.alreadyApplied.join(", ")} already applied.`);
    process.exit(ExitCode.OK);
  }

  if (options.dryRun) {
    if (json) emitJson({ ok: true, dryRun: true, ...jsonPlan(plan) });
    else printInfo(formatPreview(plan));
    process.exit(ExitCode.OK);
  }

  if (!json) printInfo(formatPreview(plan));

  const needsExternalConfirm = loaded.recipes.filter(
    (recipe) => !recipe.external?.source || !networkTrustedSpecs.has(recipe.external.source),
  );
  if (needsExternalConfirm.length > 0 && !options.trustExternal) {
    if (options.yes || json || !process.stdin.isTTY) {
      fail(ExitCode.USAGE, [
        "External recipes need confirmation: pass --trust-external to apply them non-interactively.",
      ]);
    }
    printInfo(describeExternals(needsExternalConfirm));
    if (!(await ask("Apply these external recipes?", false))) {
      printInfo("Cancelled; no files were changed.");
      process.exit(ExitCode.OK);
    }
  }

  if (!options.yes && !(await ask("Apply these changes?"))) {
    printInfo("Cancelled; no files were changed.");
    process.exit(ExitCode.OK);
  }

  let result!: ReturnType<typeof applyAddPlan>;
  try {
    result = applyAddPlan(plan, { overwriteFiles: options.overwriteFiles === true });
    if (stack?.ok && options.app) {
      const rootManifestPath = path.join(stackRootDir, "zealakit.json");
      const lstat = fs.lstatSync(rootManifestPath);
      if (!lstat.isSymbolicLink() && lstat.isFile()) {
        const rootManifest = JSON.parse(fs.readFileSync(rootManifestPath, "utf-8")) as {
          stack?: Record<string, { recipes?: string[]; requestedRecipes?: string[] }>;
        };
        const memberEntry = rootManifest.stack?.[options.app];
        if (memberEntry) {
          memberEntry.recipes = [...plan.config.recipeIds];
          if (Array.isArray(memberEntry.requestedRecipes)) {
            memberEntry.requestedRecipes = [
              ...memberEntry.requestedRecipes,
              ...plan.added.filter((id) => !memberEntry.requestedRecipes?.includes(id)),
            ];
          }
          fs.writeFileSync(rootManifestPath, `${JSON.stringify(rootManifest, null, 2)}\n`, "utf-8");
        }
      }
    }
  } catch (error) {
    return fail(ExitCode.INTERNAL, [error instanceof Error ? error.message : String(error)]);
  }

  const depsChanged =
    plan.packageChanges.dependencies.length + plan.packageChanges.devDependencies.length > 0;
  const packageManager = projectPackageManager(dir, options.pm, json);
  let installState: "skipped" | "ok" | "failed" = "skipped";
  let installWarning: string | undefined;
  const adapter = getManifestAdapterForConfig(plan.config);
  const wantsInstall =
    options.install ??
    (depsChanged && !json && !options.yes && process.stdin.isTTY
      ? await ask("Install dependencies now?")
      : false);
  if (wantsInstall && adapter.postGenerate) {
    try {
      const hasExternal = loaded.recipes.length > 0 || restored.recipes.length > 0;
      const secPolicy = loadSecurityPolicy(dir);
      const post = await adapter.postGenerate(dir, plan.config, {
        packageManager,
        install: true,
        ignoreScripts: hasExternal && options.allowUnsafeRecipe !== true,
        trustTier: hasExternal ? "untrusted" : "trusted",
        allowUnsafePostGenerate: options.allowUnsafeRecipe === true,
        allowExtraEnv: secPolicy.allowEnvForExternal,
      });
      installState = post.install;
      if (post.install === "failed") {
        installWarning = `Install failed: ${post.message ?? "unknown error"}`;
        if (!json) printWarning(`⚠ ${installWarning}`);
      }
    } catch (error) {
      installState = "failed";
      installWarning = `Install failed: ${error instanceof Error ? error.message : String(error)}`;
      if (!json) printWarning(`⚠ ${installWarning}`);
    }
  }
  const steps = adapter.nextSteps(plan.config, {
    packageManager,
    installed: installState === "ok",
  });

  if (json) {
    emitJson({
      ok: true,
      applied: true,
      ...jsonPlan(plan),
      ...(installWarning ? { warnings: [...plan.warnings, installWarning] } : {}),
      result,
      install: installState,
      nextSteps: depsChanged && installState !== "ok" ? steps.commands.slice(0, 1) : [],
    });
  } else {
    printInfo("");
    printInfo(
      `${pc.green("✔")} Added ${pc.cyan(plan.added.join(", "))}: ${result.created.length} created, ${result.modified.length} modified${result.overwritten.length ? `, ${result.overwritten.length} overwritten` : ""}.`,
    );
    if (result.skippedConflicts.length > 0) {
      printWarning(
        `⚠ ${result.skippedConflicts.length} file(s) kept as you had them: ${result.skippedConflicts.join(", ")}. Apply the patches shown above by hand, or re-run with --overwrite-files.`,
      );
    }
    if (depsChanged && installState !== "ok") {
      printInfo(`${pc.bold("Next:")} ${pc.cyan(steps.commands[0] ?? `${packageManager} install`)}`);
    }
    printInfo("");
  }
  process.exit(ExitCode.OK);
}

/** `zealakit add <recipe...>` — add recipes to an existing zealakit project. */
export function registerAddCommand(program: Command): void {
  program
    .command("add <recipes...>")
    .description("Add recipes to an existing project (reads zealakit.json; previews a diff first)")
    .option("--cwd <dir>", "Project directory (default: current directory)")
    .option("--dry-run", "Show what would change without writing")
    .option("-y, --yes", "Apply without asking for confirmation")
    .option("--force", "Proceed even when the git working tree is dirty")
    .option(
      "--overwrite-files",
      "Replace files you edited with the kit's version (originals are backed up)",
    )
    .option("--install", "Install dependencies afterwards")
    .option("--no-install", "Do not install dependencies")
    .option(
      "--pm <manager>",
      `Package manager for install (${PACKAGE_MANAGERS.join(", ")}; default: from lockfile)`,
    )
    .option("--app <name>", "Stack member to add to (workspace projects)")
    .option("--trust-external", "Apply external (path or github:) recipes without asking")
    .option(
      "--allow-unsafe-recipe",
      "Allow unsafe external recipe files, manifest transforms, and install lifecycle scripts",
    )
    .option("--json", "Machine-readable output (needs -y or --dry-run)")
    .action(async (recipes: string[], options: AddOptions) => {
      await runAdd(recipes, options);
    });
}
