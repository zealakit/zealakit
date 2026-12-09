import {
  resolveExecutable as resolveCoreExecutable,
  runProcess,
  type RunProcessOptions,
  type RunProcessResult,
  type ToolchainIssue,
  type ToolchainStatus,
} from "@zealakit/core/ecosystem";

const DEFAULT_TIMEOUT_MS = 5_000;

export type RustToolStatus = {
  available: boolean;
  status: ToolchainStatus;
  version?: string;
  executablePath?: string;
  message: string;
};

export type RustEnvironmentReport = {
  status: ToolchainStatus;
  available: boolean;
  rustc: RustToolStatus;
  cargo: RustToolStatus;
  message: string;
  issues: ToolchainIssue[];
};

export type DetectRustEnvironmentOptions = {
  timeoutMs?: number;
  runCommand?: (
    file: string,
    args: readonly string[],
    options?: Pick<RunProcessOptions, "timeoutMs" | "cwd">,
  ) => Promise<RunProcessResult>;
  resolveExecutable?: (name: string) => string | undefined;
};

async function probe(
  name: string,
  args: readonly string[],
  timeoutMs: number,
  runCommand: NonNullable<DetectRustEnvironmentOptions["runCommand"]>,
  resolveExe: NonNullable<DetectRustEnvironmentOptions["resolveExecutable"]>,
  missingHint: string,
): Promise<{ tool: RustToolStatus; issue?: ToolchainIssue }> {
  const executablePath = resolveExe(name);
  if (!executablePath) {
    return {
      tool: { available: false, status: "missing", message: missingHint },
      issue: { code: `${name}-missing`, message: missingHint },
    };
  }
  const result = await runCommand(executablePath, args, { timeoutMs });
  if (result.timedOut) {
    const msg = `${name} timed out after ${timeoutMs}ms.`;
    return {
      tool: { available: false, status: "error", executablePath, message: msg },
      issue: { code: `${name}-timeout`, message: msg },
    };
  }
  if (result.spawnError) {
    const status: ToolchainStatus = result.spawnError.code === "ENOENT" ? "missing" : "error";
    const msg =
      status === "missing"
        ? missingHint
        : `${name} could not be executed: ${result.spawnError.message}`;
    return {
      tool: { available: false, status, executablePath, message: msg },
      issue: { code: `${name}-spawn-error`, message: msg },
    };
  }
  if (result.exitCode !== 0) {
    const detail = result.stderr.trim() || result.stdout.trim() || `exit ${result.exitCode}`;
    const msg = `${name} failed (${detail}).`;
    return {
      tool: { available: false, status: "error", executablePath, message: msg },
      issue: { code: `${name}-failed`, message: msg },
    };
  }
  const versionMatch = /(\d+\.\d+(?:\.\d+)?)/.exec(`${result.stdout}${result.stderr}`);
  const version = versionMatch?.[1];
  return {
    tool: {
      available: true,
      status: "ready",
      version,
      executablePath,
      message: `${name} ${version ?? ""}`.trim(),
    },
  };
}

/** Look for `rustc` and `cargo` asynchronously; never throws. */
export async function detectRustEnvironment(
  options: DetectRustEnvironmentOptions = {},
): Promise<RustEnvironmentReport> {
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const runCommand = options.runCommand ?? ((file, args, opts) => runProcess(file, args, opts));
  const resolveExe = options.resolveExecutable ?? ((name) => resolveCoreExecutable(name));

  const rustcProbe = await probe(
    "rustc",
    ["--version"],
    timeoutMs,
    runCommand,
    resolveExe,
    "rustc was not found (install via https://rustup.rs/).",
  );
  const cargoProbe = await probe(
    "cargo",
    ["--version"],
    timeoutMs,
    runCommand,
    resolveExe,
    "cargo was not found (install via https://rustup.rs/).",
  );

  const issues: ToolchainIssue[] = [];
  if (rustcProbe.issue) issues.push(rustcProbe.issue);
  if (cargoProbe.issue) issues.push(cargoProbe.issue);

  const status: ToolchainStatus =
    rustcProbe.tool.status === "error" || cargoProbe.tool.status === "error"
      ? "error"
      : rustcProbe.tool.available && cargoProbe.tool.available
        ? "ready"
        : "missing";

  const message =
    status === "ready"
      ? "Rust environment is ready."
      : issues.map((issue) => issue.message).join(" ");

  return {
    status,
    available: status === "ready",
    rustc: rustcProbe.tool,
    cargo: cargoProbe.tool,
    message,
    issues,
  };
}
