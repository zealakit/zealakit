import fs from "node:fs";
import path from "node:path";

import {
  addProgressiveSkill,
  assertStagingRealPath,
  auditGlobalSkills,
  auditSkillDirectory,
  auditWorkspaceSkills,
  ensureCursorAgentsSymlink,
  ExitCode,
  getPackageRoot,
  inspectCompanionHarness,
  inspectInstalledSkills,
  isUpgradePolicyMode,
  type SecurityScanReport,
  type SecurityWaiver,
  upgradeInstalledSkills,
  type UpgradePolicyMode,
  writeStagedFile,
} from "@zealakit/core/internal";
import { formatSecurityReportSarif, loadBaselineFile } from "@zealakit/zlk-sdk/security";
import type { Command } from "commander";
import pc from "picocolors";

import { loadLighthousePolicy, loadSecurityPolicy } from "./config.js";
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

    const manifestSrc = path.join(getPackageRoot(), "skills", "manifest.json");
    if (fs.existsSync(manifestSrc)) {
      const manifestRel = `${TARGET_SKILL_REL}/manifest.json`;
      writeStagedFile(targetDir, manifestRel, fs.readFileSync(manifestSrc, "utf-8"));
      written.push(manifestRel);
    }

    let cursorExists = false;
    try {
      fs.lstatSync(path.join(targetDir, ".cursor"));
      cursorExists = true;
    } catch {
      cursorExists = false;
    }
    if (!cursorExists) {
      ensureCursorAgentsSymlink(targetDir);
    }
    let cursorLinked = false;
    try {
      const cursorPath = path.join(targetDir, ".cursor");
      cursorLinked =
        fs.lstatSync(cursorPath).isSymbolicLink() && fs.readlinkSync(cursorPath) === ".agents";
    } catch {
      cursorLinked = false;
    }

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

  skill
    .command("audit [target]")
    .description(
      "Offline static security audit for workspace skills, standalone skill dirs, or --global",
    )
    .option("--dir <dir>", "Project directory when auditing workspace (default: current directory)")
    .option("--global", "Audit user-global skill directories (~/.agents, ~/.cursor, ~/.claude)")
    .option("--strict", "Treat WARN verdicts as failures (exit 3)")
    .option("--json", "Machine-readable output")
    .option("--sarif", "Output findings as SARIF 2.1.0 JSON")
    .option(
      "--baseline <path>",
      "Explicit user-supplied baseline JSON file (never auto-loaded from CWD)",
    )
    .option("--show-suppressed", "Show baseline-waived findings in text output")
    .option("--config <path>", "Explicit config file for security policy/waivers")
    .option(
      "--acknowledge-finding <hash>",
      "Hash-bound waiver (>=12 hex chars of content/tree hash)",
      (value: string, prev: string[]) => [...prev, value],
      [] as string[],
    )
    .action((target: string | undefined, options: SkillAuditOptions) => {
      runSkillAudit(target, options);
    });
}

export type SkillAuditOptions = {
  dir?: string;
  global?: boolean;
  strict?: boolean;
  json?: boolean;
  sarif?: boolean;
  baseline?: string;
  showSuppressed?: boolean;
  config?: string;
  acknowledgeFinding?: string[];
};

export function runSkillAudit(target: string | undefined, options: SkillAuditOptions = {}): void {
  const json = options.json === true;
  const sarif = options.sarif === true;
  const strict = options.strict === true;
  const isGlobal = options.global === true;

  if (target && isGlobal) {
    const msg = "Cannot combine a positional [target] directory with --global.";
    if (json || sarif) emitJsonError("usage", [msg]);
    else printValidationErrors([msg]);
    process.exit(ExitCode.USAGE);
  }

  const cwd = path.resolve(options.dir ?? process.cwd());
  try {
    const loaded = loadSecurityPolicy(cwd, process.env, options.config);
    const baselineWaivers = options.baseline
      ? loadBaselineFile(path.resolve(options.baseline))
      : [];
    const cliWaivers: SecurityWaiver[] = [];
    for (const hash of options.acknowledgeFinding ?? []) {
      if (!/^(?:sha256:)?[0-9a-f]{12,64}$/i.test(hash)) {
        const msg = `Invalid --acknowledge-finding hash '${hash}'. Expected 12-64 hex chars.`;
        if (json || sarif) emitJsonError("usage", [msg]);
        else printValidationErrors([msg]);
        process.exit(ExitCode.USAGE);
      }
      cliWaivers.push({ hash, reason: "CLI --acknowledge-finding" });
    }
    const policy = {
      ...loaded.policy,
      waivers: [...(loaded.policy.waivers ?? []), ...baselineWaivers, ...cliWaivers],
    };

    let report: SecurityScanReport;
    if (isGlobal) {
      report = auditGlobalSkills({ policy });
    } else if (target) {
      const resolvedTarget = path.resolve(cwd, target);
      if (!fs.existsSync(resolvedTarget)) {
        const msg = `Audit target '${target}' does not exist.`;
        if (json || sarif) {
          emitJsonError("validation", [msg]);
        } else {
          printValidationErrors([msg]);
        }
        process.exit(ExitCode.VALIDATION);
      }
      report = auditSkillDirectory(resolvedTarget, { policy });
    } else {
      report = auditWorkspaceSkills(cwd, { policy });
    }

    const ok = report.verdict === "pass" || (!strict && report.verdict === "warn");

    if (sarif) {
      emitJson(formatSecurityReportSarif(report));
    } else if (json) {
      emitJson({
        ...report,
        ok,
        strict,
        suppressedCount: report.summary.waived,
        ...(loaded.warnings.length > 0 ? { warnings: loaded.warnings } : {}),
      });
    } else {
      for (const warning of loaded.warnings) {
        printInfo(pc.yellow(`⚠ ${warning}`));
      }
      const badge =
        report.verdict === "block"
          ? pc.red("BLOCK")
          : report.verdict === "warn"
            ? pc.yellow("WARN")
            : pc.green("PASS");
      printInfo(`${pc.bold("Skill Security Audit")} [${badge}] — ${report.targetPath}`);
      if (report.treeHash) {
        printInfo(`  Tree Hash: ${pc.dim(report.treeHash.treeHash)}`);
      }
      printInfo(
        `  Files: ${report.summary.filesScanned} · Blocked: ${report.summary.blocked} · Warnings: ${report.summary.warnings} · Waived: ${report.summary.waived}`,
      );
      for (const f of report.findings) {
        if (f.waivedFrom !== undefined && !options.showSuppressed) continue;
        const tag =
          f.severity === "block"
            ? pc.red("[BLOCK]")
            : f.severity === "warn"
              ? pc.yellow("[WARN]")
              : pc.cyan("[INFO]");
        const loc = f.line ? `:${f.line}` : "";
        printInfo(`  ${tag} ${f.ruleId} (${f.path}${loc}): ${f.rationale}`);
        printInfo(
          `         ${pc.dim(`excerpt: "${f.excerpt}" | hash: ${f.contentHash.slice(0, 19)}`)}`,
        );
      }
    }

    process.exit(ok ? ExitCode.OK : ExitCode.VALIDATION);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (json || sarif) emitJsonError("internal", [message]);
    else printError(message);
    process.exit(ExitCode.INTERNAL);
  }
}
