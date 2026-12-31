import os from "node:os";
import path from "node:path";

import {
  checkExternalTools,
  checkProjectStructure,
  ExitCode,
  getTemplate,
  getToolchainDetector,
  type LighthouseDoctorSummary,
  listExternalTools,
  listLoadedSatellites,
  type LoadedSatelliteSummary,
  type ProjectReport,
  readDoctorLighthouseSummary,
  readStackManifest,
  resolveExecutable,
  runProcessSync,
  sanitizeExcerpt,
  stackMemberDir,
  type StructureDiagnostic,
  toLegacyProjectReport,
  type ToolchainIssue,
  type ToolchainStatus,
} from "@zealakit/core/internal";
import pc from "picocolors";

import { loadLighthousePolicy } from "./config.js";
import { loadProjectExternals } from "./external.js";
import { emitJson, emitJsonError } from "./json-output.js";
import { readKitManifest } from "./manifest.js";
import { printError, printInfo } from "./output.js";

export type DoctorOptions = {
  json?: boolean;
  /** Optional minimum Go version (e.g. `1.22.0`). */
  minGoVersion?: string;
  /** Project directory to check (default: the current directory). */
  cwd?: string;
  /** Allow network fetch of external GitHub recipes (default: false). */
  trustExternal?: boolean;
  /** Check Lighthouse external tool versions against upstream (default: false, cache-only). */
  checkTools?: boolean;
};

type RuntimeReport = {
  runtime: "node";
  status: ToolchainStatus;
  version: string;
  minimumVersion?: string;
  message: string;
};

type GoEnvironmentDoctor = {
  available: boolean;
  status: ToolchainStatus;
  version?: string;
  versionLabel?: string;
  minimumVersion?: string;
  goroot?: string;
  gopath?: string;
  gomodcache?: string;
  goos?: string;
  goarch?: string;
  executablePath?: string;
  message: string;
  issues: ToolchainIssue[];
};

type PythonToolSection = {
  available: boolean;
  status: ToolchainStatus;
  version?: string;
  executablePath?: string;
  message: string;
};

type PythonEnvironmentDoctor = {
  available: boolean;
  status: ToolchainStatus;
  minimumVersion?: string;
  uv: PythonToolSection;
  python: PythonToolSection;
  message: string;
  issues: ToolchainIssue[];
};

export type DoctorProjectSection = ProjectReport & {
  diagnostics?: StructureDiagnostic[];
};

export type DoctorReport = {
  zealakit: {
    name: string;
    version: string;
  };
  node: RuntimeReport;
  go: GoEnvironmentDoctor;
  /** Optional: `uv` and a Python interpreter (needed only for Python templates). */
  python?: PythonEnvironmentDoctor;
  /** Optional: `rustc` and `cargo` (needed only for Rust templates). */
  rust?: {
    available: boolean;
    status: ToolchainStatus;
    message: string;
    issues: ToolchainIssue[];
  };
  /** Optional Lighthouse external tool cache/version summary. */
  lighthouse?: LighthouseDoctorSummary;
  /** Installed/unavailable @zealakit/zlk-pack-* satellite packages (fresh probe). */
  loadedSatellites?: LoadedSatelliteSummary[];
  /** Present when the checked directory contains `zealakit.json`. */
  project?: DoctorProjectSection;
  /** Per-app reports when the directory is a stack workspace. */
  stack?: Record<string, DoctorProjectSection>;
};

async function detectNodeReport(): Promise<RuntimeReport> {
  const manifest = readKitManifest();
  const detector = getToolchainDetector("node");
  if (detector) {
    const report = await detector({ minimumVersion: manifest.engines?.node });
    return {
      runtime: "node",
      status: report.status,
      version: report.version ?? process.version,
      minimumVersion: report.minimumVersion ?? manifest.engines?.node,
      message: report.message ?? "Node.js runtime checked.",
    };
  }
  return {
    runtime: "node",
    status: "error",
    version: process.version,
    minimumVersion: manifest.engines?.node,
    message: "Node toolchain detector is not registered.",
  };
}

async function detectGoReport(minGoVersion?: string): Promise<GoEnvironmentDoctor> {
  const detector = getToolchainDetector("go");
  if (!detector) {
    return {
      available: false,
      status: "missing",
      minimumVersion: minGoVersion,
      message: "Go toolchain detector is not registered.",
      issues: [],
    };
  }
  const report = await detector({ minimumVersion: minGoVersion });
  const details = report.details ?? {};
  return {
    available: report.ok,
    status: report.status,
    ...(report.version !== undefined ? { version: report.version } : {}),
    ...(typeof details.versionLabel === "string" ? { versionLabel: details.versionLabel } : {}),
    ...(report.minimumVersion !== undefined ? { minimumVersion: report.minimumVersion } : {}),
    ...(typeof details.goroot === "string" ? { goroot: details.goroot } : {}),
    ...(typeof details.gopath === "string" ? { gopath: details.gopath } : {}),
    ...(typeof details.gomodcache === "string" ? { gomodcache: details.gomodcache } : {}),
    ...(typeof details.goos === "string" ? { goos: details.goos } : {}),
    ...(typeof details.goarch === "string" ? { goarch: details.goarch } : {}),
    ...(typeof details.executablePath === "string"
      ? { executablePath: details.executablePath }
      : {}),
    message: report.message ?? (report.ok ? "Go environment is ready." : "Go is unavailable."),
    issues: report.issues,
  };
}

async function detectPythonReport(): Promise<PythonEnvironmentDoctor | undefined> {
  const detector = getToolchainDetector("python");
  if (!detector) return undefined;
  const report = await detector();
  const details = report.details ?? {};
  const uv = (details.uv as PythonToolSection | undefined) ?? {
    available: false,
    status: "missing",
    message: "uv was not checked.",
  };
  const python = (details.python as PythonToolSection | undefined) ?? {
    available: false,
    status: "missing",
    message: "python was not checked.",
  };
  return {
    available: report.ok,
    status: report.status,
    ...(report.minimumVersion !== undefined ? { minimumVersion: report.minimumVersion } : {}),
    uv,
    python,
    message: report.message ?? "Python environment checked.",
    issues: report.issues,
  };
}

async function detectRustReport(): Promise<DoctorReport["rust"] | undefined> {
  const detector = getToolchainDetector("rust");
  if (!detector) return undefined;
  const report = await detector();
  return {
    available: report.ok,
    status: report.status,
    message: report.message ?? "Rust environment checked.",
    issues: report.issues,
  };
}

function statusLabel(status: ToolchainStatus): string {
  switch (status) {
    case "ready":
      return pc.green("Ready");
    case "missing":
      return pc.yellow("Missing");
    case "incompatible":
      return pc.yellow("Incompatible");
    case "error":
      return pc.red("Error");
  }
}

function field(label: string, value: string): string {
  return `  ${pc.dim(label.padEnd(14))}${value}`;
}

function formatDoctorHuman(report: DoctorReport): string {
  const lines: string[] = [];
  lines.push(pc.bold("Zealakit Environment Check"));
  lines.push("");
  lines.push(pc.bold("Zealakit"));
  lines.push(field("Name:", report.zealakit.name));
  lines.push(field("Version:", report.zealakit.version));
  lines.push("");
  lines.push(pc.bold("Node.js Runtime"));
  lines.push(field("Status:", statusLabel(report.node.status)));
  lines.push(field("Version:", report.node.version));
  if (report.node.minimumVersion) {
    lines.push(field("Required:", report.node.minimumVersion));
  }
  lines.push("");
  lines.push(pc.bold("Go Environment"));
  lines.push(field("Status:", statusLabel(report.go.status)));
  lines.push(field("Version:", report.go.versionLabel ?? report.go.version ?? "Not detected"));
  if (report.go.minimumVersion) {
    lines.push(field("Required:", `>= ${report.go.minimumVersion}`));
  }
  if (report.go.executablePath) {
    lines.push(field("Executable:", report.go.executablePath));
  }
  if (report.go.goroot) lines.push(field("GOROOT:", report.go.goroot));
  if (report.go.gopath) lines.push(field("GOPATH:", report.go.gopath));
  if (report.go.gomodcache) lines.push(field("GOMODCACHE:", report.go.gomodcache));
  if (report.go.goos) lines.push(field("GOOS:", report.go.goos));
  if (report.go.goarch) lines.push(field("GOARCH:", report.go.goarch));
  lines.push("");
  lines.push(report.go.message);
  if (report.python) {
    lines.push("");
    lines.push(pc.bold("Python (optional)"));
    lines.push(
      field(
        "uv:",
        report.python.uv.available
          ? pc.green(report.python.uv.message)
          : pc.yellow(report.python.uv.message),
      ),
    );
    lines.push(field("Interpreter:", report.python.python.message));
  }
  if (report.rust) {
    lines.push("");
    lines.push(pc.bold("Rust (optional)"));
    lines.push(field("Status:", statusLabel(report.rust.status)));
    lines.push(field("Toolchain:", report.rust.message));
  }
  if (report.project?.isZealakitProject) {
    lines.push("");
    lines.push(pc.bold("Project"));
    lines.push(field("Directory:", report.project.dir));
    for (const check of report.project.checks) {
      const icon = {
        ok: pc.green("✔"),
        warn: pc.yellow("⚠"),
        fail: pc.red("✖"),
        info: pc.cyan("i"),
      }[check.status];
      lines.push(`  ${icon} ${check.message}${check.fix ? pc.dim(`  → ${check.fix}`) : ""}`);
    }
  }
  for (const [name, member] of Object.entries(report.stack ?? {})) {
    lines.push("", pc.bold(`Stack app: ${name}`), field("Directory:", member.dir));
    for (const check of member.checks) {
      const icon = {
        ok: pc.green("✔"),
        warn: pc.yellow("⚠"),
        fail: pc.red("✖"),
        info: pc.cyan("i"),
      }[check.status];
      lines.push(`  ${icon} ${check.message}${check.fix ? pc.dim(`  → ${check.fix}`) : ""}`);
    }
  }
  if (report.lighthouse) {
    lines.push("");
    lines.push(pc.bold("Lighthouse Tools"));
    lines.push(
      field(
        "Policy:",
        `ttl=${report.lighthouse.policy.ttlDays}d, mode=${report.lighthouse.policy.mode}`,
      ),
    );
    lines.push(
      field(
        "Cached:",
        `${report.lighthouse.cachedTools}/${report.lighthouse.tools.length} (${report.lighthouse.staleTools} stale)`,
      ),
    );
  }
  return lines.join("\n");
}

const GRPC_RECIPE_IDS = new Set(["grpc-node", "grpc-go", "grpc-python", "grpc-rust"]);

function probeGrpcCodegenTools(): { available: boolean; message: string } {
  const protoc = runProcessSync("protoc", ["--version"], { trustTier: "trusted" });
  const buf = runProcessSync("buf", ["--version"], { trustTier: "trusted" });
  const found: string[] = [];
  if (!protoc.spawnError && protoc.exitCode === 0 && protoc.stdout.trim()) {
    found.push(protoc.stdout.trim());
  }
  if (!buf.spawnError && buf.exitCode === 0 && buf.stdout.trim()) {
    found.push(`buf ${buf.stdout.trim()}`);
  }
  if (found.length > 0) {
    return { available: true, message: `gRPC codegen tools available (${found.join(", ")}).` };
  }
  return {
    available: false,
    message:
      "Optional gRPC codegen tools (protoc / buf) not found; existing generated stubs still build offline.",
  };
}

function probeGameToolchain(templateId: string): { available: boolean; message: string } {
  const bins = templateId === "godot" ? ["godot"] : ["perry", "rustc", "wasm-pack"];
  const found: string[] = [];
  const missing: string[] = [];
  let godotVersion: string | undefined;
  let hasPerry = false;
  for (const bin of bins) {
    const exe = resolveExecutable(bin);
    if (!exe) {
      missing.push(bin);
      continue;
    }
    const res = runProcessSync(exe, ["--version"], {
      cwd: os.tmpdir(),
      trustTier: "untrusted",
      timeoutMs: 3000,
    });
    if (!res.spawnError && !res.timedOut && res.exitCode === 0 && res.stdout.trim()) {
      const cleanLine = sanitizeExcerpt(res.stdout.trim().split(/\r?\n/)[0] ?? "", 120);
      found.push(`${bin} (${cleanLine})`);
      if (bin === "godot") godotVersion = cleanLine;
      if (bin === "perry") hasPerry = true;
    } else {
      missing.push(bin);
    }
  }
  if (templateId === "godot") {
    const isGodot4 = godotVersion ? godotVersion.startsWith("4.") : false;
    if (isGodot4) {
      return { available: true, message: `Game toolchain ready: ${found.join(", ")}.` };
    }
    return {
      available: false,
      message: godotVersion
        ? `Detected Godot '${godotVersion}'; Godot 4.x is required.`
        : "Optional game tool(s) not found (godot); static checks remain available.",
    };
  }
  if (missing.length === 0) {
    return {
      available: true,
      message: `Game toolchain ready: ${found.join(", ")}.`,
    };
  }
  return {
    available: hasPerry,
    message:
      found.length > 0
        ? hasPerry
          ? `Game toolchain ready: ${found.join(", ")}; optional missing: ${missing.join(", ")}.`
          : `Optional game tool(s) detected: ${found.join(", ")}; required 'perry' compiler missing (also missing: ${missing.join(", ")}).`
        : `Optional game tool(s) not found (${missing.join(", ")}); static checks and headless tests remain available.`,
  };
}

function inspectDoctorProject(dir: string, extErrors: readonly string[]): DoctorProjectSection {
  const checked = checkProjectStructure(dir);
  const legacy = toLegacyProjectReport(checked);
  const diagnostics = [...checked.diagnostics];
  const checks = [...legacy.checks];

  if (legacy.isZealakitProject && checked.manifest?.template) {
    const tpl = getTemplate(checked.manifest.template);
    if (tpl?.scope === "game") {
      const probe = probeGameToolchain(tpl.id);
      checks.push({
        id: "game-toolchain",
        status: probe.available ? "ok" : "info",
        message: probe.message,
        ...(probe.available
          ? {}
          : {
              fix:
                tpl.id === "godot"
                  ? "Install Godot 4.x to run the project or headless smoke test."
                  : "Install Perry / Rust toolchain when building native Bloom Engine binaries.",
            }),
      });
      if (!probe.available) {
        diagnostics.push({
          code: "GAME_TOOLCHAIN_MISSING",
          category: "toolchain",
          severity: "info",
          rule: "game-toolchain-optional",
          message: probe.message,
          fixHint:
            tpl.id === "godot"
              ? "Install Godot 4.x manually if you want to run or export the game."
              : "Install Perry / Rust manually if you want to compile native builds.",
          autoFixable: false,
        });
      }
    }
  }

  if (legacy.isZealakitProject && checked.manifest?.recipes.some((id) => GRPC_RECIPE_IDS.has(id))) {
    const probe = probeGrpcCodegenTools();
    checks.push({
      id: "grpc-codegen",
      status: probe.available ? "ok" : "info",
      message: probe.message,
      ...(probe.available ? {} : { fix: "Install protoc or buf to regenerate .proto contracts." }),
    });
    if (!probe.available) {
      diagnostics.push({
        code: "GRPC_CODEGEN_TOOLS_MISSING",
        category: "toolchain",
        severity: "info",
        rule: "grpc-codegen-optional-tools",
        message: probe.message,
        fixHint: "Install protoc or buf if you modify .proto contracts.",
        autoFixable: false,
      });
    }
  }

  if (!legacy.isZealakitProject || extErrors.length === 0) {
    return { ...legacy, checks, diagnostics };
  }
  const extraDiagnostics: StructureDiagnostic[] = extErrors.map((message) => ({
    code: "MANIFEST_EXTERNAL_LOAD_ERROR",
    category: "manifest",
    severity: "warn",
    rule: "external-recipe-resolvable",
    path: "zealakit.json",
    message,
    fixHint: "Pass `--trust-external` to resolve uncached external recipes.",
    autoFixable: false,
  }));
  return {
    ...legacy,
    checks: [
      ...checks,
      ...extErrors.map((message) => ({
        id: "manifest" as const,
        status: "warn" as const,
        message,
        fix: "Pass --trust-external if external network fetch is needed.",
      })),
    ],
    diagnostics: [...diagnostics, ...extraDiagnostics],
  };
}

export async function buildDoctorReport(options: DoctorOptions = {}): Promise<DoctorReport> {
  const manifest = readKitManifest();
  const node = await detectNodeReport();
  const go = await detectGoReport(options.minGoVersion);
  const python = await detectPythonReport();
  const rust = await detectRustReport();

  const projectDir = path.resolve(options.cwd ?? process.cwd());
  const allowNetwork = options.trustExternal === true;
  let lighthouse: LighthouseDoctorSummary | undefined;
  try {
    const loadedPolicy = loadLighthousePolicy(projectDir);
    if (options.checkTools) {
      const upgradeReport = await checkExternalTools(listExternalTools(), {
        policy: loadedPolicy.policy,
      });
      lighthouse = {
        cachePath: upgradeReport.cachePath,
        policy: upgradeReport.policy,
        cachedTools: upgradeReport.tools.filter((t) => t.checkedAt !== null).length,
        staleTools: upgradeReport.tools.filter((t) => t.stale).length,
        offlineEntries: upgradeReport.tools.filter((t) => t.status !== "ok").length,
        tools: upgradeReport.tools,
      };
    } else if (loadedPolicy.policy.checkInDoctor) {
      lighthouse = readDoctorLighthouseSummary({ policy: loadedPolicy.policy });
    }
  } catch {
    // Lighthouse summary is advisory and must never break doctor.
  }

  const loadedSatellites = listLoadedSatellites({ fromMetaUrl: import.meta.url });
  const stack = readStackManifest(projectDir);
  if (stack?.ok) {
    const members: Record<string, DoctorProjectSection> = {};
    for (const [name, member] of Object.entries(stack.manifest.stack)) {
      const memberDir = stackMemberDir(projectDir, stack.manifest, name);
      if (!memberDir) {
        const message = `Stack member '${name}' directory '${member.dir}' escapes workspace root.`;
        members[name] = {
          dir: projectDir,
          isZealakitProject: true,
          checks: [
            {
              id: "manifest",
              status: "fail",
              message,
              fix: "Fix member directory path in root zealakit.json so it stays inside the workspace.",
            },
          ],
          diagnostics: [
            {
              code: "LAYOUT_RULE_VIOLATION",
              category: "layout",
              severity: "error",
              path: member.dir,
              rule: "stack-member-containment",
              message,
              fixHint:
                "Fix member directory path in root zealakit.json so it stays inside the workspace.",
              autoFixable: false,
            },
          ],
        };
        continue;
      }
      const extLoad = await loadProjectExternals(memberDir, { allowNetwork });
      members[name] = inspectDoctorProject(memberDir, extLoad.errors);
    }
    return {
      zealakit: { name: manifest.name, version: manifest.version },
      node,
      go,
      ...(python ? { python } : {}),
      ...(rust ? { rust } : {}),
      ...(lighthouse ? { lighthouse } : {}),
      loadedSatellites,
      stack: members,
    };
  }

  const extLoad = await loadProjectExternals(projectDir, { allowNetwork });
  const project = inspectDoctorProject(projectDir, extLoad.errors);
  return {
    zealakit: { name: manifest.name, version: manifest.version },
    node,
    go,
    ...(python ? { python } : {}),
    ...(rust ? { rust } : {}),
    ...(lighthouse ? { lighthouse } : {}),
    loadedSatellites,
    ...(project.isZealakitProject ? { project } : {}),
  };
}

/**
 * Exit codes:
 * - 0 when Zealakit/Node is usable and Go is ready or missing (Go is optional)
 * - 3 when Node is incompatible, or when `--min-go-version` was set and Go is not ready
 * - 1 when Node or Go detection hit an unexpected error
 */
export function doctorExitCode(report: DoctorReport, options: DoctorOptions = {}): ExitCode {
  if (report.node.status === "error" || report.go.status === "error") {
    return ExitCode.INTERNAL;
  }
  if (report.node.status === "incompatible") {
    return ExitCode.VALIDATION;
  }
  if (
    report.project?.checks.some((check) => check.status === "fail") ||
    Object.values(report.stack ?? {}).some((member) =>
      member.checks.some((check) => check.status === "fail"),
    )
  ) {
    return ExitCode.VALIDATION;
  }
  if (options.minGoVersion && report.go.status !== "ready") {
    return ExitCode.VALIDATION;
  }
  return ExitCode.OK;
}

export async function runDoctor(options: DoctorOptions = {}): Promise<void> {
  try {
    const report = await buildDoctorReport(options);
    if (options.json) {
      emitJson(report);
    } else {
      printInfo(formatDoctorHuman(report));
    }
    process.exit(doctorExitCode(report, options));
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (options.json) emitJsonError("internal", [message]);
    else printError(message);
    process.exit(ExitCode.INTERNAL);
  }
}
