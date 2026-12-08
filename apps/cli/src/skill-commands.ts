import fs from "node:fs";
import path from "node:path";

import {
  assertStagingRealPath,
  ensureCursorAgentsSymlink,
  ExitCode,
  getPackageRoot,
  writeStagedFile,
} from "@zealakit/core/internal";
import type { Command } from "commander";
import pc from "picocolors";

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

/** `zealakit skill install` — install bundled Zealakit agent skill into a project. */
export function registerSkillCommands(program: Command): void {
  const skill = program
    .command("skill")
    .description("Manage the bundled Zealakit coding-agent skill (SKILL.md)");

  skill
    .command("install")
    .description("Install skills/zealakit/{SKILL.md,reference.md} into .agents/skills/zealakit/")
    .option("--dir <dir>", "Target project directory (default: current directory)")
    .option("--force", "Overwrite existing .agents/skills/zealakit/ files")
    .option("--json", "Machine-readable output")
    .action((options: SkillInstallOptions) => {
      runSkillInstall(options);
    });
}
