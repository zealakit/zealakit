import path from "node:path";

import {
  type AppliedStructureFix,
  auditWorkspaceSkills,
  type CheckCategory,
  checkProjectStructure,
  type CheckSummary,
  type DocAuditSummary,
  ExitCode,
  inspectGitWorktreeSafe,
  type ProjectCheckReport,
  readStackManifest,
  runDisciplineCheckAnalyzers,
  ScaffoldValidationError,
  type SecurityScanReport,
  stackMemberDir,
  type StructureDiagnostic,
} from "@zealakit/core/internal";
import type { Command } from "commander";
import pc from "picocolors";

import { loadSecurityPolicy } from "./config.js";
import { loadProjectExternals } from "./external.js";
import { emitJson, emitJsonError } from "./json-output.js";
import { failDiagnostic, printError, printInfo, printValidationErrors } from "./output.js";

export type CheckCommandOptions = {
  json?: boolean;
  strict?: boolean;
  fix?: boolean;
  force?: boolean;
  app?: string;
  trustExternal?: boolean;
};

type CheckCommandJsonOutput =
  | (ProjectCheckReport & { stack?: Record<string, ProjectCheckReport> })
  | {
      ok: false;
      error: {
        code: "usage" | "validation" | "internal";
        messages: string[];
      };
    };

const CATEGORY_ORDER: readonly CheckCategory[] = [
  "manifest",
  "layout",
  "agent-skills",
  "security",
  "architecture",
  "dependencies",
  "env",
  "toolchain",
  "product-docs",
];

function summarize(diagnostics: readonly StructureDiagnostic[]): CheckSummary {
  let errors = 0;
  let warnings = 0;
  let info = 0;
  let autoFixable = 0;
  for (const d of diagnostics) {
    if (d.severity === "error") errors += 1;
    else if (d.severity === "warn") warnings += 1;
    else info += 1;
    if (d.autoFixable) autoFixable += 1;
  }
  return { errors, warnings, info, autoFixable };
}

function appendExternalLoadErrors(
  report: ProjectCheckReport,
  errors: readonly string[],
  strict: boolean,
): ProjectCheckReport {
  if (errors.length === 0 || !report.isZealakitProject) return report;
  const existingMessages = new Set(report.diagnostics.map((d) => d.message));
  const extra: StructureDiagnostic[] = [];
  for (const message of errors) {
    if (existingMessages.has(message)) continue;
    extra.push({
      code: "MANIFEST_EXTERNAL_LOAD_ERROR",
      category: "manifest",
      severity: "warn",
      rule: "external-recipe-resolvable",
      path: "zealakit.json",
      message,
      fixHint: "Pass `--trust-external` to fetch uncached GitHub recipes or verify path.",
      autoFixable: false,
    });
  }
  if (extra.length === 0) return report;
  const diagnostics = [...report.diagnostics, ...extra];
  const summary = summarize(diagnostics);
  return {
    ...report,
    diagnostics,
    summary,
    ok: summary.errors === 0 && (!strict || summary.warnings === 0),
  };
}

function formatDiagnosticLine(d: StructureDiagnostic, prefix?: string): string[] {
  const tag =
    d.severity === "error"
      ? pc.red("[ERR]")
      : d.severity === "warn"
        ? pc.yellow("[WARN]")
        : pc.cyan("[INFO]");
  const loc = d.path
    ? pc.dim(` (${prefix ? `${prefix}/` : ""}${d.path})`)
    : prefix
      ? pc.dim(` (${prefix})`)
      : "";
  const fixTag = d.autoFixable ? pc.green(" [auto-fixable]") : "";
  const lines = [`  ${tag} ${d.code}${loc}: ${d.message}${fixTag}`];
  if (d.fixHint) lines.push(`         ${pc.dim(`fix: ${d.fixHint}`)}`);
  return lines;
}

function formatCheckHuman(
  report: ProjectCheckReport & { stack?: Record<string, ProjectCheckReport> },
): string {
  const lines: string[] = [];
  lines.push(pc.bold("Zealakit Structure & Compliance Check"));
  lines.push(`  Directory: ${report.dir}`);
  if (report.manifest) {
    lines.push(
      `  Manifest:  ${report.manifest.template} (${report.manifest.ecosystem}) + ${report.manifest.recipes.length} recipe(s)`,
    );
  }
  if (report.strict) lines.push("  Mode:      strict (warnings treated as errors)");

  const emitGrouped = (diagnostics: readonly StructureDiagnostic[], prefix?: string): void => {
    for (const category of CATEGORY_ORDER) {
      const items = diagnostics.filter((d) => d.category === category);
      if (items.length === 0) continue;
      lines.push("", pc.bold(prefix ? `[${prefix}] ${category}` : category));
      for (const item of items) lines.push(...formatDiagnosticLine(item, prefix));
    }
  };

  if (report.stack) {
    const memberDiags = new Set<StructureDiagnostic>(
      Object.values(report.stack).flatMap((m) => m.diagnostics),
    );
    const rootDiags = report.diagnostics.filter((d) => !memberDiags.has(d));
    if (rootDiags.length > 0) {
      emitGrouped(rootDiags, "root");
    }
    for (const [appName, member] of Object.entries(report.stack)) {
      if (member.diagnostics.length === 0) {
        lines.push("", pc.bold(`[${appName}]`), `  ${pc.green("✔")} All compliance checks passed.`);
      } else {
        emitGrouped(member.diagnostics, appName);
      }
    }
  } else if (report.diagnostics.length === 0) {
    lines.push("", `  ${pc.green("✔")} All compliance checks passed.`);
  } else {
    emitGrouped(report.diagnostics);
  }

  if (report.appliedFixes && report.appliedFixes.length > 0) {
    lines.push("", pc.bold("Applied fixes:"));
    for (const fix of report.appliedFixes) {
      lines.push(
        `  ${pc.green("✔")} ${fix.code}${fix.path ? ` (${fix.path})` : ""}: ${fix.action}`,
      );
    }
  }

  lines.push(
    "",
    `Summary: ${report.summary.errors} error(s), ${report.summary.warnings} warning(s), ${report.summary.info} info (${report.summary.autoFixable} auto-fixable)`,
    report.ok ? pc.green("Status: PASS") : pc.red("Status: FAIL"),
  );
  return lines.join("\n");
}

function exitUsage(reason: string, resolution: string, json: boolean): never {
  if (json) {
    emitJsonError("usage", [reason]);
    process.exit(ExitCode.USAGE);
  }
  failDiagnostic({ title: "Invalid usage", reason, resolution }, ExitCode.USAGE);
}

export async function runCheck(
  dirArg: string | undefined,
  options: CheckCommandOptions = {},
): Promise<void> {
  const json = options.json === true;
  const strict = options.strict === true;
  const fix = options.fix === true;
  const force = options.force === true;
  const allowNetwork = options.trustExternal === true;
  const targetDir = path.resolve(dirArg ?? process.cwd());

  try {
    const stack = readStackManifest(targetDir);
    let output: CheckCommandJsonOutput;

    if (stack) {
      if (!stack.ok) {
        const diagnostics: StructureDiagnostic[] = stack.errors.map((message) => ({
          code: "MANIFEST_INVALID",
          category: "manifest",
          severity: "error",
          rule: "stack-manifest-valid",
          path: "zealakit.json",
          message,
          fixHint: "Fix invalid fields in stack zealakit.json.",
          autoFixable: false,
        }));
        output = {
          schemaVersion: 1,
          ok: false,
          dir: targetDir,
          isZealakitProject: true,
          strict,
          summary: summarize(diagnostics),
          diagnostics,
        };
      } else {
        if (options.app && !Object.hasOwn(stack.manifest.stack, options.app)) {
          const available = Object.keys(stack.manifest.stack).join(", ") || "(none)";
          exitUsage(`Unknown app '${options.app}'.`, `Choose one of: ${available}`, json);
        }
        const rootAudit: SecurityScanReport = auditWorkspaceSkills(targetDir, {
          policy: loadSecurityPolicy(targetDir).policy,
        });
        const rootDiagnostics: StructureDiagnostic[] = [];
        for (const finding of rootAudit.findings) {
          rootDiagnostics.push({
            code: finding.ruleId,
            category: "security",
            severity: finding.severity === "block" ? "error" : finding.severity,
            rule: "workspace-skill-security",
            path: finding.path,
            message: `${finding.rationale} [${finding.excerpt}]`,
            fixHint:
              finding.severity === "block"
                ? `Inspect '${finding.path}' and remove the untrusted directive/script (or waive its exact contentHash in user config security.waivers after human review).`
                : undefined,
            autoFixable: false,
          });
        }

        if (fix && rootAudit.findings.some((f) => f.severity === "block")) {
          throw new ScaffoldValidationError(
            "Refusing `zealakit check --fix`: blocking security finding(s) detected in workspace root skills or agent docs.",
            rootDiagnostics
              .filter((d) => d.severity === "error")
              .map((d) => `${d.path}: ${d.message}`),
          );
        }

        const memberNames = options.app ? [options.app] : Object.keys(stack.manifest.stack);
        if (fix && !force) {
          const gitState = inspectGitWorktreeSafe(targetDir);
          if (gitState === "dirty" || gitState === "unsafe") {
            throw new ScaffoldValidationError(
              gitState === "unsafe"
                ? "Refusing `zealakit check --fix`: `.git/config` contains unsafe hook/filter directives."
                : "Refusing `zealakit check --fix`: git working tree has uncommitted changes.",
              ["Refusing `zealakit check --fix`: pass --force or commit changes first."],
            );
          }
          for (const appName of memberNames) {
            const preflightDir = stackMemberDir(targetDir, stack.manifest, appName);
            if (!preflightDir) continue;
            const memberGit = inspectGitWorktreeSafe(preflightDir);
            if (memberGit === "dirty" || memberGit === "unsafe") {
              throw new ScaffoldValidationError(
                memberGit === "unsafe"
                  ? `Refusing \`zealakit check --fix\`: '${appName}' .git/config contains unsafe hook/filter directives.`
                  : `Refusing \`zealakit check --fix\`: '${appName}' git working tree has uncommitted changes.`,
                ["Refusing `zealakit check --fix`: pass --force or commit changes first."],
              );
            }
          }
        }
        const stackReports: Record<string, ProjectCheckReport> = {};
        const allDiagnostics: StructureDiagnostic[] = [...rootDiagnostics];
        const allFixes: AppliedStructureFix[] = [];
        let rootDocAudit: DocAuditSummary | undefined;

        if (stack.manifest.disciplines && stack.manifest.disciplines.length > 0) {
          const discResult = runDisciplineCheckAnalyzers(
            targetDir,
            stack.manifest.disciplines,
            stack.manifest.docCheck,
            strict,
          );
          allDiagnostics.push(...discResult.diagnostics);
          rootDocAudit = discResult.docAudit;
        }

        for (const appName of memberNames) {
          const memberDir = stackMemberDir(targetDir, stack.manifest, appName);
          if (!memberDir) {
            const diag: StructureDiagnostic = {
              code: "LAYOUT_RULE_VIOLATION",
              category: "layout",
              severity: "error",
              rule: "stack-member-inside-root",
              path: stack.manifest.stack[appName]?.dir,
              message: `Stack member '${appName}' resolves outside the stack root.`,
              autoFixable: false,
            };
            const memberReport: ProjectCheckReport = {
              schemaVersion: 1,
              ok: false,
              dir: targetDir,
              isZealakitProject: false,
              strict,
              summary: summarize([diag]),
              diagnostics: [diag],
            };
            stackReports[appName] = memberReport;
            allDiagnostics.push(diag);
            continue;
          }
          const extLoad = await loadProjectExternals(memberDir, {
            allowNetwork,
            trustExternal: options.trustExternal === true,
          });
          const secPolicy = loadSecurityPolicy(memberDir).policy;
          let memberReport = checkProjectStructure(memberDir, {
            strict,
            fix,
            force: fix ? true : force,
            securityPolicy: secPolicy,
          });
          memberReport = appendExternalLoadErrors(memberReport, extLoad.errors, strict);
          stackReports[appName] = memberReport;
          allDiagnostics.push(...memberReport.diagnostics);
          if (memberReport.appliedFixes) allFixes.push(...memberReport.appliedFixes);
        }

        const summary = summarize(allDiagnostics);
        output = {
          schemaVersion: 1,
          ok:
            summary.errors === 0 &&
            (!strict || summary.warnings === 0) &&
            Object.values(stackReports).every((m) => m.ok),
          dir: targetDir,
          isZealakitProject: true,
          strict,
          summary,
          diagnostics: allDiagnostics,
          ...(rootDocAudit ? { docAudit: rootDocAudit } : {}),
          stack: stackReports,
          ...(fix ? { appliedFixes: allFixes } : {}),
        };
      }
    } else {
      if (options.app) {
        exitUsage(
          "--app is only supported inside a zealakit stack workspace.",
          "Run without --app or from a stack root directory.",
          json,
        );
      }
      const extLoad = await loadProjectExternals(targetDir, {
        allowNetwork,
        trustExternal: options.trustExternal === true,
      });
      const secPolicy = loadSecurityPolicy(targetDir).policy;
      let report = checkProjectStructure(targetDir, {
        strict,
        fix,
        force,
        securityPolicy: secPolicy,
      });
      report = appendExternalLoadErrors(report, extLoad.errors, strict);
      output = report;
    }

    if (json) {
      emitJson(output);
    } else if ("schemaVersion" in output) {
      printInfo(formatCheckHuman(output));
    }
    process.exit(output.ok ? ExitCode.OK : ExitCode.VALIDATION);
  } catch (error) {
    if (error instanceof ScaffoldValidationError) {
      const messages = error.errors.length > 0 ? error.errors : [error.message];
      if (json) {
        emitJsonError("validation", messages);
      } else {
        printValidationErrors(messages);
      }
      process.exit(ExitCode.VALIDATION);
    }
    const message = error instanceof Error ? error.message : String(error);
    if (json) {
      emitJsonError("internal", [message]);
    } else {
      printError(message);
    }
    process.exit(ExitCode.INTERNAL);
  }
}

export function registerCheckCommand(program: Command): void {
  program
    .command("check [dir]")
    .description(
      "Verify project structure, agent skills, dependencies, and env against zealakit.json",
    )
    .option("--json", "Machine-readable JSON matching schema/check.schema.json")
    .option("--strict", "Treat warnings as failures (exit 3)")
    .option(
      "--fix",
      "Auto-fix safe structural issues (symlinks, agent entries, skills, docs checker)",
    )
    .option("--force", "Allow --fix inside a dirty git working tree")
    .option("--app <name>", "Check a single member app in a stack workspace")
    .option(
      "--trust-external",
      "Allow network fetch of uncached external recipes referenced by zealakit.json",
    )
    .action(async (dir: string | undefined, options: CheckCommandOptions) => {
      await runCheck(dir, options);
    });
}
