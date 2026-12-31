import {
  dispatchSatelliteCli,
  ExitCode,
  formatMissingSatelliteGrill,
  missingSatelliteJson,
} from "@zealakit/core/internal";
import type { SatelliteId } from "@zealakit/zlk-sdk/satellite";
import type { Command } from "commander";

import { emitJson, emitJsonError } from "./json-output.js";
import { printError, printInfo } from "./output.js";

function registerForwardedCommand(
  program: Command,
  commandName: string,
  satelliteId: SatelliteId,
  description: string,
  prependSubcommand = false,
): void {
  program
    .command(commandName)
    .description(description)
    .helpOption(false)
    .passThroughOptions()
    .allowUnknownOption()
    .allowExcessArguments(true)
    .option("--allow-local-tools", "Opt in to resolving satellite from CWD node_modules")
    .option("--json", "Emit machine-readable JSON on missing satellite or error")
    .action(async (options: { allowLocalTools?: boolean; json?: boolean }, cmd: Command) => {
      const passArgs = cmd.args.filter((a) => a !== "--allow-local-tools");
      const json = options.json === true || passArgs.includes("--json");
      const forwarded = prependSubcommand ? [commandName, ...passArgs] : [...passArgs];
      const finalArgs =
        json && !forwarded.includes("--json") ? [...forwarded, "--json"] : forwarded;
      const dispatched = await dispatchSatelliteCli(satelliteId, finalArgs, {
        fromMetaUrl: import.meta.url,
        allowLocalTools: options.allowLocalTools === true,
      });

      if (!dispatched.dispatched) {
        if (dispatched.resolution.code !== "not-installed") {
          const message = `[${dispatched.resolution.code}] ${dispatched.resolution.reason}`;
          if (json) {
            emitJsonError("validation", [message]);
          } else {
            printError(message);
          }
        } else if (json) {
          emitJson(missingSatelliteJson(satelliteId, commandName));
        } else {
          printInfo(formatMissingSatelliteGrill(satelliteId, commandName));
        }
        process.exitCode = ExitCode.VALIDATION;
        return;
      }

      if (dispatched.result.stdout) {
        process.stdout.write(dispatched.result.stdout);
      }
      if (dispatched.result.stderr) {
        process.stderr.write(dispatched.result.stderr);
      }
      process.exitCode = dispatched.result.exitCode;
    });
}

export function registerSatelliteCommands(program: Command): void {
  registerForwardedCommand(
    program,
    "uxui",
    "uxui",
    "Text-only UX/UI specs via @zealakit/zlk-pack-uxui (grills if not installed)",
  );
  registerForwardedCommand(
    program,
    "image",
    "multimedia",
    "Image art direction, composition & asset-budget specs via @zealakit/zlk-pack-multimedia",
    true,
  );
  registerForwardedCommand(
    program,
    "video",
    "multimedia",
    "Video storyboard, pacing & dry-run FFmpeg plan via @zealakit/zlk-pack-multimedia",
    true,
  );
  registerForwardedCommand(
    program,
    "audio",
    "multimedia",
    "Audio voiceover pacing, cue sheet & loudness specs via @zealakit/zlk-pack-multimedia",
    true,
  );
  registerForwardedCommand(
    program,
    "3d",
    "3d",
    "3D scene hierarchy, PBR/LOD budgets & audit via @zealakit/zlk-pack-3d",
  );
}
