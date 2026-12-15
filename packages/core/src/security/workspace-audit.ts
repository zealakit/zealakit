import fs from "node:fs";
import path from "node:path";

import { readProjectManifest } from "../project-manifest.js";
import { isPathInsideRoot } from "../scaffold/paths.js";
import { sanitizeExcerpt } from "./excerpt.js";
import { applySecurityWaivers, summarizeFindings } from "./policy.js";
import { scanMarkdownContent } from "./rules.js";
import { DEFAULT_SECURITY_BUDGET, scanDirectory } from "./scanner.js";
import { computeCanonicalTreeHash, hashContentSha256 } from "./tree-hash.js";
import type {
  SecurityFinding,
  SecurityPolicy,
  SecurityScanBudget,
  SecurityScanReport,
} from "./types.js";

function lstatSafe(target: string): fs.Stats | undefined {
  try {
    return fs.lstatSync(target);
  } catch {
    return undefined;
  }
}

function realpathSafe(target: string): string | undefined {
  try {
    return fs.realpathSync(target);
  } catch {
    return undefined;
  }
}

function scanSingleDoc(
  realRoot: string,
  docName: "AGENTS.md" | "CLAUDE.md",
  budget: SecurityScanBudget,
): { findings: SecurityFinding[]; filesScanned: number; skippedOversized: number } {
  const fullPath = path.join(realRoot, docName);
  const stat = lstatSafe(fullPath);
  if (!stat) return { findings: [], filesScanned: 0, skippedOversized: 0 };

  if (stat.isSymbolicLink()) {
    const resolved = realpathSafe(fullPath);
    if (!resolved || !isPathInsideRoot(realRoot, resolved)) {
      return {
        findings: [
          {
            ruleId: "SEC_AGENT_SYMLINK",
            severity: "block",
            path: docName,
            rationale: `Agent instruction file '${docName}' is a symlink resolving outside the workspace root.`,
            excerpt: sanitizeExcerpt(`${docName} -> ${fs.readlinkSync(fullPath)}`),
            contentHash: hashContentSha256(docName),
          },
        ],
        filesScanned: 0,
        skippedOversized: 0,
      };
    }
  }

  const fileStat = stat.isSymbolicLink() ? lstatSafe(realpathSafe(fullPath) ?? "") : stat;
  if (!fileStat || !fileStat.isFile()) {
    return { findings: [], filesScanned: 0, skippedOversized: 0 };
  }

  if (fileStat.size > budget.maxFileBytes) {
    return {
      findings: [
        {
          ruleId: "SEC_OVERSIZED_OR_BINARY_FILE",
          severity: "warn",
          path: docName,
          rationale: `Agent doc '${docName}' exceeds scan size limit (${fileStat.size} > ${budget.maxFileBytes} bytes).`,
          excerpt: sanitizeExcerpt(`${docName} (${fileStat.size} bytes)`),
          contentHash: hashContentSha256(`${docName}:${fileStat.size}`),
        },
      ],
      filesScanned: 0,
      skippedOversized: 1,
    };
  }

  const buf = fs.readFileSync(fullPath);
  const contentHash = hashContentSha256(buf);
  const findings = scanMarkdownContent(buf.toString("utf-8"), docName, contentHash);
  return { findings, filesScanned: 1, skippedOversized: 0 };
}

function prefixFindings(findings: readonly SecurityFinding[], prefix: string): SecurityFinding[] {
  return findings.map((f) => ({
    ...f,
    path: f.path ? `${prefix}/${f.path}` : prefix,
  }));
}

/**
 * Audit project-local skills (`.agents/skills/`, `.cursor/skills/`, `.claude/skills/`)
 * and agent instruction docs (`AGENTS.md`, `CLAUDE.md`) strictly inside `projectDir`.
 * Deduplicates `.cursor -> .agents` symlinks and never touches `$HOME`.
 */
export function auditWorkspaceSkills(
  projectDir: string,
  options: { policy?: SecurityPolicy; budget?: Partial<SecurityScanBudget> } = {},
): SecurityScanReport {
  const resolved = path.resolve(projectDir);
  const realRoot = realpathSafe(resolved) ?? resolved;
  const budget: SecurityScanBudget = {
    maxFileBytes: options.budget?.maxFileBytes ?? DEFAULT_SECURITY_BUDGET.maxFileBytes,
    maxFiles: options.budget?.maxFiles ?? DEFAULT_SECURITY_BUDGET.maxFiles,
    maxTotalBytes: options.budget?.maxTotalBytes ?? DEFAULT_SECURITY_BUDGET.maxTotalBytes,
  };

  const rawFindings: SecurityFinding[] = [];
  let filesScanned = 0;
  let skippedOversized = 0;

  // 1. Audit `.agents/` (including `.agents/skills/` and any symlink inside `.agents/`).
  const agentsDir = path.join(realRoot, ".agents");
  const agentsStat = lstatSafe(agentsDir);
  const agentsReal = agentsStat ? realpathSafe(agentsDir) : undefined;
  if (agentsStat) {
    if (agentsStat.isSymbolicLink() && (!agentsReal || !isPathInsideRoot(realRoot, agentsReal))) {
      rawFindings.push({
        ruleId: "SEC_AGENT_SYMLINK",
        severity: "block",
        path: ".agents",
        rationale: "'.agents' is a symlink resolving outside the workspace root.",
        excerpt: sanitizeExcerpt(`.agents -> ${fs.readlinkSync(agentsDir)}`),
        contentHash: hashContentSha256(".agents"),
      });
    } else if (agentsReal && (agentsStat.isDirectory() || lstatSafe(agentsReal)?.isDirectory())) {
      const agentsReport = scanDirectory(agentsReal, {
        targetKind: "workspace-skills",
        budget,
      });
      rawFindings.push(...prefixFindings(agentsReport.findings, ".agents"));
      filesScanned += agentsReport.summary.filesScanned;
      skippedOversized += agentsReport.summary.skippedOversized;
    }
  }

  const scanSubSkillsDir = (skillsPath: string, relPrefix: string): void => {
    const st = lstatSafe(skillsPath);
    if (!st) return;
    if (st.isSymbolicLink()) {
      rawFindings.push({
        ruleId: "SEC_AGENT_SYMLINK",
        severity: "block",
        path: relPrefix,
        rationale: `'${relPrefix}' must not be a symbolic link.`,
        excerpt: sanitizeExcerpt(`${relPrefix} -> ${fs.readlinkSync(skillsPath)}`),
        contentHash: hashContentSha256(relPrefix),
      });
      return;
    }
    if (st.isDirectory()) {
      const r = scanDirectory(skillsPath, { targetKind: "workspace-skills", budget });
      rawFindings.push(...prefixFindings(r.findings, relPrefix));
      filesScanned += r.summary.filesScanned;
      skippedOversized += r.summary.skippedOversized;
    }
  };

  // 2. Audit `.cursor/skills/` ONLY if `.cursor` is not a valid symlink to `.agents`.
  const cursorDir = path.join(realRoot, ".cursor");
  const cursorStat = lstatSafe(cursorDir);
  if (cursorStat) {
    if (cursorStat.isSymbolicLink()) {
      const cursorReal = realpathSafe(cursorDir);
      if (!cursorReal || !isPathInsideRoot(realRoot, cursorReal)) {
        rawFindings.push({
          ruleId: "SEC_AGENT_SYMLINK",
          severity: "block",
          path: ".cursor",
          rationale: "'.cursor' symlink resolves outside the workspace root.",
          excerpt: sanitizeExcerpt(`.cursor -> ${fs.readlinkSync(cursorDir)}`),
          contentHash: hashContentSha256(".cursor"),
        });
      } else if (agentsReal && cursorReal === agentsReal) {
        // Canonical `.cursor -> .agents`: already audited above; skip to prevent duplicate findings.
      } else {
        scanSubSkillsDir(path.join(cursorReal, "skills"), ".cursor/skills");
      }
    } else if (cursorStat.isDirectory()) {
      scanSubSkillsDir(path.join(cursorDir, "skills"), ".cursor/skills");
    }
  }

  // 3. Audit `.claude/skills/`.
  const claudeDir = path.join(realRoot, ".claude");
  const claudeStat = lstatSafe(claudeDir);
  if (claudeStat) {
    if (claudeStat.isSymbolicLink()) {
      const claudeReal = realpathSafe(claudeDir);
      if (!claudeReal || !isPathInsideRoot(realRoot, claudeReal)) {
        rawFindings.push({
          ruleId: "SEC_AGENT_SYMLINK",
          severity: "block",
          path: ".claude",
          rationale: "'.claude' symlink resolves outside the workspace root.",
          excerpt: sanitizeExcerpt(`.claude -> ${fs.readlinkSync(claudeDir)}`),
          contentHash: hashContentSha256(".claude"),
        });
      } else {
        scanSubSkillsDir(path.join(claudeReal, "skills"), ".claude/skills");
      }
    } else if (claudeStat.isDirectory()) {
      scanSubSkillsDir(path.join(claudeDir, "skills"), ".claude/skills");
    }
  }

  // 4. Audit AGENTS.md and CLAUDE.md.
  for (const docName of ["AGENTS.md", "CLAUDE.md"] as const) {
    const docRes = scanSingleDoc(realRoot, docName, budget);
    rawFindings.push(...docRes.findings);
    filesScanned += docRes.filesScanned;
    skippedOversized += docRes.skippedOversized;
  }

  // 5. Offline provenance drift check for local externalRecipes[] with pinned treeHash.
  const loadedManifest = readProjectManifest(realRoot);
  if (loadedManifest?.ok) {
    for (const ext of loadedManifest.manifest.externalRecipes ?? []) {
      if (!ext.treeHash || ext.source.startsWith("github:")) continue;
      const localExtDir = path.resolve(realRoot, ext.source);
      if (!isPathInsideRoot(realRoot, localExtDir)) {
        rawFindings.push({
          ruleId: "SEC_PROVENANCE_DRIFT",
          severity: "warn",
          path: "zealakit.json",
          rationale: `External recipe '${ext.id}' source '${ext.source}' resolves outside workspace root; skipping host hash check.`,
          excerpt: sanitizeExcerpt(`${ext.id}: ${ext.source}`),
          contentHash: hashContentSha256(`${ext.id}:${ext.source}`),
        });
        continue;
      }
      const realExtDir = realpathSafe(localExtDir);
      if (!realExtDir || !isPathInsideRoot(realRoot, realExtDir)) {
        if (lstatSafe(localExtDir)) {
          rawFindings.push({
            ruleId: "SEC_PROVENANCE_DRIFT",
            severity: "warn",
            path: "zealakit.json",
            rationale: `External recipe '${ext.id}' source '${ext.source}' resolves outside workspace root.`,
            excerpt: sanitizeExcerpt(`${ext.id}: ${ext.source}`),
            contentHash: hashContentSha256(`${ext.id}:${ext.source}`),
          });
        }
        continue;
      }
      if (!lstatSafe(realExtDir)?.isDirectory()) continue;
      const actual = computeCanonicalTreeHash(realExtDir);
      if (actual.treeHash !== ext.treeHash) {
        rawFindings.push({
          ruleId: "SEC_PROVENANCE_DRIFT",
          severity: "warn",
          path: "zealakit.json",
          rationale: `External recipe '${ext.id}' treeHash drifted from pinned '${ext.treeHash.slice(0, 19)}' (actual: '${actual.treeHash.slice(0, 19)}').`,
          excerpt: sanitizeExcerpt(`${ext.id}: ${ext.source}`),
          contentHash: actual.treeHash,
        });
      }
    }
  }

  const findings = applySecurityWaivers(rawFindings, undefined, options.policy);
  const { summary, verdict } = summarizeFindings(findings, filesScanned, skippedOversized);

  return {
    schemaVersion: 1,
    targetKind: "workspace-skills",
    targetPath: realRoot,
    verdict,
    summary,
    findings,
  };
}

export function auditSkillDirectory(
  skillDir: string,
  options: { policy?: SecurityPolicy; budget?: Partial<SecurityScanBudget> } = {},
): SecurityScanReport {
  return scanDirectory(skillDir, {
    targetKind: "skill-dir",
    policy: options.policy,
    budget: options.budget,
    computeTreeHash: true,
  });
}
