import fs from "node:fs";
import path from "node:path";

import {
  checkExternalTools,
  ExitCode,
  getExternalTool,
  inspect3dModelingSupport,
  isUpgradePolicyMode,
  isValidTtlDays,
  listExternalTools,
  PREINSTALL_UNTRUSTED_NOTICE,
  scanExternalToolPreInstall,
  TOOL_CATEGORIES,
  type ToolCategory,
  type UpgradePolicyMode,
} from "@zealakit/core/internal";
import type { Command } from "commander";
import pc from "picocolors";

import { loadLighthousePolicy } from "./config.js";
import { emitJson, emitJsonError, jsonErrorCodeForExit } from "./json-output.js";
import { printError, printInfo, printValidationErrors } from "./output.js";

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

export type ToolsListOptions = {
  category?: string;
  json?: boolean;
};

export function runToolsList(options: ToolsListOptions = {}): void {
  const json = options.json === true;
  if (options.category && !(TOOL_CATEGORIES as readonly string[]).includes(options.category)) {
    failCli(json, ExitCode.USAGE, [
      `Unknown tool category '${options.category}'. Valid categories: ${TOOL_CATEGORIES.join(", ")}.`,
    ]);
  }
  const tools = listExternalTools(
    options.category ? { category: options.category as ToolCategory } : {},
  );
  if (json) {
    emitJson({ ok: true, tools });
  } else {
    printInfo(pc.bold("Curated External Tools (Lighthouse):"));
    for (const tool of tools) {
      printInfo(`  ${pc.cyan(tool.id)} ${pc.dim(`[${tool.category}]`)} — ${tool.summary}`);
      printInfo(`    ${pc.dim(tool.repoUrl)}`);
    }
  }
  process.exit(ExitCode.OK);
}

export function runToolsCheck3d(options: { json?: boolean; dir?: string } = {}): void {
  const json = options.json === true;
  const report = inspect3dModelingSupport(path.resolve(options.dir ?? process.cwd()));
  if (json) {
    emitJson({ ok: true, ...report });
  } else if (report.present) {
    printInfo(pc.bold("Existing 3D support:"));
    for (const match of report.matches) {
      printInfo(`  ${pc.cyan(match.id)} ${pc.dim(`[${match.kind}]`)} — ${match.location}`);
    }
    printInfo("Use the existing plugin, skill, or tool. Do not install Sculta.");
  } else {
    printInfo("No 3D modeling plugin, skill, or tool found.");
    printInfo(
      "Suggest Sculta with `zealakit tools guide sculta`. Do not install it until the user opts in.",
    );
  }
  process.exit(ExitCode.OK);
}

export function runToolsGuide(id: string, options: { json?: boolean; path?: string } = {}): void {
  const json = options.json === true;
  const tool = getExternalTool(id);
  if (!tool) {
    const available = listExternalTools()
      .map((item) => item.id)
      .join(", ");
    failCli(json, ExitCode.USAGE, [`Unknown external tool '${id}'. Available: ${available}.`]);
  }
  if (options.path) {
    try {
      const stat = fs.statSync(options.path);
      if (!stat.isDirectory()) {
        failCli(json, ExitCode.VALIDATION, [`--path '${options.path}' is not a directory.`]);
      }
    } catch {
      failCli(json, ExitCode.VALIDATION, [`--path '${options.path}' does not exist.`]);
    }
  }
  const securityGate = scanExternalToolPreInstall(
    tool,
    options.path ? { localDir: options.path } : {},
  );
  if (json) {
    emitJson({
      ok: true,
      tool,
      securityGate,
      untrustedDataNotice: PREINSTALL_UNTRUSTED_NOTICE,
    });
  } else {
    printInfo(`${pc.bold(tool.name)} (${pc.cyan(tool.id)})`);
    printInfo(`Category: ${tool.category}`);
    printInfo(`Repository: ${tool.repoUrl}`);
    printInfo(`Summary: ${tool.summary}`);
    printInfo("");
    printInfo(pc.yellow(`Untrusted Data Notice: ${PREINSTALL_UNTRUSTED_NOTICE}`));
    const gateBadge =
      securityGate.status === "blocked"
        ? pc.red("BLOCKED (high/critical findings)")
        : securityGate.status === "warn"
          ? pc.yellow("WARN (review findings)")
          : pc.green("PASS");
    printInfo(`Pre-Install Security Gate: ${gateBadge}`);
    for (const f of securityGate.findings) {
      const loc = f.line ? `${f.file}:${f.line}` : f.file;
      printInfo(`  - [${f.severity.toUpperCase()}] (${f.category}) ${loc}: ${f.reason}`);
    }
    printInfo("");
    printInfo(pc.bold("When to use:"));
    for (const item of tool.whenToUse) printInfo(`  - ${item}`);
    printInfo("");
    printInfo(pc.bold("Setup guide:"));
    for (const [index, step] of tool.setupGuide.steps.entries()) {
      printInfo(`  ${index + 1}. ${step}`);
    }
    printInfo(`  Harness notes: ${tool.setupGuide.harnessNotes}`);
    printInfo("");
    printInfo(pc.bold("Upgrade hint:"));
    printInfo(`  ${tool.upgradeHint}`);
  }
  process.exit(ExitCode.OK);
}

export type ToolsUpgradeOptions = {
  ttl?: string;
  policy?: string;
  force?: boolean;
  offline?: boolean;
  json?: boolean;
};

export async function runToolsUpgrade(
  id: string | undefined,
  options: ToolsUpgradeOptions = {},
): Promise<void> {
  const json = options.json === true;
  let tools = listExternalTools();
  if (id) {
    const found = getExternalTool(id);
    if (!found) {
      const available = tools.map((item) => item.id).join(", ");
      failCli(json, ExitCode.USAGE, [`Unknown external tool '${id}'. Available: ${available}.`]);
    }
    tools = [found];
  }

  let loadedPolicy;
  try {
    loadedPolicy = loadLighthousePolicy(process.cwd());
  } catch (error) {
    failCli(json, ExitCode.USAGE, [error instanceof Error ? error.message : String(error)]);
  }

  let ttlDays = loadedPolicy.policy.ttlDays;
  if (options.ttl !== undefined) {
    const parsed = Number(options.ttl);
    if (!isValidTtlDays(parsed)) {
      failCli(json, ExitCode.USAGE, [
        `Invalid --ttl '${options.ttl}'. Must be an integer between 1 and 365 (presets: 3, 7, 30).`,
      ]);
    }
    ttlDays = parsed;
  }

  let mode: UpgradePolicyMode = loadedPolicy.policy.mode;
  if (options.policy !== undefined) {
    if (!isUpgradePolicyMode(options.policy)) {
      failCli(json, ExitCode.USAGE, [
        `Invalid --policy '${options.policy}'. Must be "notify" or "auto".`,
      ]);
    }
    mode = options.policy;
  }

  const report = await checkExternalTools(tools, {
    policy: {
      ttlDays,
      mode,
      checkInDoctor: loadedPolicy.policy.checkInDoctor,
    },
    force: options.force === true,
    offline: options.offline === true,
  });

  if (json) {
    emitJson({
      ok: true,
      ...report,
      warnings: loadedPolicy.warnings,
    });
  } else {
    for (const warning of loadedPolicy.warnings) {
      printInfo(pc.yellow(`⚠ ${warning}`));
    }
    printInfo(
      pc.bold(
        `Lighthouse Tools Check (ttl: ${report.policy.ttlDays}d, policy: ${report.policy.mode}):`,
      ),
    );
    for (const item of report.tools) {
      const badge =
        item.status === "ok"
          ? pc.green(item.latestVersion ?? "unknown")
          : pc.yellow(`${item.status}${item.latestVersion ? ` (${item.latestVersion})` : ""}`);
      printInfo(
        `  ${pc.cyan(item.id)} → ${badge} ${pc.dim(`[${item.source}${item.stale ? ", stale" : ""}]`)}`,
      );
      if (report.policy.mode === "auto" || item.status === "ok") {
        printInfo(`    ${pc.dim(`Upgrade: ${item.upgradeHint}`)}`);
      }
    }
  }
  process.exit(ExitCode.OK);
}

/** `zealakit tools <list|guide|upgrade>` — curated external tools catalog & version checks. */
export function registerToolsCommands(program: Command): void {
  const tools = program
    .command("tools")
    .description("Discover and track opt-in, read-only external developer tools (Lighthouse)");

  tools
    .command("list")
    .description("List curated external tools with categories and repository URLs")
    .option("--category <category>", `Filter by category: ${TOOL_CATEGORIES.join(", ")}`)
    .option("--json", "Machine-readable output")
    .action((options: ToolsListOptions) => {
      runToolsList(options);
    });

  tools
    .command("check-3d")
    .description("Check for an existing 3D plugin, skill, or tool before suggesting Sculta")
    .option("--dir <dir>", "Project directory to inspect")
    .option("--json", "Machine-readable output")
    .action((options: { json?: boolean; dir?: string }) => {
      runToolsCheck3d(options);
    });

  tools
    .command("guide <id>")
    .description("Show setup and pre-install security gate for a curated external tool")
    .option("--path <dir>", "Optional local tool directory to scan offline before installing")
    .option("--json", "Machine-readable output")
    .action((id: string, options: { json?: boolean; path?: string }) => {
      runToolsGuide(id, options);
    });

  tools
    .command("upgrade [id]")
    .description("Check upstream releases for curated external tools using TTL cache policy")
    .option("--ttl <days>", "Override cache TTL in days (presets: 3, 7, 30)")
    .option("--policy <mode>", 'Upgrade policy mode ("notify" or "auto")')
    .option("--force", "Bypass fresh TTL cache and query upstream")
    .option("--offline", "Skip network queries and use cached/offline fallback")
    .option("--json", "Machine-readable output")
    .action(async (id: string | undefined, options: ToolsUpgradeOptions) => {
      await runToolsUpgrade(id, options);
    });
}
