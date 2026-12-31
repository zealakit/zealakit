import fs from "node:fs";
import path from "node:path";

import {
  scanDependencyRedirection,
  scanMarkdownContent,
  scanMcpAndPluginManifest,
  scanScriptContent,
} from "@zealakit/zlk-sdk/security";

import { readProjectManifest } from "../project-manifest.js";
import { isPathInsideRoot } from "../scaffold/paths.js";
import { sanitizeExcerpt } from "./excerpt.js";
import { applySecurityWaivers, summarizeFindings } from "./policy.js";
import { DEFAULT_SECURITY_BUDGET, scanDirectory } from "./scanner.js";
import { computeCanonicalTreeHash, hashContentSha256, streamSha256File } from "./tree-hash.js";
import type {
  ScanCompletenessLedger,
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

function safeReadlink(target: string): string {
  try {
    return fs.readlinkSync(target);
  } catch {
    return "";
  }
}

function safeOversizedDigest(fullPath: string, docName: string, size: number): string {
  if (size <= 64 * 1024 * 1024) {
    try {
      return `sha256:${streamSha256File(fullPath)}`;
    } catch {
      // Fallback below
    }
  }
  return "unwaivable:oversized";
}

function scanSingleDoc(
  realRoot: string,
  docName: string,
  budget: SecurityScanBudget,
  mode: "markdown" | "script" = "markdown",
): { findings: SecurityFinding[]; filesScanned: number; skippedOversized: number } {
  const fullPath = path.join(realRoot, docName);
  const stat = lstatSafe(fullPath);
  if (!stat) return { findings: [], filesScanned: 0, skippedOversized: 0 };

  const resolved = realpathSafe(fullPath);
  if (!resolved || !isPathInsideRoot(realRoot, resolved)) {
    const linkTarget = stat.isSymbolicLink() ? safeReadlink(fullPath) : (resolved ?? "");
    return {
      findings: [
        {
          ruleId: "SEC_AGENT_SYMLINK",
          severity: "block",
          path: docName,
          rationale: `Agent instruction file '${docName}' resolves outside the workspace root.`,
          excerpt: sanitizeExcerpt(`${docName} -> ${linkTarget}`),
          contentHash: hashContentSha256(`${docName}->${linkTarget}`),
        },
      ],
      filesScanned: 0,
      skippedOversized: 0,
    };
  }

  const fileStat = lstatSafe(resolved);
  if (!fileStat || !fileStat.isFile()) {
    return { findings: [], filesScanned: 0, skippedOversized: 0 };
  }

  if (fileStat.size > budget.maxFileBytes) {
    return {
      findings: [
        {
          ruleId: "SEC_OVERSIZED_OR_BINARY_FILE",
          severity: "block",
          path: docName,
          rationale: `Agent doc '${docName}' exceeds scan size limit (${fileStat.size} > ${budget.maxFileBytes} bytes).`,
          excerpt: sanitizeExcerpt(`${docName} (${fileStat.size} bytes)`),
          contentHash: safeOversizedDigest(resolved, docName, fileStat.size),
        },
      ],
      filesScanned: 0,
      skippedOversized: 1,
    };
  }

  let buf: Buffer;
  try {
    buf = fs.readFileSync(resolved);
  } catch {
    return { findings: [], filesScanned: 0, skippedOversized: 0 };
  }
  const contentHash = hashContentSha256(buf);
  if (buf.includes(0)) {
    return {
      findings: [
        {
          ruleId: "SEC_OVERSIZED_OR_BINARY_FILE",
          severity: "block",
          path: docName,
          rationale: `Binary file (NUL bytes) found at agent instruction path '${docName}'.`,
          excerpt: sanitizeExcerpt(docName),
          contentHash,
        },
      ],
      filesScanned: 1,
      skippedOversized: 0,
    };
  }

  const text = buf.toString("utf-8");
  const findings: SecurityFinding[] =
    mode === "script"
      ? [...scanScriptContent(text, docName, contentHash)]
      : [...scanMarkdownContent(text, docName, contentHash, { trustTier: "external" })];
  if (mode === "script" && docName.toLowerCase().endsWith(".json")) {
    findings.push(
      ...scanMcpAndPluginManifest(text, docName, contentHash, { trustTier: "external" }),
    );
  }
  findings.push(
    ...scanDependencyRedirection(text, docName, contentHash, { trustTier: "external" }),
  );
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
  let partialAnalysis = false;
  const truncatedReasons: string[] = [];
  let skippedBinaries = 0;
  let skippedSymlinks = 0;
  let maxDepthSeen = 0;
  let maxScanMsSeen = 0;
  const mergeCompleteness = (ledger?: ScanCompletenessLedger): void => {
    if (!ledger) return;
    if (ledger.partialAnalysis) partialAnalysis = true;
    for (const reason of ledger.truncatedReasons) {
      if (!truncatedReasons.includes(reason)) truncatedReasons.push(reason);
    }
    skippedBinaries += ledger.skippedBinaries;
    skippedSymlinks += ledger.skippedSymlinks;
    if (ledger.maxDepth > maxDepthSeen) maxDepthSeen = ledger.maxDepth;
    if (ledger.maxScanMs > maxScanMsSeen) maxScanMsSeen = ledger.maxScanMs;
  };

  // 1. Audit `.agents/` (including `.agents/skills/` and any symlink inside `.agents/`).
  const agentsDir = path.join(realRoot, ".agents");
  const agentsStat = lstatSafe(agentsDir);
  const agentsReal = agentsStat ? realpathSafe(agentsDir) : undefined;
  if (agentsStat) {
    if (agentsStat.isSymbolicLink() && (!agentsReal || !isPathInsideRoot(realRoot, agentsReal))) {
      const linkTarget = safeReadlink(agentsDir);
      rawFindings.push({
        ruleId: "SEC_AGENT_SYMLINK",
        severity: "block",
        path: ".agents",
        rationale: "'.agents' is a symlink resolving outside the workspace root.",
        excerpt: sanitizeExcerpt(`.agents -> ${linkTarget}`),
        contentHash: hashContentSha256(`.agents->${linkTarget}`),
      });
    } else if (agentsReal && (agentsStat.isDirectory() || lstatSafe(agentsReal)?.isDirectory())) {
      const agentsReport = scanDirectory(agentsReal, {
        targetKind: "workspace-skills",
        trustTier: "external",
        budget,
      });
      rawFindings.push(...prefixFindings(agentsReport.findings, ".agents"));
      filesScanned += agentsReport.summary.filesScanned;
      skippedOversized += agentsReport.summary.skippedOversized;
      mergeCompleteness(agentsReport.completeness);
    }
  }

  const scanSubSkillsDir = (skillsPath: string, relPrefix: string): void => {
    const st = lstatSafe(skillsPath);
    if (!st) return;
    if (st.isSymbolicLink()) {
      const linkTarget = safeReadlink(skillsPath);
      rawFindings.push({
        ruleId: "SEC_AGENT_SYMLINK",
        severity: "block",
        path: relPrefix,
        rationale: `'${relPrefix}' must not be a symbolic link.`,
        excerpt: sanitizeExcerpt(`${relPrefix} -> ${linkTarget}`),
        contentHash: hashContentSha256(`${relPrefix}->${linkTarget}`),
      });
      return;
    }
    if (st.isDirectory()) {
      const r = scanDirectory(skillsPath, {
        targetKind: "workspace-skills",
        trustTier: "external",
        budget,
      });
      rawFindings.push(...prefixFindings(r.findings, relPrefix));
      filesScanned += r.summary.filesScanned;
      skippedOversized += r.summary.skippedOversized;
      mergeCompleteness(r.completeness);
    }
  };

  // 2. Audit `.cursor/skills/` & `.cursor/rules/` ONLY if `.cursor` is not a valid symlink to `.agents`.
  const cursorDir = path.join(realRoot, ".cursor");
  const cursorStat = lstatSafe(cursorDir);
  if (cursorStat) {
    if (cursorStat.isSymbolicLink()) {
      const cursorReal = realpathSafe(cursorDir);
      if (!cursorReal || !isPathInsideRoot(realRoot, cursorReal)) {
        const linkTarget = safeReadlink(cursorDir);
        rawFindings.push({
          ruleId: "SEC_AGENT_SYMLINK",
          severity: "block",
          path: ".cursor",
          rationale: "'.cursor' symlink resolves outside the workspace root.",
          excerpt: sanitizeExcerpt(`.cursor -> ${linkTarget}`),
          contentHash: hashContentSha256(`.cursor->${linkTarget}`),
        });
      } else if (agentsReal && cursorReal === agentsReal) {
        // Canonical `.cursor -> .agents`: already audited above; skip to prevent duplicate findings.
      } else {
        scanSubSkillsDir(path.join(cursorReal, "skills"), ".cursor/skills");
        scanSubSkillsDir(path.join(cursorReal, "rules"), ".cursor/rules");
      }
    } else if (cursorStat.isDirectory()) {
      scanSubSkillsDir(path.join(cursorDir, "skills"), ".cursor/skills");
      scanSubSkillsDir(path.join(cursorDir, "rules"), ".cursor/rules");
    }
  }

  // 3. Audit `.claude/` (`skills/`, `rules/`, `commands/`, `agents/`, `CLAUDE.md`, `settings*.json`).
  const claudeDir = path.join(realRoot, ".claude");
  const claudeStat = lstatSafe(claudeDir);
  if (claudeStat) {
    let claudeEscaped = false;
    let claudeMatchesAgents = false;
    if (claudeStat.isSymbolicLink()) {
      const claudeReal = realpathSafe(claudeDir);
      if (!claudeReal || !isPathInsideRoot(realRoot, claudeReal)) {
        claudeEscaped = true;
        const linkTarget = safeReadlink(claudeDir);
        rawFindings.push({
          ruleId: "SEC_AGENT_SYMLINK",
          severity: "block",
          path: ".claude",
          rationale: "'.claude' symlink resolves outside the workspace root.",
          excerpt: sanitizeExcerpt(`.claude -> ${linkTarget}`),
          contentHash: hashContentSha256(`.claude->${linkTarget}`),
        });
      } else if (agentsReal && claudeReal === agentsReal) {
        claudeMatchesAgents = true;
      } else {
        for (const sub of ["skills", "rules", "commands", "agents"] as const) {
          scanSubSkillsDir(path.join(claudeReal, sub), `.claude/${sub}`);
        }
      }
    } else if (claudeStat.isDirectory()) {
      for (const sub of ["skills", "rules", "commands", "agents"] as const) {
        scanSubSkillsDir(path.join(claudeDir, sub), `.claude/${sub}`);
      }
    }
    if (!claudeEscaped && !claudeMatchesAgents) {
      for (const relDoc of [
        ".claude/CLAUDE.md",
        ".claude/settings.json",
        ".claude/settings.local.json",
      ] as const) {
        const res = scanSingleDoc(
          realRoot,
          relDoc,
          budget,
          relDoc.endsWith(".json") ? "script" : "markdown",
        );
        rawFindings.push(...res.findings);
        filesScanned += res.filesScanned;
        skippedOversized += res.skippedOversized;
      }
    }
  }

  // 4. Audit root agent instruction files & MCP configs.
  for (const docName of [
    "AGENTS.md",
    "AGENTS.override.md",
    "CLAUDE.md",
    ".cursorrules",
    ".windsurfrules",
    ".github/copilot-instructions.md",
    "GEMINI.md",
    "CODEX.md",
  ] as const) {
    const docRes = scanSingleDoc(realRoot, docName, budget, "markdown");
    rawFindings.push(...docRes.findings);
    filesScanned += docRes.filesScanned;
    skippedOversized += docRes.skippedOversized;
  }
  for (const mcpName of ["mcp.json", ".mcp.json"] as const) {
    const mcpRes = scanSingleDoc(realRoot, mcpName, budget, "script");
    rawFindings.push(...mcpRes.findings);
    filesScanned += mcpRes.filesScanned;
    skippedOversized += mcpRes.skippedOversized;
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
          rationale: `External recipe '${sanitizeExcerpt(ext.id, 64)}' source '${sanitizeExcerpt(ext.source, 120)}' resolves outside workspace root; skipping host hash check.`,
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
            rationale: `External recipe '${sanitizeExcerpt(ext.id, 64)}' source '${sanitizeExcerpt(ext.source, 120)}' resolves outside workspace root.`,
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
          rationale: `External recipe '${sanitizeExcerpt(ext.id, 64)}' treeHash drifted from pinned '${ext.treeHash.slice(0, 19)}' (actual: '${actual.treeHash.slice(0, 19)}').`,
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
    ...(maxDepthSeen > 0 || partialAnalysis
      ? {
          completeness: {
            maxDepth: maxDepthSeen,
            maxScanMs: maxScanMsSeen,
            partialAnalysis,
            truncatedReasons,
            skippedBinaries,
            skippedSymlinks,
          },
        }
      : {}),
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
    trustTier: "external",
    policy: options.policy,
    budget: options.budget,
    computeTreeHash: true,
  });
}
