import {
  resolveExecutable as resolveCoreExecutable,
  runProcess,
  type RunProcessOptions,
  type RunProcessResult,
  type ToolchainIssue,
  type ToolchainStatus,
} from "@zealakit/core/ecosystem";

const DEFAULT_TIMEOUT_MS = 5_000;

export type PythonToolStatus = {
  available: boolean;
  status: ToolchainStatus;
  version?: string;
  executablePath?: string;
  message: string;
};

export type PythonEnvironmentReport = {
  status: ToolchainStatus;
  available: boolean;
  minimumVersion?: string;
  /** `uv` — the supported installer. */
  uv: PythonToolStatus;
  /** Interpreter on PATH (`python3`, falling back to `python`). */
  python: PythonToolStatus;
  message: string;
  issues: ToolchainIssue[];
};

export type DetectPythonEnvironmentOptions = {
  minimumVersion?: string;
  timeoutMs?: number;
  runCommand?: (
    file: string,
    args: readonly string[],
    options?: Pick<RunProcessOptions, "timeoutMs" | "cwd">,
  ) => Promise<RunProcessResult>;
  resolveExecutable?: (name: string) => string | undefined;
};

function parseVersion(text: string): [number, number, number] | undefined {
  const match = /(\d+)\.(\d+)(?:\.(\d+))?/.exec(text);
  if (!match?.[1] || !match[2]) return undefined;
  return [Number(match[1]), Number(match[2]), Number(match[3] ?? "0")];
}

function compareVersions(a: [number, number, number], b: [number, number, number]): number {
  if (a[0] !== b[0]) return a[0] - b[0];
  if (a[1] !== b[1]) return a[1] - b[1];
  return a[2] - b[2];
}

async function probe(
  name: string,
  args: readonly string[],
  timeoutMs: number,
  runCommand: NonNullable<DetectPythonEnvironmentOptions["runCommand"]>,
  resolveExe: NonNullable<DetectPythonEnvironmentOptions["resolveExecutable"]>,
  missingHint: string,
): Promise<{ tool: PythonToolStatus; issue?: ToolchainIssue }> {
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

/** Look for `uv` and a Python interpreter asynchronously; never throws. */
export async function detectPythonEnvironment(
  options: DetectPythonEnvironmentOptions = {},
): Promise<PythonEnvironmentReport> {
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const runCommand = options.runCommand ?? ((file, args, opts) => runProcess(file, args, opts));
  const resolveExe = options.resolveExecutable ?? ((name) => resolveCoreExecutable(name));
  const minimumVersion = options.minimumVersion?.trim() || undefined;
  const minParsed = minimumVersion ? parseVersion(minimumVersion) : undefined;

  if (minimumVersion && !minParsed) {
    return {
      status: "error",
      available: false,
      minimumVersion,
      uv: { available: false, status: "missing", message: "Not checked." },
      python: { available: false, status: "missing", message: "Not checked." },
      message: `Invalid minimum Python version '${minimumVersion}'.`,
      issues: [{ code: "invalid-minimum-version", message: `Cannot parse '${minimumVersion}'.` }],
    };
  }

  const uvProbe = await probe(
    "uv",
    ["--version"],
    timeoutMs,
    runCommand,
    resolveExe,
    "uv was not found (install: https://docs.astral.sh/uv/).",
  );
  const py3Probe = await probe(
    "python3",
    ["--version"],
    timeoutMs,
    runCommand,
    resolveExe,
    "python3 was not found on PATH.",
  );
  const pyProbe = py3Probe.tool.available
    ? py3Probe
    : py3Probe.tool.status === "error"
      ? py3Probe
      : await probe(
          "python",
          ["--version"],
          timeoutMs,
          runCommand,
          resolveExe,
          "python was not found on PATH.",
        );

  const issues: ToolchainIssue[] = [];
  if (uvProbe.issue) issues.push(uvProbe.issue);
  if (pyProbe.issue) issues.push(pyProbe.issue);

  if (minParsed && pyProbe.tool.available) {
    const installed = pyProbe.tool.version ? parseVersion(pyProbe.tool.version) : undefined;
    if (!installed || compareVersions(installed, minParsed) < 0) {
      const msg = `Python ${pyProbe.tool.version ?? "unknown"} is below minimum required ${minimumVersion}.`;
      issues.push({ code: "python-version-too-low", message: msg });
      return {
        status: "incompatible",
        available: false,
        minimumVersion,
        uv: uvProbe.tool,
        python: { ...pyProbe.tool, available: false, status: "incompatible" },
        message: msg,
        issues,
      };
    }
  }

  const status: ToolchainStatus =
    uvProbe.tool.status === "error" || pyProbe.tool.status === "error"
      ? "error"
      : uvProbe.tool.available && pyProbe.tool.available
        ? "ready"
        : "missing";

  const message =
    status === "ready"
      ? "Python environment is ready."
      : issues.map((issue) => issue.message).join(" ");

  return {
    status,
    available: status === "ready",
    ...(minimumVersion ? { minimumVersion } : {}),
    uv: uvProbe.tool,
    python: pyProbe.tool,
    message,
    issues,
  };
}
