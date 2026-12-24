import os from "node:os";

import { resolveExecutable, runProcess, type ToolchainReport } from "@zealakit/core/ecosystem";

export type DetectGodotEnvironmentOptions = {
  timeoutMs?: number;
};

function sanitizeProbeOutput(raw: string): string | undefined {
  const first = raw.trim().split(/\r?\n/)[0]?.trim() ?? "";
  if (!first) return undefined;
  return first.replace(/[^\x20-\x7E]/g, "").slice(0, 120) || undefined;
}

/**
 * Read-only probe for the Godot 4 executable (`godot --version`).
 * Never installs binaries, launches the editor, runs inside the project cwd, or uses a shell.
 */
export async function detectGodotToolchain(
  options: DetectGodotEnvironmentOptions = {},
): Promise<ToolchainReport> {
  const timeoutMs = options.timeoutMs ?? 3000;
  const executable = resolveExecutable("godot");
  if (executable) {
    try {
      const res = await runProcess(executable, ["--version"], {
        timeoutMs,
        cwd: os.tmpdir(),
        trustTier: "untrusted",
      });
      if (!res.spawnError && !res.timedOut && res.exitCode === 0) {
        const version = sanitizeProbeOutput(res.stdout);
        const isGodot4 = version ? version.startsWith("4.") : false;
        return {
          status: isGodot4 ? "ready" : "incompatible",
          ok: isGodot4,
          version,
          message: isGodot4
            ? `Godot ${version} detected.`
            : `Detected Godot '${version ?? "unknown"}'; Godot 4.x is required.`,
          issues: isGodot4
            ? []
            : [
                {
                  code: "godot-incompatible",
                  message: `Detected Godot '${version ?? "unknown"}'; install Godot 4.x from https://godotengine.org/download.`,
                },
              ],
        };
      }
    } catch {
      // Missing binary handled below.
    }
  }

  return {
    status: "missing",
    ok: false,
    message: "Godot 4 binary ('godot') not found on PATH.",
    issues: [
      {
        code: "godot-missing",
        message:
          "Godot 4 binary ('godot') not found. Install Godot 4.x from https://godotengine.org/download.",
      },
    ],
  };
}
