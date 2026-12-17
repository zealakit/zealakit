import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { applySecurityWaivers, summarizeFindings } from "./policy.js";
import { scanDirectory } from "./scanner.js";
import type {
  SecurityFinding,
  SecurityPolicy,
  SecurityScanBudget,
  SecurityScanReport,
} from "./types.js";

/**
 * Audit user-global skill directories (`~/.agents/skills`, `~/.cursor/skills`, `~/.claude/skills`).
 * Strictly opt-in for CLI (`zealakit skill audit --global`); never called by `zealakit check` or MCP.
 */
export function auditGlobalSkills(
  options: {
    homeDir?: string;
    policy?: SecurityPolicy;
    budget?: Partial<SecurityScanBudget>;
  } = {},
): SecurityScanReport {
  const fallbackHome = os.homedir();
  const homeDir = path.resolve(
    options.homeDir ?? process.env.HOME ?? process.env.USERPROFILE ?? fallbackHome,
  );
  const bases = [
    { rel: ".agents/skills", abs: path.join(homeDir, ".agents/skills") },
    { rel: ".cursor/skills", abs: path.join(homeDir, ".cursor/skills") },
    { rel: ".claude/skills", abs: path.join(homeDir, ".claude/skills") },
  ];

  const rawFindings: SecurityFinding[] = [];
  let filesScanned = 0;
  let skippedOversized = 0;
  const seenRealPaths = new Set<string>();

  for (const base of bases) {
    if (!fs.existsSync(base.abs)) continue;
    let realBase: string;
    try {
      realBase = fs.realpathSync(base.abs);
    } catch {
      continue;
    }
    if (seenRealPaths.has(realBase)) continue;
    seenRealPaths.add(realBase);
    const report = scanDirectory(realBase, {
      targetKind: "global-skills",
      trustTier: "external",
      budget: options.budget,
    });
    for (const f of report.findings) {
      rawFindings.push({
        ...f,
        path: `${base.rel}/${f.path}`,
      });
    }
    filesScanned += report.summary.filesScanned;
    skippedOversized += report.summary.skippedOversized;
  }

  const findings = applySecurityWaivers(rawFindings, undefined, options.policy);
  const { summary, verdict } = summarizeFindings(findings, filesScanned, skippedOversized);

  return {
    schemaVersion: 1,
    targetKind: "global-skills",
    targetPath: homeDir,
    verdict,
    summary,
    findings,
  };
}
