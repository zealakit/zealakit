import fs from "node:fs";
import path from "node:path";

import {
  checkProjectDeps,
  DEFAULT_DEPS_TTL_MS,
  DEPS_ECOSYSTEMS,
  type DepsCheckReport,
  type DepsEcosystem,
  type DepsPlanReport,
  ExitCode,
  parseTtlDuration,
  planProjectDepsUpgrade,
  type RnDirectoryCheckReport,
  sanitizeExcerpt,
} from "@zealakit/core/internal";
import type { Command } from "commander";
import pc from "picocolors";

import { emitJson, emitJsonError, jsonErrorCodeForExit } from "./json-output.js";
import { printError, printInfo, printValidationErrors } from "./output.js";

export type DepsCommandOptions = {
  scope?: string;
  onlyMajor?: boolean;
  offline?: boolean;
  ttl?: string;
  force?: boolean;
  json?: boolean;
  rnCompat?: boolean;
  outOfTree?: boolean;
};

function failCli(json: boolean, code: ExitCode, messages: string[]): never {
  if (json) {
    emitJsonError(jsonErrorCodeForExit(code), messages);
  } else if (code === ExitCode.INTERNAL) {
    for (const message of messages) printError(message);
  } else {
    printValidationErrors(messages);
  }
  process.exit(code);
}

function parseScopes(raw: string | undefined, json: boolean): DepsEcosystem[] | undefined {
  if (!raw || raw.trim() === "") return undefined;
  const parts = raw
    .split(",")
    .map((p) => p.trim().toLowerCase())
    .filter(Boolean);
  const valid: DepsEcosystem[] = [];
  for (const part of parts) {
    if (!(DEPS_ECOSYSTEMS as readonly string[]).includes(part)) {
      failCli(json, ExitCode.USAGE, [
        `Unknown --scope value '${part}'. Valid ecosystems: ${DEPS_ECOSYSTEMS.join(", ")}.`,
      ]);
    }
    valid.push(part as DepsEcosystem);
  }
  return valid.length > 0 ? [...new Set(valid)] : undefined;
}

function resolveTtlMs(raw: string | undefined, json: boolean): number {
  if (raw === undefined) return DEFAULT_DEPS_TTL_MS;
  const parsed = parseTtlDuration(raw);
  if (parsed === null) {
    failCli(json, ExitCode.USAGE, [
      `Invalid --ttl '${raw}'. Use integer days (e.g. 7) or suffixed duration (e.g. 30m, 12h, 7d).`,
    ]);
  }
  return parsed;
}

function resolveTargetDir(dir: string | undefined, json: boolean): string {
  const target = path.resolve(dir ?? process.cwd());
  try {
    if (!fs.statSync(target).isDirectory()) {
      failCli(json, ExitCode.VALIDATION, [`Target path '${target}' is not a directory.`]);
    }
  } catch {
    failCli(json, ExitCode.VALIDATION, [`Target directory '${target}' does not exist.`]);
  }
  return target;
}

function printCheckReport(report: DepsCheckReport): void {
  const { summary } = report;
  printInfo(
    pc.bold(
      `Dependencies Check (read-only · scopes: ${report.scopes.join(", ") || "none"}${report.offline ? " · offline" : ""}):`,
    ),
  );
  printInfo(
    `  total=${summary.total} patch=${summary.patch} minor=${summary.minor} major=${summary.major} prerelease=${summary.prerelease} upToDate=${summary.upToDate} deprecated=${summary.deprecated}`,
  );
  if (report.fallbackUsed) {
    printInfo(
      pc.yellow(
        report.rateLimited
          ? "  Notice: registry rate limit (HTTP 429) hit; fallback metadata shown."
          : "  Notice: offline/stale-cache fallback used for one or more packages.",
      ),
    );
  }
  if (report.preInstallGate.status !== "pass") {
    printInfo(
      pc.yellow(
        `  Pre-install security gate: ${report.preInstallGate.status.toUpperCase()} (${report.preInstallGate.summary.total} finding(s)) — review before upgrading.`,
      ),
    );
  }
  const updates = report.items.filter(
    (item) => item.updateKind !== "up-to-date" || item.deprecated !== null,
  );
  for (const item of updates) {
    const depFlag = item.deprecated ? pc.red(" [deprecated]") : "";
    const lockFlag = item.lockstepGroup
      ? pc.magenta(` [${sanitizeExcerpt(item.lockstepGroup, 120)}]`)
      : "";
    const scriptFlag =
      Object.keys(item.lifecycleScripts).length > 0
        ? pc.yellow(
            ` [lifecycle: ${sanitizeExcerpt(Object.keys(item.lifecycleScripts).join(","), 120)}]`,
          )
        : "";
    printInfo(
      `  ${pc.cyan(sanitizeExcerpt(item.dependency, 120))} (${sanitizeExcerpt(item.location, 120)}) ${sanitizeExcerpt(item.currentVersion ?? item.declared, 64)} → ${sanitizeExcerpt(item.latestVersion ?? "?", 64)} [${item.updateKind}]${depFlag}${lockFlag}${scriptFlag} ${pc.dim(`(${item.source})`)}`,
    );
  }
}

function printPlanReport(plan: DepsPlanReport): void {
  printInfo(
    pc.bold(
      `Staged Upgrade Plan (read-only · ${plan.stageCount} stage(s) · explicit approval required):`,
    ),
  );
  for (const note of plan.notes) {
    printInfo(pc.dim(`  Note: ${sanitizeExcerpt(note, 240)}`));
  }
  if (plan.stages.length === 0) {
    printInfo(pc.green("  No upgrades planned."));
    return;
  }
  for (const stage of plan.stages) {
    const riskColor =
      stage.risk === "high"
        ? pc.red(stage.risk)
        : stage.risk === "medium"
          ? pc.yellow(stage.risk)
          : stage.risk === "review"
            ? pc.magenta(stage.risk)
            : pc.green(stage.risk);
    printInfo("");
    printInfo(
      `  ${pc.bold(`Stage ${stage.stage}: ${sanitizeExcerpt(stage.title, 160)}`)} [${riskColor}]`,
    );
    printInfo(`    ${pc.dim(sanitizeExcerpt(stage.rationale, 240))}`);
    for (const item of stage.items) {
      printInfo(
        `    - ${pc.cyan(sanitizeExcerpt(item.dependency, 120))} (${sanitizeExcerpt(item.location, 120)}): ${sanitizeExcerpt(item.currentVersion ?? item.declared, 64)} → ${sanitizeExcerpt(item.latestVersion ?? "?", 64)} [${item.updateKind}]`,
      );
    }
    printInfo(`    Verify: ${stage.verificationCommands.join(" && ")}`);
  }
}

function printRnDirectoryReport(report: RnDirectoryCheckReport): void {
  printInfo("");
  printInfo(
    pc.bold(
      `React Native Directory Compatibility (read-only · opt-in${report.offline ? " · offline" : ""}):`,
    ),
  );
  printInfo(
    `  found=${report.summary.found}/${report.summary.total} newArch=${report.summary.newArchCompatible} ok/${report.summary.newArchIncompatible} blocked expoGo=${report.summary.expoGoCompatible} ok/${report.summary.expoGoIncompatible} dev-client configPlugin=${report.summary.withConfigPlugin} swiftPM=${report.summary.swiftPmReady} unmaintained=${report.summary.unmaintained}`,
  );
  if (report.preInstallGate.status !== "pass") {
    printInfo(
      pc.yellow(
        `  RN Directory pre-install gate: ${report.preInstallGate.status.toUpperCase()} (${report.preInstallGate.summary.total} finding(s)) — review before installing.`,
      ),
    );
  }
  for (const pkg of report.packages) {
    if (!pkg.found) {
      printInfo(
        `  ${pc.dim(sanitizeExcerpt(pkg.packageName, 120))} (${pkg.source})${pkg.error ? ` — ${sanitizeExcerpt(pkg.error, 160)}` : ""}`,
      );
      continue;
    }
    const platforms = [
      pkg.platforms.ios ? "ios" : null,
      pkg.platforms.android ? "android" : null,
      pkg.platforms.web ? "web" : null,
      ...(report.includeOutOfTree && pkg.platforms.outOfTree
        ? Object.entries(pkg.platforms.outOfTree)
            .filter(([, supported]) => supported)
            .map(([name]) => name)
        : []),
    ]
      .filter(Boolean)
      .join(",");
    const newArch =
      pkg.compatibility.newArchitecture === null
        ? "unknown"
        : String(pkg.compatibility.newArchitecture);
    const expoGo =
      pkg.compatibility.expoGo === null
        ? "unknown"
        : pkg.compatibility.expoGo
          ? "yes"
          : "dev-client";
    const plugin =
      pkg.compatibility.configPlugin === null
        ? "unknown"
        : pkg.compatibility.configPlugin
          ? "yes"
          : "no";
    const swift =
      pkg.compatibility.swiftPM === null ? "unknown" : pkg.compatibility.swiftPM ? "yes" : "no";
    const unmaintainedFlag = pkg.maintenance.unmaintained ? pc.red(" [unmaintained]") : "";
    const altFlag =
      pkg.maintenance.alternatives.length > 0
        ? pc.yellow(` [alt: ${sanitizeExcerpt(pkg.maintenance.alternatives.join(", "), 120)}]`)
        : "";
    printInfo(
      `  ${pc.cyan(sanitizeExcerpt(pkg.packageName, 120))} [${platforms || "none"}] newArch=${newArch} expoGo=${expoGo} configPlugin=${plugin} swiftPM=${swift}${unmaintainedFlag}${altFlag} ${pc.dim(`(${pkg.source})`)}`,
    );
  }
}

async function executeDepsCommand(
  mode: "check" | "plan",
  dir: string | undefined,
  options: DepsCommandOptions,
): Promise<void> {
  const json = options.json === true;
  if (mode === "check" && options.outOfTree && !options.rnCompat) {
    failCli(json, ExitCode.USAGE, ["--out-of-tree requires --rn-compat."]);
  }
  const targetDir = resolveTargetDir(dir, json);
  const scopes = parseScopes(options.scope, json);
  const ttlMs = resolveTtlMs(options.ttl, json);
  const report = await checkProjectDeps(targetDir, {
    scopes,
    onlyMajor: options.onlyMajor === true,
    offline: options.offline === true,
    ttlMs,
    force: options.force === true,
    rnCompat: mode === "check" && options.rnCompat === true,
    includeOutOfTree: mode === "check" && options.outOfTree === true,
  });

  if (mode === "check") {
    if (json) {
      emitJson(report);
    } else {
      printCheckReport(report);
      if (report.rnDirectory) printRnDirectoryReport(report.rnDirectory);
    }
  } else {
    const plan = planProjectDepsUpgrade(report);
    if (json) emitJson(plan);
    else printPlanReport(plan);
  }
  process.exit(ExitCode.OK);
}

/** `zealakit deps <check|plan>` — read-only dependency audit and staged upgrade planning. */
export function registerDepsCommands(program: Command): void {
  const deps = program
    .command("deps")
    .description(
      "Inspect library versions, classify updates, and generate read-only staged upgrade plans",
    );

  const attachFlags = (cmd: Command): Command =>
    cmd
      .option(
        "--scope <ecosystems>",
        `Comma-separated ecosystems to scan: ${DEPS_ECOSYSTEMS.join(", ")}`,
      )
      .option("--only-major", "Show only major breaking updates")
      .option("--offline", "Skip network queries and use cached/offline fallback")
      .option("--ttl <duration>", "Override cache TTL (days e.g. 7, or 30m / 12h / 7d)")
      .option("--force", "Bypass fresh TTL cache and query upstream")
      .option("--json", "Deterministic machine-readable JSON output");

  attachFlags(
    deps
      .command("check [dir]")
      .description(
        "Scan manifests/lockfiles and classify available updates (patch/minor/major/prerelease)",
      )
      .option(
        "--rn-compat",
        "Opt-in read-only React Native Directory compatibility check for Node dependencies",
      )
      .option(
        "--out-of-tree",
        "With --rn-compat: include out-of-tree platforms (macos, windows, tvos, visionos, fireos)",
      ),
  ).action(async (dir: string | undefined, options: DepsCommandOptions) => {
    await executeDepsCommand("check", dir, options);
  });

  attachFlags(
    deps
      .command("plan [dir]")
      .description("Generate a risk-ordered, read-only staged upgrade plan with verify commands"),
  ).action(async (dir: string | undefined, options: DepsCommandOptions) => {
    await executeDepsCommand("plan", dir, options);
  });
}
