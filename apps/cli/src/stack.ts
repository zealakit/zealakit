import { spawnSync } from "node:child_process";
import path from "node:path";

import {
  buildStackPlan,
  detectPackageManager,
  ExitCode,
  executeStackPlan,
  type PackageManager,
  parseStackSpec,
  ScaffoldValidationError,
  type StackPlan,
} from "@zealakit/core/internal";
import pc from "picocolors";

import { parsePackageManagerOption, parseRecipeList } from "./cli-helpers.js";
import { emitJson, emitJsonError, jsonErrorCodeForExit } from "./json-output.js";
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
  const lines = [
    pc.bold("Zealakit — Stack Preview"),
    "",
    `Workspace  ${plan.projectName}  (${plan.packageManager})`,
  ];
  for (const member of plan.members) {
    lines.push(
      `  apps/${member.spec.name}  ${member.plan.config.templateId}  [${member.plan.selectedIds.join(", ") || "defaults only"}]  ${member.plan.files.length} files`,
    );
  }
  lines.push(
    "  packages/contracts  shared types + typed client",
    "",
    `Workspace files: ${plan.rootFiles.join(", ")}`,
  );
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

/** `zealakit create <name> --stack web=next,api=hono -w web:mui,api:prisma` */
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
        resolution: "Run: zealakit create <name> --stack web=next,api=hono -w web:mui,api:prisma",
      },
      ExitCode.USAGE,
    );
  }
  if (!projectName) return usage("--stack needs a project name.");
  if (options.template || options.preset) {
    return usage("--stack cannot be combined with --template or --preset.");
  }
  if (!options.yes && !options.dryRun)
    return usage("--stack is non-interactive: pass -y to create, or --dry-run to preview.");

  const recipes = parseRecipeList(options.with);
  const spec = parseStackSpec(options.stack ?? "", recipes);
  if (!spec.ok) {
    return fail(ExitCode.VALIDATION, spec.errors);
  }

  const packageManager =
    parsePackageManagerOption(
      options.pm,
      json,
      "Run: zealakit create <name> --stack web=next,api=hono --pm pnpm -y",
    ) ?? detectPackageManager(process.env.npm_config_user_agent);

  let plan!: StackPlan;
  try {
    plan = buildStackPlan(projectName as string, spec.members, {
      cwd: process.cwd(),
      packageManager,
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
        projectName: plan.projectName,
        packageManager,
        members: plan.members.map((member) => ({
          name: member.spec.name,
          template: member.plan.config.templateId,
          recipes: member.plan.config.recipeIds,
          files: member.plan.files.length,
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
  const overwrite = await resolveOverwritePolicy(plan.projectName, process.cwd(), {
    yes: true,
    force: options.force,
  });
  if (!overwrite.result.valid) fail(ExitCode.VALIDATION, overwrite.result.errors);

  let target: string;
  try {
    target = executeStackPlan(plan, { overwrite: overwrite.policy });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (json)
      fail(error instanceof ScaffoldValidationError ? ExitCode.VALIDATION : ExitCode.INTERNAL, [
        message,
      ]);
    printError(message);
    process.exit(
      error instanceof ScaffoldValidationError ? ExitCode.VALIDATION : ExitCode.INTERNAL,
    );
  }

  const warnings: string[] = [...plan.warnings];
  let install: "skipped" | "ok" | "failed" = "skipped";
  if (options.install) {
    const run = spawnSync(packageManager, ["install"], {
      cwd: target,
      stdio: json ? ["ignore", "pipe", "pipe"] : ["ignore", 2, 2],
      shell: process.platform === "win32",
      windowsHide: true,
    });
    install = run.status === 0 ? "ok" : "failed";
    if (install === "failed")
      warnings.push(
        `Install failed; run \`${installCommand(packageManager)}\` in the workspace root.`,
      );
  }
  let git: "ok" | "skipped" | "failed" = "skipped";
  if (options.git) {
    const result = initGitRepository(target);
    git = result.git;
    if (git !== "ok") warnings.push(`git: ${result.message ?? git}`);
  }
  const nextSteps = [
    `cd ${path.relative(process.cwd(), target) || projectName}`,
    ...(install === "ok" ? [] : [installCommand(packageManager)]),
  ];

  if (json) {
    emitJson({
      ok: true,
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
      `${pc.green("✔")} Stack ${pc.cyan(plan.projectName)} created: ${plan.members.map((member) => member.dir).join(", ")}`,
    );
    for (const warning of warnings) printWarning(`⚠ ${warning}`);
    printInfo("");
    printInfo(pc.bold("Next steps:"));
    for (const step of nextSteps) printInfo(`  ${pc.cyan(step)}`);
    printInfo("");
  }
  process.exit(ExitCode.OK);
}
