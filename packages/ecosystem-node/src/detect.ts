import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import type { ToolchainIssue, ToolchainReport, ToolchainStatus } from "@zealakit/core/ecosystem";

export type NodeEnvironmentReport = {
  runtime: "node";
  status: ToolchainStatus;
  version: string;
  minimumVersion?: string;
  message: string;
  issues: ToolchainIssue[];
};

export type DetectNodeEnvironmentOptions = {
  minimumVersion?: string;
  currentVersion?: string;
};

function parseSemver(version: string): [number, number, number] | undefined {
  const match = /(\d+)\.(\d+)\.(\d+)/.exec(version.trim());
  if (!match?.[1] || !match[2] || !match[3]) return undefined;
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

function compareSemver(a: [number, number, number], b: [number, number, number]): number {
  if (a[0] !== b[0]) return a[0] - b[0];
  if (a[1] !== b[1]) return a[1] - b[1];
  return a[2] - b[2];
}

function readMinimumEngineVersion(): string | undefined {
  let dir = path.dirname(fileURLToPath(import.meta.url));
  while (true) {
    const pkgPath = path.join(dir, "package.json");
    if (fs.existsSync(pkgPath)) {
      try {
        const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf-8")) as {
          name?: string;
          engines?: { node?: string };
        };
        if (pkg?.name === "zealakit") {
          return pkg.engines?.node;
        }
      } catch {
        // Skip unreadable/malformed ancestor package.json files.
      }
    }
    const parent = path.dirname(dir);
    if (parent === dir) return undefined;
    dir = parent;
  }
}

/** Validate current Node.js runtime (`major.minor.patch`) against `engines.node` (`>=22.12.0`). */
export function detectNodeEnvironment(
  options: DetectNodeEnvironmentOptions = {},
): NodeEnvironmentReport {
  const version = options.currentVersion ?? process.version;
  const minimumRaw = options.minimumVersion ?? readMinimumEngineVersion() ?? ">=22.12.0";
  const installed = parseSemver(version);
  const minimum = parseSemver(minimumRaw);

  if (!installed) {
    const message = `Could not parse Node.js version '${version}'.`;
    return {
      runtime: "node",
      status: "error",
      version,
      minimumVersion: minimumRaw,
      message,
      issues: [{ code: "node-version-malformed", message }],
    };
  }

  if (minimum && compareSemver(installed, minimum) < 0) {
    const message = `Node.js ${version} does not satisfy engines.node '${minimumRaw}'.`;
    return {
      runtime: "node",
      status: "incompatible",
      version,
      minimumVersion: minimumRaw,
      message,
      issues: [{ code: "node-version-too-low", message }],
    };
  }

  return {
    runtime: "node",
    status: "ready",
    version,
    minimumVersion: minimumRaw,
    message: "Node.js runtime is ready.",
    issues: [],
  };
}

export async function detectNodeToolchain(options?: {
  minimumVersion?: string;
  currentVersion?: string;
}): Promise<ToolchainReport> {
  const report = detectNodeEnvironment({
    minimumVersion: options?.minimumVersion,
    currentVersion: options?.currentVersion,
  });
  return {
    status: report.status,
    ok: report.status === "ready",
    version: report.version,
    minimumVersion: report.minimumVersion,
    message: report.message,
    issues: report.issues,
  };
}
