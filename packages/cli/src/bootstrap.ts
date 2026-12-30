import {
  DISCIPLINES,
  ECOSYSTEMS,
  ExitCode,
  getRecipeIds,
  getTemplateIds,
  RECIPE_CATEGORIES,
  SCOPES,
  UI_FRAMEWORKS,
} from "@zealakit/core/internal";
import { Command, CommanderError } from "commander";

import { registerAddCommand } from "./add.js";
import { registerCheckCommand } from "./check.js";
import { attachCreateOptions, runCreateAction } from "./create.js";
import { registerDepsCommands } from "./deps-commands.js";
import { runDoctor } from "./doctor.js";
import { type InfoCommandOptions, runInfo } from "./info.js";
import { emitJsonError } from "./json-output.js";
import { readKitManifest } from "./manifest.js";
import { registerMcpCommand } from "./mcp.js";
import type { CliOptions } from "./options.js";
import { registerOutdatedCommand } from "./outdated.js";
import { failDiagnostic } from "./output.js";
import { registerPluginCommands } from "./plugin-commands.js";
import { registerRecipeCommands } from "./recipe-commands.js";
import { registerSatelliteCommands } from "./satellite-commands.js";
import { registerSetupCommand } from "./setup.js";
import { registerSkillCommands } from "./skill-commands.js";
import { registerStageCommands } from "./stage-commands.js";
import { registerToolsCommands } from "./tools-commands.js";
import { registerWorkflowCommand } from "./workflow-command.js";

/** Commander exits directly per command; override nested ones so parse errors map to usage. */
function overrideCommanderExit(command: Command, suppressErr = false): void {
  command.exitOverride();
  if (suppressErr) {
    command.configureOutput({ writeErr: () => {} });
  }
  for (const subcommand of command.commands) {
    overrideCommanderExit(subcommand, suppressErr);
  }
}

export function createCliProgram(programOptions: { suppressCommanderErr?: boolean } = {}): Command {
  const program = new Command();

  program
    .name("zealakit")
    .description("Recipe-based project scaffolding. Start with `zealakit create`.")
    .version(readKitManifest().version)
    .enablePositionalOptions();

  // Primary documented entry: `zealakit create [--template …]`
  attachCreateOptions(
    program
      .command("create")
      .description("Create a new project. Modes: interactive prompts or `--template <id>`."),
  )
    .option(
      "--json",
      "Machine-readable output: non-interactive (needs -y, -w, --ui, --styling, or --dry-run) and print one JSON result on stdout",
    )
    .action(async (projectName: string | undefined, options: CliOptions) => {
      await runCreateAction(projectName, options);
    });

  // The root scaffold form (`zealakit [name] -t …`) was removed; `--info` stays as an alias.
  program
    .option("--info", "Print kit metadata (alias of `zealakit info`)")
    .option("--json", "With --info: print only machine-readable JSON")
    .argument("[removed...]")
    .usage("[options] [command]")
    .allowUnknownOption()
    .action((args: string[], options: { info?: boolean; json?: boolean }) => {
      if (options.info) {
        process.exitCode = runInfo({ json: options.json === true });
        return;
      }
      if (args.length > 0 || process.argv.slice(2).length > 0) {
        const firstArg = args[0] ?? process.argv[2];
        if (firstArg === "brainstorm" || firstArg === "analytic") {
          const suggestedFocus = firstArg === "brainstorm" ? "brd" : "prd";
          failDiagnostic(
            {
              title: "Command replaced by analyze",
              reason: `'zealakit ${firstArg}' was consolidated into 'zealakit analyze' before 1.0.0.`,
              resolution: `Run: zealakit analyze --focus ${suggestedFocus} [options]   (see \`zealakit analyze --help\`)`,
            },
            ExitCode.USAGE,
          );
        }
        failDiagnostic(
          {
            title: "Unknown command",
            reason: `'zealakit ${process.argv.slice(2).join(" ")}' is not a command. The root scaffold form \`zealakit [name] -t …\` was removed in this beta.`,
            resolution: "Run: zealakit create <project-name> [options]   (see `zealakit --help`)",
          },
          ExitCode.USAGE,
        );
      }
      program.help();
    });

  program
    .command("info")
    .description("Print kit metadata: templates, recipes, ecosystems, categories")
    .option("--json", "Print only machine-readable JSON (stdout contains nothing else)")
    .option("--ecosystem <ecosystem>", `Filter by ecosystem: ${ECOSYSTEMS.join(", ")}`)
    .option("--discipline <discipline>", `Filter by discipline: ${DISCIPLINES.join(", ")}`)
    .option("--scope <scope>", `Filter by template scope: ${SCOPES.join(", ")}`)
    .option("--ui-framework <uiFramework>", `Filter by UI framework: ${UI_FRAMEWORKS.join(", ")}`)
    .option("--template <templateId>", `Filter by template id: ${getTemplateIds().join(", ")}`)
    .option("--recipe <recipeId>", `Filter by recipe id: ${getRecipeIds().join(", ")}`)
    .option("--category <category>", `Filter by recipe category: ${RECIPE_CATEGORIES.join(", ")}`)
    .option(
      "--query <text>",
      "Filter recipes and catalog packages by keyword, component name, or package name",
    )
    .option(
      "--include-catalog",
      "Include companion @zealakit/* packages, plugins, viewers, and subpath exports",
    )
    .option("--protocol", "Print Satellite Protocol v1 handshake and loaded satellite status")
    .action((options: InfoCommandOptions) => {
      process.exitCode = runInfo(options);
    });

  program
    .command("doctor")
    .description("Check Zealakit runtime and optional Go toolchain availability")
    .option("--json", "Print only machine-readable JSON (stdout contains nothing else)")
    .option(
      "--min-go-version <version>",
      "Require Go >= version (e.g. 1.22.0); missing/incompatible then exits non-zero",
    )
    .option("--cwd <dir>", "Project directory to check as well (default: current directory)")
    .option("--trust-external", "Allow network fetch of uncached external recipes")
    .option("--check-tools", "Check Lighthouse external tool versions against upstream")
    .action(
      async (options: {
        json?: boolean;
        minGoVersion?: string;
        cwd?: string;
        trustExternal?: boolean;
        checkTools?: boolean;
      }) => {
        await runDoctor({
          json: options.json === true,
          minGoVersion: options.minGoVersion,
          cwd: options.cwd,
          trustExternal: Boolean(options.trustExternal),
          checkTools: Boolean(options.checkTools),
        });
      },
    );

  registerCheckCommand(program);
  registerSkillCommands(program);
  registerPluginCommands(program);
  registerToolsCommands(program);
  registerDepsCommands(program);
  registerAddCommand(program);
  registerOutdatedCommand(program);
  registerRecipeCommands(program);
  registerMcpCommand(program);
  registerStageCommands(program);
  registerWorkflowCommand(program);
  registerSatelliteCommands(program);
  registerSetupCommand(program);

  program.addHelpText(
    "after",
    `
Satellite packs (on-demand; grill before install):
  uxui                  Text-only UX/UI specs    [@zealakit/zlk-pack-uxui]
  image, video, audio   Multimedia pipelines     [@zealakit/zlk-pack-multimedia]
  3d                    3D scenes & meshes       [@zealakit/zlk-pack-3d]`,
  );

  overrideCommanderExit(program, programOptions.suppressCommanderErr === true);
  return program;
}

export async function runCli(argv: readonly string[] = process.argv): Promise<void> {
  const wantsJson = argv.includes("--json");
  const program = createCliProgram({ suppressCommanderErr: wantsJson });
  try {
    await program.parseAsync([...argv]);
  } catch (error) {
    // Commander exits 1 for parse errors by default; the CLI convention is 2.
    if (error instanceof CommanderError) {
      if (error.exitCode === 0) {
        process.exit(ExitCode.OK);
      }
      if (wantsJson) {
        emitJsonError("usage", [error.message.replace(/^error:\s*/i, "")]);
      }
      process.exit(ExitCode.USAGE);
    }
    const message = error instanceof Error ? (error.stack ?? error.message) : String(error);
    if (wantsJson) {
      emitJsonError("internal", [error instanceof Error ? error.message : String(error)]);
    } else {
      console.error(message);
    }
    process.exit(ExitCode.INTERNAL);
  }
}
