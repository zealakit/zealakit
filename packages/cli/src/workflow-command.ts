import path from "node:path";

import {
  type AnalyticDomain,
  type AnalyzeFocus,
  buildWorkflowPacket,
  buildWorkflowSummary,
  DEFAULT_MODEL_LABEL,
  ExitCode,
  renderWorkflowPrompt,
  type ReviewIsolationMode,
  type ReviewMode,
  TASK_WEIGHTS,
  type TaskWeight,
  UsageValidationError,
  WORKFLOW_BRANCHES,
  type WorkflowBranch,
  WORKFLOW_GATE_MODES,
  type WorkflowGateMode,
  type WorkflowPacket,
} from "@zealakit/core/internal";
import { readTextInsideRoot } from "@zealakit/zlk-sdk/fs";
import type { Command } from "commander";

import { loadYieldPolicy } from "./config.js";
import { emitJson, emitJsonError } from "./json-output.js";
import { printError, printInfo } from "./output.js";

export type WorkflowCommandOptions = {
  branch?: string;
  summary?: boolean;
  feature?: string;
  steps?: string;
  spec?: string;
  coder?: string;
  model?: string;
  stepModels?: string;
  reviewDeep?: boolean;
  maxIterations?: string;
  iteration?: string;
  maxAgents?: string;
  taskWeight?: string;
  approve?: string[];
  gate?: string;
  approveEachStep?: boolean;
  userPrompt?: string;
  externalExport?: boolean;
  dryRun?: boolean;
  json?: boolean;
  prompt?: boolean;
  cwd?: string;
  domain?: string;
  focus?: string;
  mode?: string;
  isolation?: string;
  target?: string[];
  lastErrors?: string;
  forceZealakit?: boolean;
  hostCapabilities?: string;
  config?: string;
};

function collectCsvList(value: string, previous: string[]): string[] {
  return [...previous, value];
}

function parsePositiveIntOption(raw: string | undefined, flag: string): number | undefined {
  if (raw === undefined) return undefined;
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) {
    throw new UsageValidationError(`Invalid ${flag} '${raw}'. Expected a positive integer.`);
  }
  const value = Number(trimmed);
  if (!Number.isSafeInteger(value) || value < 1) {
    throw new UsageValidationError(`Invalid ${flag} '${raw}'. Expected >= 1.`);
  }
  return value;
}

function parseEnumOption<T extends string>(
  raw: string | undefined,
  flag: string,
  allowed: readonly T[],
): T | undefined {
  if (raw === undefined) return undefined;
  const trimmed = raw.trim();
  if (!trimmed || !(allowed as readonly string[]).includes(trimmed)) {
    throw new UsageValidationError(
      `Invalid ${flag} '${raw}'. Expected one of: ${allowed.join(", ")}.`,
    );
  }
  return trimmed as T;
}

function runWorkflowCommand(options: WorkflowCommandOptions, specArgs: string[] = []): void {
  const cwd = path.resolve(options.cwd ?? process.cwd());
  try {
    if (
      (options.summary &&
        (!options.feature?.trim() || options.feature.length > 64 || options.prompt)) ||
      (!options.summary && options.feature !== undefined)
    ) {
      throw new UsageValidationError(
        "Use --summary --feature <id> together. Summary supports human output or --json.",
      );
    }
    const branch: WorkflowBranch =
      parseEnumOption(options.branch, "--branch", WORKFLOW_BRANCHES) ?? "software";
    const domain: AnalyticDomain =
      parseEnumOption(options.domain, "--domain", ["software", "game"] as const) ?? "software";
    const focus = parseEnumOption(options.focus, "--focus", [
      "brd",
      "prd",
      "gdd",
      "all",
    ] as const) as AnalyzeFocus | undefined;
    const mode: ReviewMode =
      parseEnumOption(options.mode, "--mode", ["full", "lite"] as const) ?? "full";
    const isolation: ReviewIsolationMode =
      parseEnumOption(options.isolation, "--isolation", [
        "auto",
        "subagent",
        "fallback",
      ] as const) ?? "auto";
    const maxIterations = parsePositiveIntOption(options.maxIterations, "--max-iterations");
    const iteration = parsePositiveIntOption(options.iteration, "--iteration");
    const maxAgents = parsePositiveIntOption(options.maxAgents, "--max-agents");
    const taskWeight = parseEnumOption(
      options.taskWeight?.toLowerCase(),
      "--task-weight",
      TASK_WEIGHTS,
    ) as TaskWeight | undefined;
    const gate = parseEnumOption(options.gate?.toLowerCase(), "--gate", WORKFLOW_GATE_MODES) as
      | WorkflowGateMode
      | undefined;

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

    const yieldPolicy = loadYieldPolicy(cwd, process.env, options.config);
    const hostCaps = (options.hostCapabilities ?? "")
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);

    const positionalSpec = specArgs.join(" ").trim();
    const inlineSpec =
      [options.spec?.trim(), positionalSpec].filter(Boolean).join("; ") || undefined;

    const packet: WorkflowPacket = buildWorkflowPacket(cwd, {
      branch,
      steps: options.steps,
      spec: inlineSpec,
      coder: options.coder,
      model: options.model,
      stepModels: options.stepModels,
      reviewDeep: options.reviewDeep === true,
      configPath: options.config,
      maxIterations,
      iteration,
      maxAgents,
      taskWeight,
      approve: options.approve,
      gate,
      approveEachStep: options.approveEachStep === true,
      userPrompt: options.userPrompt,
      externalExport: options.externalExport === true,
      dryRun: options.dryRun === true,
      domain,
      focus,
      mode,
      isolation,
      targets: options.target,
      lastErrorsText,
      forceZealakit: options.forceZealakit === true,
      hostCapabilities: hostCaps,
      yieldModes: yieldPolicy.modes,
      yieldSources: yieldPolicy.sources,
      ignoredYieldEscalation: yieldPolicy.ignoredProjectEscalation,
      env: process.env,
      fromMetaUrl: import.meta.url,
    });

    if (options.summary) {
      const summary = buildWorkflowSummary(packet, options.feature!);
      if (!summary.ok) process.exitCode = ExitCode.VALIDATION;
      if (options.json) process.stdout.write(JSON.stringify(summary) + "\n");
      else printInfo(`${summary.status} · ${summary.refs[0]}\n${summary.nextAction}`);
      return;
    }

    if (!packet.ok) {
      process.exitCode = ExitCode.VALIDATION;
    }

    if (options.json) {
      emitJson(packet);
      return;
    }

    if (options.prompt) {
      process.stdout.write(renderWorkflowPrompt(packet));
      return;
    }

    printInfo(renderWorkflowPrompt(packet).trimEnd());
    if (!packet.ok && packet.haltReason) {
      printInfo(`Workflow halted (${packet.haltReason}). Exit code ${ExitCode.VALIDATION}.`);
    } else if (packet.ok && packet.haltReason === "missing-satellite") {
      printInfo(
        `Notice: missing satellite pack(s); grill user before installing (exit code ${ExitCode.OK}).`,
      );
    }
  } catch (error) {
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

export function registerWorkflowCommand(program: Command): void {
  program
    .command("workflow")
    .description(
      `Shared-analyze gated workflow across software and media/3D branches (read-only, zero-folder default, '${DEFAULT_MODEL_LABEL}' fallback)`,
    )
    .argument(
      "[spec...]",
      "Optional flexible inline step/model shorthand (supports -, ,, ;, |, ->, newlines)",
    )
    .option("--spec <text>", "Inline step/model shorthand or natural workflow prompt")
    .option(
      "--branch <mode>",
      'Workflow branch: "software", "media", or "both" (default: software)',
    )
    .option(
      "--steps <list>",
      "Comma-separated active steps (analyze,design,plan,coding,media,review,commit), 'all', or 'none' (unlisted steps default to 'none')",
    )
    .option("--coder <profile>", "Coder profile or profile/alias override")
    .option(
      "--model <id>",
      `Workflow-level model override (omitted or '${DEFAULT_MODEL_LABEL}' inherits host session)`,
    )
    .option("--step-models <map>", "Per-step model overrides (<step>=<model>,<step2>=<model2>)")
    .option("--review-deep", "Delegate review step to /zlk-review-deep instead of /zlk-review")
    .option("--max-iterations <n>", "Loop cap for coding/media <-> review (hard ceiling: 5)")
    .option("--iteration <n>", "Current stateless loop iteration (>= 1, default: 1)")
    .option(
      "--max-agents <n>",
      "Hard cap on concurrent sub-agents (still bounded by host RAM/CPU and ZEALAKIT_MAX_SUBAGENTS)",
    )
    .option(
      "--task-weight <tier>",
      'Task memory weight tier: "light", "standard", or "heavy" (default: inferred from active steps)',
    )
    .option(
      "--approve <gate>",
      "Explicitly approve a gate (commit, media-export, or step:<step>; repeatable or comma-separated)",
      collectCsvList,
      [],
    )
    .option(
      "--gate <mode>",
      'Step approval gate mode: "off" (default, non-stop) or "per-step" (pause after each active step)',
    )
    .option(
      "--approve-each-step",
      "Opt-in shorthand for --gate per-step (pause after each active step)",
    )
    .option(
      "--user-prompt <text>",
      "Optional user prompt text to detect explicit per-step confirmation intent",
    )
    .option(
      "--external-export",
      "Require explicit human approval gate before external/paid media or 3D exports",
    )
    .option("--dry-run", "Preview workflow plan without mutating workspace or creating dotfiles")
    .option("--summary", "Print a compact feature handoff")
    .option("--feature <id>", "Select the product context feature for the compact handoff")
    .option("--json", "Print machine-readable workflow JSON on stdout")
    .option("--prompt", "Print standalone prompt packet suitable for host agent handoff")
    .option("--cwd <dir>", "Target workspace directory (default: current directory)")
    .option("--domain <mode>", 'Analysis domain profile ("software" or "game")')
    .option("--focus <mode>", "Shared analyze focus: brd, prd, gdd, or all")
    .option("--mode <mode>", 'Deterministic review depth: "full" or "lite" (default: full)')
    .option(
      "--isolation <mode>",
      'Context isolation attestation: "auto", "subagent", or "fallback" (default: auto)',
    )
    .option(
      "--target <path>",
      "Explicit workspace-relative review target path (repeatable)",
      collectCsvList,
      [],
    )
    .option("--last-errors <file>", "Read recent error log (<= 64 KiB) for failure-loop detection")
    .option("--force-zealakit", "Force Zealakit even if host capabilities match")
    .option("--host-capabilities <list>", "Comma-separated active host capabilities for auto yield")
    .option("--config <file>", "Explicit config file override")
    .action((specArgs: string[], options: WorkflowCommandOptions) => {
      runWorkflowCommand(options, specArgs);
    });
}
