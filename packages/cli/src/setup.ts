import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { ExitCode, listLoadedSatellites } from "@zealakit/core/internal";
import type { Command } from "commander";

import { emitJson } from "./json-output.js";
import { readKitManifest } from "./manifest.js";
import { printInfo } from "./output.js";

export type SetupOptions = {
  dryRun?: boolean;
  yes?: boolean;
  json?: boolean;
};

export function detectInstalledHarnesses(
  homeDir: string = process.env.HOME ?? process.env.USERPROFILE ?? os.homedir(),
): string[] {
  const detected: string[] = [];
  if (!homeDir) return detected;
  if (fs.existsSync(path.join(homeDir, ".claude"))) detected.push("claude-code");
  if (fs.existsSync(path.join(homeDir, ".gemini"))) detected.push("gemini");
  if (fs.existsSync(path.join(homeDir, ".grok"))) detected.push("grok");
  if (fs.existsSync(path.join(homeDir, ".dsh")) || fs.existsSync(path.join(homeDir, ".deepseek"))) {
    detected.push("deepseek");
  }
  return detected;
}

export function registerSetupCommand(program: Command): void {
  program
    .command("setup")
    .description("Cross-platform setup summary, harness detection, and satellite check")
    .option("--dry-run", "Inspect runtime, harnesses, and satellites without mutating")
    .option("--yes", "Non-interactive core check only (never installs satellites silently)")
    .option("--json", "Print machine-readable setup summary")
    .action((options: SetupOptions) => {
      const manifest = readKitManifest();
      const harnesses = detectInstalledHarnesses();
      const satellites = listLoadedSatellites({ fromMetaUrl: import.meta.url });
      const payload = {
        ok: true,
        dryRun: options.dryRun === true,
        yes: options.yes === true,
        zealakitVersion: manifest.version,
        nodeVersion: process.version,
        detectedHarnesses: harnesses,
        satellites,
        nextSteps: [
          "zealakit --help",
          "zealakit skill install",
          ...(harnesses.includes("claude-code")
            ? ["Claude Code: /reload-plugins after plugin update"]
            : []),
        ],
      };

      if (options.json) {
        emitJson(payload);
      } else {
        printInfo(`Zealakit ${manifest.version} (Node ${process.version})`);
        printInfo(`Detected harnesses: ${harnesses.length > 0 ? harnesses.join(", ") : "none"}`);
        for (const sat of satellites) {
          printInfo(`  ${sat.packageName}: ${sat.status}`);
        }
        printInfo(`Next: ${payload.nextSteps.join(" | ")}`);
      }
      process.exitCode = ExitCode.OK;
    });
}
