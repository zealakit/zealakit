import {
  dispatchSatelliteCli,
  ExitCode,
  formatMissingSatelliteGrill,
  missingSatelliteJson,
} from "@zealakit/core/internal";
import type { SatelliteId } from "@zealakit/sdk/satellite";
import type { Command } from "commander";

import { emitJson } from "./json-output.js";
import { printInfo } from "./output.js";

function registerForwardedCommand(
  program: Command,
  commandName: string,
  satelliteId: SatelliteId,
  description: string,
): void {
  program
    .command(commandName)
    .description(description)
    .allowUnknownOption()
    .allowExcessArguments(true)
    .option("--allow-local-tools", "Opt in to resolving satellite from CWD node_modules")
    .option("--json", "Emit machine-readable JSON on missing satellite or error")
    .action(async (options: { allowLocalTools?: boolean; json?: boolean }, cmd: Command) => {
      const passArgs = cmd.args.filter((a) => a !== "--allow-local-tools");
      const json = options.json === true || process.argv.includes("--json");
      const dispatched = await dispatchSatelliteCli(
        satelliteId,
        json ? [...passArgs, "--json"] : passArgs,
        {
          fromMetaUrl: import.meta.url,
          allowLocalTools: options.allowLocalTools === true,
        },
      );

      if (!dispatched.dispatched) {
        if (json) {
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
    "Text-only UX/UI specs via @zealakit/pack-uxui (grills if not installed)",
  );
  registerForwardedCommand(
    program,
    "img",
    "multimedia",
    "Image asset pipeline via @zealakit/pack-multimedia [Deferred Post-MVP]",
  );
  registerForwardedCommand(
    program,
    "vid",
    "multimedia",
    "Video asset pipeline via @zealakit/pack-multimedia [Deferred Post-MVP]",
  );
  registerForwardedCommand(
    program,
    "aud",
    "multimedia",
    "Audio asset pipeline via @zealakit/pack-multimedia [Deferred Post-MVP]",
  );
  registerForwardedCommand(
    program,
    "3d",
    "3d",
    "3D scene & mesh pipeline via @zealakit/pack-3d [Deferred Post-MVP]",
  );
}
