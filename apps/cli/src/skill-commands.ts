import fs from "node:fs";
import path from "node:path";

import {
  addProgressiveSkill,
  assertStagingRealPath,
  ensureCursorAgentsSymlink,
  ExitCode,
  getPackageRoot,
  inspectCompanionHarness,
  inspectInstalledSkills,
  isUpgradePolicyMode,
  upgradeInstalledSkills,
  type UpgradePolicyMode,
  writeStagedFile,
} from "@zealakit/core/internal";
import type { Command } from "commander";
import pc from "picocolors";

import { loadLighthousePolicy } from "./config.js";
import { emitJson, emitJsonError, jsonErrorCodeForExit } from "./json-output.js";
import { printError, printInfo, printValidationErrors } from "./output.js";

const SKILL_FILES = ["SKILL.md", "reference.md"] as const;
const TARGET_SKILL_REL = ".agents/skills/zealakit";

export type SkillInstallOptions = {
  dir?: string;
  force?: boolean;
  json?: boolean;
};

export function runSkillInstall(options: SkillInstallOptions = {}): void {
  const json = options.json === true;
  const force = options.force === true;
  const targetDir = path.resolve(options.dir ?? process.cwd());
  const sourceDir = path.join(getPackageRoot(), "skills", "zealakit");

  const fail = (code: ExitCode, messages: string[]): never => {
    if (json) {
      emitJsonError(jsonErrorCodeForExit(code), messages);
    } else if (code === ExitCode.INTERNAL) {
      for (const message of messages) printError(message);
    } else {
      printValidationErrors(messages);
    }
    process.exit(code);
  };

  if (!fs.existsSync(sourceDir)) {
    fail(ExitCode.INTERNAL, [`Bundled consumer skill was not found at '${sourceDir}'.`]);
  }

  try {
    fs.mkdirSync(targetDir, { recursive: true });
    assertStagingRealPath(targetDir, targetDir);

    if (!force) {
      const existing = SKILL_FILES.filter((file) =>
        fs.existsSync(path.join(targetDir, TARGET_SKILL_REL, file)),
      );
      if (existing.length > 0) {
        fail(ExitCode.VALIDATION, [
          `Skill files already exist under ${TARGET_SKILL_REL}/ (${existing.join(", ")}). Pass --force to overwrite.`,
        ]);
      }
    }

    const written: string[] = [];
    for (const file of SKILL_FILES) {
      const sourcePath = path.join(sourceDir, file);
      if (!fs.existsSync(sourcePath)) {
        fail(ExitCode.INTERNAL, [`Bundled skill file '${file}' is missing at '${sourcePath}'.`]);
      }
      const relative = `${TARGET_SKILL_REL}/${file}`;
      writeStagedFile(targetDir, relative, fs.readFileSync(sourcePath, "utf-8"));
      written.push(relative);
    }

    ensureCursorAgentsSymlink(targetDir);
    const cursorLinked = fs.lstatSync(path.join(targetDir, ".cursor")).isSymbolicLink();

    if (json) {
      emitJson({
        ok: true,
        dir: targetDir,
        skillDir: TARGET_SKILL_REL,
        files: written,
        cursorLinked,
      });
    } else {
      printInfo(`${pc.green("✔")} Installed Zealakit consumer skill into ${TARGET_SKILL_REL}/`);
      for (const file of written) printInfo(`  ${pc.dim(file)}`);
      if (cursorLinked) printInfo(`  ${pc.dim(".cursor -> .agents")}`);
    }
    process.exit(ExitCode.OK);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    fail(ExitCode.INTERNAL, [message]);
  }
}

export function runSkillList(options: { dir?: string; json?: boolean } = {}): void {
  const json = options.json === true;
  const targetDir = path.resolve(options.dir ?? process.cwd());
  try {
    const skills = inspectInstalledSkills(targetDir);
    const companionPlugins = inspectCompanionHarness(targetDir);
    if (json) {
      emitJson({ ok: true, dir: targetDir, skills, companionPlugins });
    } else {
      printInfo(pc.bold("Progressive Skills:"));
      for (const skill of skills) {
        const status = skill.installed
          ? skill.updateAvailable
            ? pc.yellow(
                `installed (${skill.installedVersion ?? "unmanaged"} → ${skill.bundledVersion})`,
              )
            : pc.green(`installed (${skill.installedVersion ?? skill.bundledVersion})`)
          : pc.dim("not installed");
        printInfo(`  ${pc.cyan(skill.id)} ${pc.dim(`[${skill.category}]`)} — ${status}`);
        printInfo(`    ${pc.dim(skill.summary)}`);
      }
      if (companionPlugins.length > 0) {
        printInfo(pc.bold("Active Companion Plugins:"));
        for (const plugin of companionPlugins) {
          printInfo(
            `  ${pc.cyan(plugin.id)} ${pc.dim(`[${plugin.kind}]`)} — ${plugin.locations[0]}`,
          );
        }
      }
    }
    process.exit(ExitCode.OK);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (json) emitJsonError("internal", [message]);
    else printError(message);
    process.exit(ExitCode.INTERNAL);
  }
}

export function runSkillAdd(
  id: string,
  options: { dir?: string; force?: boolean; json?: boolean } = {},
): void {
  const json = options.json === true;
  const targetDir = path.resolve(options.dir ?? process.cwd());
  try {
    const result = addProgressiveSkill(targetDir, id, {
      force: options.force === true,
    });
    if (json) {
      emitJson(result);
    } else {
      printInfo(`${pc.green("✔")} Added progressive skill '${result.id}' into ${result.skillDir}/`);
      for (const file of result.files) printInfo(`  ${pc.dim(file)}`);
      if (result.skippedFiles.length > 0) {
        printInfo(
          pc.yellow(
            `  Skipped user-modified files (pass --force to overwrite): ${result.skippedFiles.join(", ")}`,
          ),
        );
      }
      if (result.cursorLinked) printInfo(`  ${pc.dim(".cursor -> .agents")}`);
    }
    process.exit(ExitCode.OK);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const isUsage = message.startsWith("Unknown progressive skill");
    if (json) emitJsonError(isUsage ? "usage" : "internal", [message]);
    else if (isUsage) printValidationErrors([message]);
    else printError(message);
    process.exit(isUsage ? ExitCode.USAGE : ExitCode.INTERNAL);
  }
}

export function runSkillUpgrade(
  id: string | undefined,
  options: { dir?: string; policy?: string; force?: boolean; json?: boolean } = {},
): void {
  const json = options.json === true;
  const targetDir = path.resolve(options.dir ?? process.cwd());
  let mode: UpgradePolicyMode;
  try {
    const loaded = loadLighthousePolicy(targetDir);
    mode = loaded.policy.mode;
    if (options.policy !== undefined) {
      if (!isUpgradePolicyMode(options.policy)) {
        if (json)
          emitJsonError("usage", [
            `Invalid --policy '${options.policy}'. Must be "notify" or "auto".`,
          ]);
        else
          printValidationErrors([
            `Invalid --policy '${options.policy}'. Must be "notify" or "auto".`,
          ]);
        process.exit(ExitCode.USAGE);
      }
      mode = options.policy;
    }
    const report = upgradeInstalledSkills(targetDir, {
      id,
      policy: mode,
      force: options.force === true,
      dryRun: mode === "notify" && options.force !== true,
    });
    if (json) {
      emitJson({ ...report, warnings: loaded.warnings });
    } else {
      for (const warning of loaded.warnings) {
        printInfo(pc.yellow(`⚠ ${warning}`));
      }
      printInfo(pc.bold(`Progressive Skills Upgrade (policy: ${report.policy}):`));
      for (const item of report.items) {
        printInfo(
          `  ${pc.cyan(item.id)} → ${item.status} (${item.fromVersion ?? "none"} → ${item.toVersion})`,
        );
      }
    }
    process.exit(ExitCode.OK);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const isUsage = message.startsWith("Unknown progressive skill");
    if (json) emitJsonError(isUsage ? "usage" : "internal", [message]);
    else if (isUsage) printValidationErrors([message]);
    else printError(message);
    process.exit(isUsage ? ExitCode.USAGE : ExitCode.INTERNAL);
  }
}

/** `zealakit skill <install|list|add|upgrade>` — manage Zealakit agent skills. */
export function registerSkillCommands(program: Command): void {
  const skill = program
    .command("skill")
    .description("Manage the bundled Zealakit coding-agent skills (SKILL.md)");

  skill
    .command("install")
    .description("Install skills/zealakit/{SKILL.md,reference.md} into .agents/skills/zealakit/")
    .option("--dir <dir>", "Target project directory (default: current directory)")
    .option("--force", "Overwrite existing .agents/skills/zealakit/ files")
    .option("--json", "Machine-readable output")
    .action((options: SkillInstallOptions) => {
      runSkillInstall(options);
    });

  skill
    .command("list")
    .description("List available progressive skills and their installation status")
    .option("--dir <dir>", "Target project directory (default: current directory)")
    .option("--json", "Machine-readable output")
    .action((options: { dir?: string; json?: boolean }) => {
      runSkillList(options);
    });

  skill
    .command("add <id>")
    .description(
      "Install a progressive skill (e.g. design-patterns, system-design) into .agents/skills/",
    )
    .option("--dir <dir>", "Target project directory (default: current directory)")
    .option("--force", "Overwrite existing skill files even if modified")
    .option("--json", "Machine-readable output")
    .action((id: string, options: { dir?: string; force?: boolean; json?: boolean }) => {
      runSkillAdd(id, options);
    });

  skill
    .command("upgrade [id]")
    .description("Check or upgrade installed Zealakit-managed progressive skills")
    .option("--dir <dir>", "Target project directory (default: current directory)")
    .option("--policy <mode>", 'Upgrade policy mode ("notify" or "auto")')
    .option("--force", "Overwrite user-modified skill files")
    .option("--json", "Machine-readable output")
    .action(
      (
        id: string | undefined,
        options: { dir?: string; policy?: string; force?: boolean; json?: boolean },
      ) => {
        runSkillUpgrade(id, options);
      },
    );
}
