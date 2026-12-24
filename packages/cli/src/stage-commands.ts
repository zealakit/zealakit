import fs from "node:fs";
import path from "node:path";

import {
  type AnalyticDomain,
  type AnalyticStageId,
  type AnalyzeFocus,
  auditWorkspaceSkills,
  buildStagePacket,
  checkProjectStructure,
  ExitCode,
  getTemplate,
  inspectGitWorktreeSafe,
  listLoadedSatellites,
  readProjectManifest,
  renderPromptPacket,
  resolveYieldDecision,
  type StagePacket,
  writeStagedFile,
} from "@zealakit/core/internal";
import type { Command } from "commander";

import { loadYieldPolicy } from "./config.js";
import { emitJson, emitJsonError } from "./json-output.js";
import { printError, printInfo } from "./output.js";

export type StageCommandOptions = {
  json?: boolean;
  prompt?: boolean;
  init?: boolean;
  cwd?: string;
  domain?: string;
  focus?: string;
  lastErrors?: string;
  forceZealakit?: boolean;
  hostCapabilities?: string;
  config?: string;
};

function starterDocBody(stage: AnalyticStageId, targetRel: string): string {
  const idBase = path
    .basename(targetRel, ".md")
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, "-");
  const docTypeMap: Record<AnalyticStageId, string> = {
    analyze: targetRel.endsWith("gdd.md")
      ? "gdd"
      : targetRel.endsWith("data-events.md")
        ? "data-events"
        : targetRel.endsWith("prd.md")
          ? "prd"
          : targetRel.endsWith("spec.md")
            ? "spec"
            : "brd",
    plan: "plan",
    review: "review-report",
    uxui: "ux-spec",
  };
  const docType = docTypeMap[stage];
  const title = `Draft ${path.basename(targetRel, ".md")}`;
  const sections: Record<string, string[]> = {
    brd: ["Executive Contract", "Goals & Non-Goals"],
    spec: ["Executive Contract", "Architecture"],
    gdd: ["Executive Contract", "Core Game Loop", "Control Manifest", "Asset & Budget Spec"],
    prd: [
      "Problem Statement",
      "Goals & Non-Goals",
      "Actors & Permissions",
      "Flows & Edge Cases",
      "Requirements",
      "Acceptance Criteria",
      "Traceability Matrix",
      "Facts, Assumptions & Open Questions",
    ],
    "data-events": [
      "Entities & Data Dictionary",
      "Domain & Analytics Events",
      "Facts, Assumptions & Open Questions",
    ],
    plan: ["Executive Contract", "Phases & Tasks"],
    "review-report": [
      "Executive Contract",
      "Executive Verdict",
      "Security Findings",
      "Doc & Spec Traceability",
      "Quality & Test Matrix",
      "Performance Budgets",
      "Remaining Risks & Unverified Items",
    ],
    "ux-spec": [
      "Overview & Surface Context",
      "Component & Slot Map",
      "State Matrix",
      "Accessibility & Keyboard",
      "Microcopy & Flows",
    ],
  };
  const body = (sections[docType] ?? ["Executive Contract"])
    .map((h) => `## ${h}\n\nTBD(@owner)\n`)
    .join("\n");
  return `---\nschemaVersion: 1\ndocType: ${docType}\nid: DOC-${idBase}\ntitle: ${title}\nstatus: draft\n---\n\n${body}`;
}

function buildReviewSummary(
  cwd: string,
  failureLoopHint?: string,
): {
  verdict: "Pass" | "Warn" | "Fail";
  codeCheck: "ran" | "skipped";
  skillAuditVerdict: string;
  gitState: string;
  commandsRun: string[];
  missingPacks: string[];
  yagniCheckRequired: true;
  failureLoopHint?: string;
  checkOk?: boolean;
} {
  const skillAudit = auditWorkspaceSkills(cwd);
  const gitState = inspectGitWorktreeSafe(cwd);
  const allSats = listLoadedSatellites({ fromMetaUrl: import.meta.url });
  const codingSat = allSats.find((s) => s.id === "coding");
  const missingPacks = allSats.filter((s) => !s.installed).map((s) => s.packageName);
  const manifest = readProjectManifest(cwd);
  const commandsRun = ["zealakit skill audit --json"];
  let codeCheck: "ran" | "skipped" = "skipped";
  let checkOk: boolean | undefined;

  if (manifest?.ok && (codingSat?.installed || getTemplate(manifest.manifest.template))) {
    const checkReport = checkProjectStructure(cwd, { strict: true });
    commandsRun.push("zealakit check --strict --json");
    codeCheck = "ran";
    checkOk = checkReport.ok;
  }

  let verdict: "Pass" | "Warn" | "Fail" = "Pass";
  if (skillAudit.verdict === "block" || checkOk === false) verdict = "Fail";
  else if (skillAudit.verdict === "warn" || (manifest?.ok && codeCheck === "skipped")) {
    verdict = "Warn";
  }

  return {
    verdict,
    codeCheck,
    skillAuditVerdict: skillAudit.verdict,
    gitState,
    commandsRun,
    missingPacks,
    yagniCheckRequired: true,
    ...(failureLoopHint ? { failureLoopHint } : {}),
    ...(checkOk !== undefined ? { checkOk } : {}),
  };
}

function runStageCommand(stage: AnalyticStageId, options: StageCommandOptions): void {
  const cwd = path.resolve(options.cwd ?? process.cwd());
  try {
    const yieldPolicy = loadYieldPolicy(cwd, process.env, options.config);
    const hostCaps = (options.hostCapabilities ?? "")
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
    const yieldDecision = resolveYieldDecision({
      stage,
      command: `/zlk-${stage}`,
      explicitForceZealakit: options.forceZealakit === true,
      configMode: yieldPolicy.modes[stage],
      configSource: yieldPolicy.sources[stage],
      hostCapabilityMatch: hostCaps.find((cap) => cap === stage) ?? undefined,
      hostCapabilitySource: "auto-runtime",
      ignoredProjectEscalation: yieldPolicy.ignoredProjectEscalation,
    });

    const domain: AnalyticDomain = options.domain === "game" ? "game" : "software";
    if (options.domain && options.domain !== "software" && options.domain !== "game") {
      const msg = `Invalid --domain '${options.domain}'. Expected "software" or "game".`;
      if (options.json) emitJsonError("usage", [msg]);
      else printError(msg);
      process.exitCode = ExitCode.USAGE;
      return;
    }

    const validFocuses = new Set<string>(["brd", "prd", "gdd", "all"]);
    if (options.focus && !validFocuses.has(options.focus)) {
      const msg = `Invalid --focus '${options.focus}'. Expected "brd", "prd", "gdd", or "all".`;
      if (options.json) emitJsonError("usage", [msg]);
      else printError(msg);
      process.exitCode = ExitCode.USAGE;
      return;
    }
    const resolvedFocus: AnalyzeFocus | undefined =
      stage === "analyze"
        ? ((options.focus as AnalyzeFocus | undefined) ?? (domain === "game" ? "gdd" : "all"))
        : undefined;

    let lastErrorsText: string | undefined;
    if (options.lastErrors) {
      const errPath = path.resolve(cwd, options.lastErrors);
      if (fs.existsSync(errPath)) {
        const stat = fs.lstatSync(errPath);
        if (!stat.isSymbolicLink() && stat.isFile() && stat.size <= 64 * 1024) {
          lastErrorsText = fs.readFileSync(errPath, "utf-8");
        }
      }
    }

    const packet: StagePacket = buildStagePacket(stage, cwd, yieldDecision, {
      domain,
      focus: resolvedFocus,
      lastErrorsText,
    });
    const writtenFiles: string[] = [];

    if (options.init) {
      for (const rel of packet.targetArtifacts) {
        const abs = path.join(cwd, rel);
        try {
          fs.lstatSync(abs);
          continue;
        } catch (err) {
          if ((err as NodeJS.ErrnoException).code !== "ENOENT") continue;
        }
        writeStagedFile(cwd, rel, starterDocBody(stage, rel));
        writtenFiles.push(rel);
      }
    }

    const review = stage === "review" ? buildReviewSummary(cwd, packet.failureLoopHint) : undefined;

    if (options.json) {
      emitJson({
        ...packet,
        ...(writtenFiles.length > 0 ? { writtenFiles } : {}),
        ...(review ? { review, assuranceSummary: review } : {}),
      });
      return;
    }

    if (options.prompt) {
      process.stdout.write(renderPromptPacket(packet));
      return;
    }

    if (yieldDecision.notice) {
      printInfo(yieldDecision.notice);
    }
    printInfo(renderPromptPacket(packet).trimEnd());
    if (review) {
      printInfo(
        `Review verdict: ${review.verdict} (codeCheck=${review.codeCheck}, skillAudit=${review.skillAuditVerdict}, git=${review.gitState})`,
      );
    }
    if (writtenFiles.length > 0) {
      printInfo(`Created starter artifact(s): ${writtenFiles.join(", ")}`);
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (options.json) emitJsonError("internal", [message]);
    else printError(message);
    process.exitCode = ExitCode.INTERNAL;
  }
}

function attachStageFlags(cmd: Command): Command {
  return cmd
    .option("--json", "Print machine-readable Stage Packet JSON")
    .option("--prompt", "Print standalone prompt packet suitable for piping")
    .option("--init", "Create missing starter artifact(s) under docs/product/ without overwriting")
    .option("--cwd <dir>", "Target workspace directory (default: current directory)")
    .option("--domain <mode>", 'Analysis domain profile ("software" or "game")')
    .option("--last-errors <file>", "Read recent error log (<= 64 KiB) for failure-loop detection")
    .option("--force-zealakit", "Force Zealakit even if host capabilities match (like /zlk-*)")
    .option("--host-capabilities <list>", "Comma-separated active host capabilities for auto yield")
    .option("--config <file>", "Explicit config file override");
}

export function registerStageCommands(program: Command): void {
  attachStageFlags(
    program
      .command("analyze")
      .description(
        "Unified discovery & business analysis packet (offline, zero LLM; --focus brd|prd|gdd|all)",
      )
      .option("--focus <mode>", "Target artifact focus: brd, prd, gdd, or all (default: all)"),
  ).action((options: StageCommandOptions) => {
    runStageCommand("analyze", options);
  });

  const descriptions: Record<"plan" | "review", string> = {
    plan: "Product Factory phased plan packet & starter plan.md (not scaffold --dry-run)",
    review: "Offline review audit combining check, skill audit, and git state (review-report.md)",
  };

  for (const stage of ["plan", "review"] as const) {
    attachStageFlags(program.command(stage).description(descriptions[stage])).action(
      (options: StageCommandOptions) => {
        runStageCommand(stage, options);
      },
    );
  }
}
