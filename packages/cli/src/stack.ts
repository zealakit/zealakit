import fs from "node:fs";
import path from "node:path";

import {
  buildStackPlan,
  DEFAULT_STACK_MODE,
  detectPackageManager,
  ExitCode,
  executeStackPlan,
  getManifestAdapterForConfig,
  getRecipe,
  isStackMode,
  type PackageManager,
  parseStackSpec,
  runProcess,
  ScaffoldValidationError,
  STACK_MODES,
  type StackMode,
  type StackPlan,
} from "@zealakit/core/internal";
import pc from "picocolors";

import { parsePackageManagerOption, parseRecipeList } from "./cli-helpers.js";
import { loadSecurityPolicy } from "./config.js";
import { emitJson, emitJsonError, jsonErrorCodeForExit } from "./json-output.js";

function formatSafeShellCd(relativePath: string): string {
  const safePath =
    relativePath.startsWith("~") || relativePath.startsWith("-")
      ? `./${relativePath}`
      : relativePath;
  return /^[A-Za-z0-9_./-]+$/.test(safePath)
    ? `cd ${safePath}`
    : `cd '${safePath.replaceAll("'", "'\\''")}'`;
}
import type { CliOptions } from "./options.js";
import {
  failDiagnostic,
  printError,
  printInfo,
  printValidationErrors,
  printWarning,
} from "./output.js";
import { initGitRepository } from "./post-generate.js";
import { resolveOverwritePolicy } from "./target-dir.js";

function formatPreview(plan: StackPlan): string {
  const isPolyrepo = plan.mode === "polyrepo";
  const lines = [
    pc.bold(isPolyrepo ? "Zealakit — Stack Preview (Polyrepo)" : "Zealakit — Stack Preview"),
    "",
    isPolyrepo
      ? `Group      ${plan.projectName}  (mode: polyrepo, independent repositories)`
      : `Workspace  ${plan.projectName}  (${plan.packageManager}, mode: monorepo)`,
  ];
  for (const member of plan.members) {
    const label = isPolyrepo ? `${member.dir}/` : member.dir;
    const contractsNote =
      member.contractFiles.length > 0 ? `  +${member.contractFiles.join(", ")}` : "";
    lines.push(
      `  ${label}  ${member.plan.config.templateId} (${member.ecosystem})  [${member.plan.selectedIds.join(", ") || "defaults only"}]  ${member.plan.files.length} files${contractsNote}`,
    );
  }
  if (!isPolyrepo) {
    lines.push(
      "  packages/contracts  shared types + typed client",
      "",
      `Workspace files: ${plan.rootFiles.join(", ")}`,
    );
  } else {
    lines.push(
      "",
      "Each sibling repository gets its own zealakit.json, AGENTS.md, .agents/skills/, and contracts/ boundary.",
    );
  }
  for (const warning of plan.warnings) lines.push(pc.yellow(`⚠ ${warning}`));
  for (const blocker of plan.blockers) lines.push(pc.red(blocker));
  lines.push(
    "",
    plan.blockers.length === 0
      ? "Ready to scaffold. No files were written."
      : "Cannot scaffold: fix the errors above.",
  );
  return lines.join("\n");
}

function installCommand(pm: PackageManager): string {
  return `${pm} install`;
}

function aggregateStatus(values: Array<"ok" | "skipped" | "failed">): "ok" | "skipped" | "failed" {
  if (values.includes("failed")) return "failed";
  if (values.includes("ok")) return "ok";
  return "skipped";
}

/** `zealakit create <name> --stack web=next,api=hono [--mode monorepo|polyrepo] -w web:mui,api:prisma` */
export async function runStackCreate(
  projectName: string | undefined,
  options: CliOptions,
): Promise<never> {
  const json = options.json === true;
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
  function usage(reason: string): never {
    if (json) {
      emitJsonError("usage", [reason]);
      process.exit(ExitCode.USAGE);
    }
    return failDiagnostic(
      {
        title: "Invalid usage",
        reason,
        resolution:
          "Run: zealakit create <name> --stack web=next,api=hono [--mode monorepo|polyrepo] -w web:mui,api:prisma",
      },
      ExitCode.USAGE,
    );
  }
  if (!projectName) return usage("--stack needs a project name.");
  if (options.template) {
    return usage("--stack cannot be combined with --template.");
  }
  if (!options.yes && !options.dryRun) {
    return usage("--stack is non-interactive: pass -y to create, or --dry-run to preview.");
  }

  let mode: StackMode = DEFAULT_STACK_MODE;
  if (options.mode !== undefined) {
    if (!isStackMode(options.mode)) {
      return usage(`Invalid --mode '${options.mode}'. Expected one of: ${STACK_MODES.join(", ")}.`);
    }
    mode = options.mode;
  }

  const recipes = parseRecipeList(options.with);
  const spec = parseStackSpec(options.stack ?? "", recipes, { mode });
  if (!spec.ok) {
    return fail(ExitCode.VALIDATION, spec.errors);
  }

  const explicitPm = parsePackageManagerOption(
    options.pm,
    json,
    "Run: zealakit create <name> --stack web=next,api=hono --pm pnpm -y",
  );
  const detectedPm = process.env.npm_config_user_agent
    ? detectPackageManager(process.env.npm_config_user_agent)
    : undefined;
  const packageManager = explicitPm ?? (detectedPm && detectedPm !== "npm" ? detectedPm : "pnpm");

  const inPlace = Boolean(options.inPlace || options.here);
  let plan!: StackPlan;
  try {
    plan = buildStackPlan(projectName as string, spec.members, {
      cwd: process.cwd(),
      packageManager,
      mode,
      manifest: options.manifest !== false,
      inPlace,
      turbo: options.turbo === true,
    });
  } catch (error) {
    return fail(
      error instanceof ScaffoldValidationError ? ExitCode.VALIDATION : ExitCode.INTERNAL,
      [error instanceof Error ? error.message : String(error)],
    );
  }

  if (options.dryRun) {
    if (json) {
      emitJson({
        ok: plan.blockers.length === 0,
        mode: plan.mode,
        projectName: plan.projectName,
        packageManager,
        members: plan.members.map((member) => ({
          name: member.spec.name,
          dir: member.dir,
          template: member.plan.config.templateId,
          ecosystem: member.ecosystem,
          recipes: member.plan.config.recipeIds,
          files: member.plan.files.length,
          ...(plan.mode === "polyrepo" ? { contractFiles: member.contractFiles } : {}),
        })),
        rootFiles: plan.rootFiles,
        blockers: plan.blockers,
        warnings: plan.warnings,
      });
    } else {
      printInfo(formatPreview(plan));
    }
    process.exit(plan.blockers.length === 0 ? ExitCode.OK : ExitCode.VALIDATION);
  }

  if (plan.blockers.length > 0) fail(ExitCode.VALIDATION, plan.blockers);

  let overwritePolicy: "refuse" | "allow" = "refuse";
  if (plan.mode === "monorepo") {
    const overwrite = await resolveOverwritePolicy(plan.projectName, process.cwd(), {
      yes: true,
      force: options.force,
      inPlace,
    });
    if (!overwrite.result.valid) fail(ExitCode.VALIDATION, overwrite.result.errors);
    overwritePolicy = overwrite.policy;
  } else {
    const overwriteErrors: string[] = [];
    for (const member of plan.members) {
      const overwrite = await resolveOverwritePolicy(member.dir, process.cwd(), {
        yes: true,
        force: options.force,
      });
      if (!overwrite.result.valid) {
        overwriteErrors.push(...overwrite.result.errors);
      } else if (overwrite.policy === "allow") {
        overwritePolicy = "allow";
      }
    }
    if (overwriteErrors.length > 0) fail(ExitCode.VALIDATION, overwriteErrors);
  }

  let target: string;
  try {
    target = executeStackPlan(plan, { overwrite: overwritePolicy });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (json) {
      fail(error instanceof ScaffoldValidationError ? ExitCode.VALIDATION : ExitCode.INTERNAL, [
        message,
      ]);
    }
    printError(message);
    process.exit(
      error instanceof ScaffoldValidationError ? ExitCode.VALIDATION : ExitCode.INTERNAL,
    );
  }

  const warnings: string[] = [...plan.warnings];

  if (plan.mode === "monorepo") {
    let install: "skipped" | "ok" | "failed" = "skipped";
    if (options.install) {
      if (packageManager === "pnpm") {
        fs.rmSync(path.join(target, "package-lock.json"), { force: true });
      }
      const anyExternal = plan.members.some((m) =>
        m.plan.config.recipeIds.some((id) => getRecipe(id)?.external !== undefined),
      );
      const secPolicy = loadSecurityPolicy(target);
      const installArgs =
        anyExternal && options.allowUnsafeRecipe !== true
          ? ["install", "--ignore-scripts"]
          : ["install"];
      const run = await runProcess(packageManager, installArgs, {
        cwd: target,
        timeoutMs: 300_000,
        stdio: json ? "pipe" : "inherit-stderr",
        trustTier: anyExternal ? "untrusted" : "trusted",
        allowExtraEnv: secPolicy.allowEnvForExternal,
      });
      if (packageManager === "pnpm") {
        fs.rmSync(path.join(target, "package-lock.json"), { force: true });
      }
      install = !run.spawnError && !run.timedOut && run.exitCode === 0 ? "ok" : "failed";
      if (install === "failed") {
        warnings.push(
          `Install failed; run \`${installCommand(packageManager)}\` in the workspace root.`,
        );
      }
    }
    let git: "ok" | "skipped" | "failed" = "skipped";
    if (options.git) {
      const result = initGitRepository(target);
      git = result.git;
      if (git !== "ok") warnings.push(`git: ${result.message ?? git}`);
    }
    const nextSteps = [
      formatSafeShellCd(path.relative(process.cwd(), target) || projectName),
      ...(install === "ok" ? [] : [installCommand(packageManager)]),
    ];

    if (json) {
      emitJson({
        ok: true,
        mode: plan.mode,
        outputDirectory: target,
        packageManager,
        stack: Object.fromEntries(
          plan.members.map((member) => [
            member.spec.name,
            {
              dir: member.dir,
              template: member.plan.config.templateId,
              recipes: member.plan.config.recipeIds,
            },
          ]),
        ),
        warnings,
        postGenerate: { install, git },
        nextSteps,
      });
    } else {
      printInfo("");
      printInfo(
        `${pc.green("✔")} Stack ${pc.cyan(plan.projectName)} (monorepo) created: ${plan.members.map((member) => member.dir).join(", ")}`,
      );
      for (const warning of warnings) printWarning(`⚠ ${warning}`);
      printInfo("");
      printInfo(pc.bold("Next steps:"));
      for (const step of nextSteps) printInfo(`  ${pc.cyan(step)}`);
      printInfo("");
    }
    process.exit(ExitCode.OK);
  }

  // Polyrepo mode: independent per-repo post-generate install & git init (git enabled unless --no-git)
  const shouldInitGit = options.git !== false;
  const memberPost = new Map<
    string,
    { install: "skipped" | "ok" | "failed"; git: "ok" | "skipped" | "failed" }
  >();
  const nextSteps: string[] = [];

  for (const member of plan.members) {
    let memberInstall: "skipped" | "ok" | "failed" = "skipped";
    if (options.install) {
      const adapter = getManifestAdapterForConfig(member.plan.config);
      if (adapter.postGenerate) {
        try {
          const hasExternal = member.plan.config.recipeIds.some(
            (id) => getRecipe(id)?.external !== undefined,
          );
          const secPolicy = loadSecurityPolicy(member.targetDir);
          const res = await adapter.postGenerate(member.targetDir, member.plan.config, {
            packageManager,
            install: true,
            ignoreScripts: hasExternal && options.allowUnsafeRecipe !== true,
            trustTier: hasExternal ? "untrusted" : "trusted",
            allowUnsafePostGenerate: options.allowUnsafeRecipe === true,
            allowExtraEnv: secPolicy.allowEnvForExternal,
          });
          memberInstall = res.install;
          if (res.install === "failed") {
            warnings.push(`[${member.dir}] Install failed (${res.message ?? "unknown error"}).`);
          }
        } catch (error) {
          memberInstall = "failed";
          warnings.push(
            `[${member.dir}] Install failed (${error instanceof Error ? error.message : String(error)}).`,
          );
        }
      }
    }

    let memberGit: "ok" | "skipped" | "failed" = "skipped";
    if (shouldInitGit) {
      const gitRes = initGitRepository(member.targetDir);
      memberGit = gitRes.git;
      if (gitRes.git !== "ok") {
        warnings.push(`[${member.dir}] git: ${gitRes.message ?? gitRes.git}`);
      }
    }

    memberPost.set(member.spec.name, { install: memberInstall, git: memberGit });

    const rel = path.relative(process.cwd(), member.targetDir) || member.dir;
    const adapterSteps = getManifestAdapterForConfig(member.plan.config).nextSteps(
      member.plan.config,
      {
        packageManager,
        installed: memberInstall === "ok",
      },
    );
    const firstCmd = adapterSteps.commands[0];
    const cdCmd = formatSafeShellCd(rel);
    nextSteps.push(firstCmd ? `${cdCmd} && ${firstCmd}` : cdCmd);
  }

  const aggInstall = aggregateStatus([...memberPost.values()].map((entry) => entry.install));
  const aggGit = aggregateStatus([...memberPost.values()].map((entry) => entry.git));

  if (json) {
    emitJson({
      ok: true,
      mode: plan.mode,
      outputDirectory: target,
      packageManager,
      stack: Object.fromEntries(
        plan.members.map((member) => [
          member.spec.name,
          {
            dir: member.dir,
            path: member.targetDir,
            template: member.plan.config.templateId,
            ecosystem: member.ecosystem,
            recipes: member.plan.config.recipeIds,
            contractFiles: member.contractFiles,
            postGenerate: memberPost.get(member.spec.name),
          },
        ]),
      ),
      warnings,
      postGenerate: { install: aggInstall, git: aggGit },
      nextSteps,
    });
  } else {
    printInfo("");
    printInfo(
      `${pc.green("✔")} Polyrepo stack ${pc.cyan(plan.projectName)} created: ${plan.members.map((member) => `${member.dir}/`).join(", ")}`,
    );
    for (const warning of warnings) printWarning(`⚠ ${warning}`);
    printInfo("");
    printInfo(pc.bold("Next steps (each repository is standalone):"));
    for (const step of nextSteps) printInfo(`  ${pc.cyan(step)}`);
    printInfo("");
  }
  process.exit(ExitCode.OK);
}
