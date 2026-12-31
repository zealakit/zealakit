import fs from "node:fs";
import path from "node:path";

import {
  type AnalyticDomain,
  type AnalyticStageId,
  type AnalyzeFocus,
  buildStagePacket,
  checkProductArtifacts,
  initProductArtifacts,
  inspectProductArtifacts,
  ProductArtifactError,
  recordProductArtifact,
  ExitCode,
  renderPromptPacket,
  resolveYieldDecision,
  type ReviewDispatchSummary,
  type ReviewIsolationMode,
  type ReviewMode,
  runDeterministicReview,
  type StagePacket,
  UsageValidationError,
  writeStagedFile,
} from "@zealakit/core/internal";
import { readTextInsideRoot } from "@zealakit/zlk-sdk/fs";
import type { Command } from "commander";

import { loadYieldPolicy } from "./config.js";
import { emitJson, emitJsonError } from "./json-output.js";
import { printError, printInfo } from "./output.js";

export type StageCommandOptions = {
  json?: boolean;
  prompt?: boolean;
  init?: boolean;
  split?: boolean;
  cwd?: string;
  domain?: string;
  focus?: string;
  lastErrors?: string;
  forceZealakit?: boolean;
  hostCapabilities?: string;
  config?: string;
  target?: string[];
  mode?: string;
  isolation?: string;
  maxAgents?: string;
  initArtifacts?: string;
  checkArtifacts?: boolean;
  recordArtifact?: string;
  approveCreative?: boolean;
  feature?: string;
  dryRun?: boolean;
};

function starterDocBody(
  stage: AnalyticStageId,
  targetRel: string,
  isolationStamp = "Context Isolation: Fallback (Single-Pass)",
): string {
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
    .map((h) => {
      if (docType === "review-report" && h === "Executive Contract") {
        return `## ${h}\n\n${isolationStamp}\nTBD(@owner)\n`;
      }
      return `## ${h}\n\nTBD(@owner)\n`;
    })
    .join("\n");
  return `---\nschemaVersion: 1\ndocType: ${docType}\nid: DOC-${idBase}\ntitle: ${title}\nstatus: draft\n---\n\n${body}`;
}

function starterSplitMasterPlanBody(): string {
  return [
    "---",
    "schemaVersion: 1",
    "docType: plan",
    "id: DOC-PLAN-MASTER",
    "title: Master Implementation Plan",
    "status: draft",
    "---",
    "",
    "## Executive Contract",
    "",
    "TBD(@owner)",
    "",
    "## Dependency Graph",
    "",
    "```mermaid",
    "flowchart LR",
    '    P01["01: Foundation"] --> P02["02: Next Workstream"]',
    "```",
    "",
    "## Child Plans",
    "",
    "| Order | File | Owner | Dependencies | Status |",
    "| :-: | :-- | :-- | :-- | :-: |",
    "| `01` | [01-foundation.md](./plans/01-foundation.md) | TBD(@owner) | — | `draft` |",
    "",
    "## Phases & Tasks",
    "",
    "See child plans under `docs/product/plans/`.",
    "",
  ].join("\n");
}

function starterSplitChildPlanBody(): string {
  return [
    "---",
    "schemaVersion: 1",
    "docType: plan",
    "id: DOC-PLAN-01-FOUNDATION",
    "title: Foundation Workstream",
    "status: draft",
    "---",
    "",
    "- **Owner:** TBD(@owner)",
    "- **Dependencies:** —",
    "- **File Boundaries:** TBD(@owner)",
    "- **Master Plan:** [../plan.md](../plan.md)",
    "",
    "## Phases & Tasks",
    "",
    "TBD(@owner)",
    "",
    "## Verification & Exit Gate",
    "",
    "TBD(@owner)",
    "",
  ].join("\n");
}

function compactAssuranceSummary(review: ReviewDispatchSummary) {
  return {
    verdict: review.verdict,
    codeCheck: review.codeCheck,
    skillAuditVerdict: review.skillAuditVerdict,
    gitState: review.gitState,
    commandsRun: review.commandsRun,
    missingPacks: review.missingPacks,
    yagniCheckRequired: review.yagniCheckRequired,
    ...(review.failureLoopHint ? { failureLoopHint: review.failureLoopHint } : {}),
    ...(review.checkOk !== undefined ? { checkOk: review.checkOk } : {}),
  };
}

function writeIfMissing(cwd: string, rel: string, content: string, writtenFiles: string[]): void {
  const abs = path.join(cwd, rel);
  try {
    fs.lstatSync(abs);
    return;
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== "ENOENT") return;
  }
  writeStagedFile(cwd, rel, content);
  writtenFiles.push(rel);
}

function runArtifactCommand(cwd: string, options: StageCommandOptions): boolean {
  const { initArtifacts, checkArtifacts, recordArtifact, feature, approveCreative, dryRun } =
    options;
  const selected = [
    initArtifacts !== undefined,
    checkArtifacts,
    recordArtifact !== undefined,
  ].filter(Boolean);
  if (!selected.length && !approveCreative && !dryRun && feature === undefined) return false;
  if (
    selected.length !== 1 ||
    options.init ||
    options.prompt ||
    (dryRun && initArtifacts === undefined) ||
    (approveCreative && recordArtifact === undefined) ||
    (checkArtifacts && !feature?.trim()) ||
    (!checkArtifacts && feature !== undefined)
  ) {
    throw new UsageValidationError(
      "Select one artifact action. Use --feature with --check-artifacts, --dry-run with --init-artifacts, or --approve-creative with --record-artifact.",
    );
  }
  if (initArtifacts !== undefined) {
    const entries = initProductArtifacts(cwd, initArtifacts, Boolean(dryRun));
    if (options.json) emitJson({ ok: true, dryRun: Boolean(dryRun), entries });
    else for (const entry of entries) printInfo(`${entry.id}: ${entry.path}`);
  } else if (recordArtifact !== undefined) {
    const artifact = recordProductArtifact(cwd, recordArtifact, Boolean(approveCreative));
    if (options.json) emitJson({ ok: true, artifact });
    else printInfo(`Verified ${artifact.id}: ${artifact.path}`);
  } else {
    const evidence = checkProductArtifacts(cwd, feature!);
    const ok = evidence.every(({ checks }) => checks.every(({ status }) => status === "pass"));
    if (options.json) emitJson({ ok, evidence });
    else
      for (const item of evidence) {
        for (const check of item.checks)
          printInfo(`${item.artifactId} [${check.status}] ${check.message}`);
      }
    if (!ok) process.exitCode = ExitCode.VALIDATION;
  }
  return true;
}

function runStageCommand(stage: AnalyticStageId, options: StageCommandOptions): void {
  const cwd = path.resolve(options.cwd ?? process.cwd());
  try {
    if (stage === "review" && runArtifactCommand(cwd, options)) return;
    const artifactStatus = stage === "review" ? inspectProductArtifacts(cwd) : undefined;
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

    let reviewMode: ReviewMode = "full";
    let reviewIsolation: ReviewIsolationMode = "auto";
    let maxAgents: number | undefined;
    if (stage === "review") {
      if (options.maxAgents !== undefined) {
        const trimmed = options.maxAgents.trim();
        const parsed = Number(trimmed);
        if (!/^\d+$/.test(trimmed) || !Number.isSafeInteger(parsed) || parsed < 1) {
          const msg = `Invalid --max-agents '${options.maxAgents}'. Expected a positive integer.`;
          if (options.json) emitJsonError("usage", [msg]);
          else printError(msg);
          process.exitCode = ExitCode.USAGE;
          return;
        }
        maxAgents = parsed;
      }
      if (options.mode && options.mode !== "full" && options.mode !== "lite") {
        const msg = `Invalid --mode '${options.mode}'. Expected "full" or "lite".`;
        if (options.json) emitJsonError("usage", [msg]);
        else printError(msg);
        process.exitCode = ExitCode.USAGE;
        return;
      }
      if (
        options.isolation &&
        options.isolation !== "auto" &&
        options.isolation !== "subagent" &&
        options.isolation !== "fallback"
      ) {
        const msg = `Invalid --isolation '${options.isolation}'. Expected "auto", "subagent", or "fallback".`;
        if (options.json) emitJsonError("usage", [msg]);
        else printError(msg);
        process.exitCode = ExitCode.USAGE;
        return;
      }
      reviewMode = (options.mode as ReviewMode | undefined) ?? "full";
      reviewIsolation = (options.isolation as ReviewIsolationMode | undefined) ?? "auto";
    }

    let lastErrorsText: string | undefined;
    if (options.lastErrors !== undefined) {
      if (!options.lastErrors.trim()) {
        throw new UsageValidationError("Invalid --last-errors '': path cannot be empty.");
      }
      try {
        lastErrorsText = readTextInsideRoot(cwd, options.lastErrors, {
          maxBytes: 64 * 1024,
          throwOnEscape: true,
        });
      } catch (err) {
        throw new UsageValidationError(
          `Invalid --last-errors '${options.lastErrors}': ${err instanceof Error ? err.message : String(err)}`,
        );
      }
    }

    const packet: StagePacket = buildStagePacket(stage, cwd, yieldDecision, {
      domain,
      focus: resolvedFocus,
      lastErrorsText,
    });
    const writtenFiles: string[] = [];

    // Run review validation before --init writes so invalid --target exits 2 with zero side effects.
    // Layer 0 security/manifest/license gates run unconditionally inside `review` (non-yieldable).
    const review =
      stage === "review"
        ? runDeterministicReview(cwd, {
            targets: options.target,
            mode: reviewMode,
            isolation: reviewIsolation,
            failureLoopHint: packet.failureLoopHint,
            maxAgents,
            env: process.env,
            fromMetaUrl: import.meta.url,
          })
        : undefined;

    if (options.init) {
      if (stage === "plan" && options.split) {
        writeIfMissing(cwd, "docs/product/plan.md", starterSplitMasterPlanBody(), writtenFiles);
        writeIfMissing(
          cwd,
          "docs/product/plans/01-foundation.md",
          starterSplitChildPlanBody(),
          writtenFiles,
        );
      } else {
        for (const rel of packet.targetArtifacts) {
          writeIfMissing(
            cwd,
            rel,
            starterDocBody(stage, rel, review?.isolation.stamp),
            writtenFiles,
          );
        }
      }
    }

    if (review?.verdict === "Fail") {
      process.exitCode = ExitCode.VALIDATION;
    }

    if (options.json) {
      emitJson({
        ...packet,
        ...(artifactStatus ? { artifactStatus } : {}),
        ...(writtenFiles.length > 0 ? { writtenFiles } : {}),
        ...(review ? { review, assuranceSummary: compactAssuranceSummary(review) } : {}),
      });
      return;
    }

    if (options.prompt) {
      process.stdout.write(
        renderPromptPacket(
          packet,
          review
            ? { isolationStamp: review.isolation.stamp, isolatedInputs: review.isolatedInputs }
            : undefined,
        ),
      );
      return;
    }

    if (yieldDecision.notice) {
      printInfo(yieldDecision.notice);
    }
    printInfo(
      renderPromptPacket(
        packet,
        review
          ? { isolationStamp: review.isolation.stamp, isolatedInputs: review.isolatedInputs }
          : undefined,
      ).trimEnd(),
    );
    if (review) {
      const modeNote = review.modeEscalated
        ? `mode=${review.effectiveMode} (escalated: ${review.escalationReason})`
        : `mode=${review.effectiveMode}`;
      printInfo(
        `Review verdict: ${review.verdict} (${modeNote}, codeCheck=${review.codeCheck}, skillAudit=${review.skillAuditVerdict}, git=${review.gitState})`,
      );
      if (review.isolation.note) {
        printInfo(review.isolation.note);
      }
      for (const f of review.findings.filter((item) => item.severity !== "P2").slice(0, 10)) {
        printInfo(`  [${f.severity}] ${f.symbolOrRuleId} ${f.file}: ${f.evidence}`);
      }
    }
    if (artifactStatus) {
      for (const item of artifactStatus) {
        printInfo(`Artifact ${item.id}: ${item.status} (${item.path}) ${item.reasons.join(" ")}`);
      }
    }
    if (writtenFiles.length > 0) {
      printInfo(`Created starter artifact(s): ${writtenFiles.join(", ")}`);
    }
  } catch (error) {
    if (error instanceof ProductArtifactError) {
      if (options.json) emitJsonError("validation", [error.message]);
      else printError(error.message);
      process.exitCode = ExitCode.VALIDATION;
      return;
    }
    if (error instanceof UsageValidationError) {
      if (options.json) emitJsonError("usage", [error.message]);
      else printError(error.message);
      process.exitCode = ExitCode.USAGE;
      return;
    }
    const message = error instanceof Error ? error.message : String(error);
    if (options.json) emitJsonError("internal", [message]);
    else printError(message);
    process.exitCode = ExitCode.INTERNAL;
  }
}

function collectTargets(value: string, previous: string[]): string[] {
  return [...previous, value];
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

  attachStageFlags(
    program
      .command("plan")
      .description("Product Factory phased plan packet & starter plan.md (not scaffold --dry-run)")
      .option(
        "--split",
        "With --init: scaffold master docs/product/plan.md + docs/product/plans/01-foundation.md",
      ),
  ).action((options: StageCommandOptions) => {
    runStageCommand("plan", options);
  });

  attachStageFlags(
    program
      .command("review")
      .option("--init-artifacts <id>", "Initialize the default artifact inventory for a feature")
      .option("--check-artifacts", "Write current technical evidence for the selected feature")
      .option("--record-artifact <id>", "Accept passing evidence for the current artifact bytes")
      .option("--feature <id>", "Feature to check")
      .option("--approve-creative", "Record human approval of the checked creative artifact")
      .option("--dry-run", "Preview the default artifact inventory without writing")
      .description(
        "Offline review audit combining security, manifest/license, doc/drift, check, and git state (review-report.md)",
      )
      .option(
        "--target <path>",
        "Explicit workspace-relative target path (repeatable)",
        collectTargets,
        [],
      )
      .option("--mode <mode>", 'Review depth: "full" or "lite" (default: full)')
      .option(
        "--isolation <mode>",
        'Context isolation attestation: "auto", "subagent", or "fallback" (default: auto)',
      )
      .option(
        "--max-agents <n>",
        "Hard cap on concurrent isolated review sub-agents (bounded by host RAM/CPU)",
      ),
  ).action((options: StageCommandOptions) => {
    runStageCommand("review", options);
  });
}
