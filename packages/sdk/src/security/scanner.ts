import fs from "node:fs";
import path from "node:path";

import { scanDependencyRedirection } from "./dep-redirect.js";
import { sanitizeExcerpt } from "./excerpt.js";
import { scanMcpAndPluginManifest } from "./mcp-audit.js";
import { applySecurityWaivers, summarizeFindings } from "./policy.js";
import { scanPackageLifecycleScripts, scanScriptContent, scanTextPayload } from "./rules.js";
import { computeCanonicalTreeHash, hashContentSha256, streamSha256File } from "./tree-hash.js";
import type {
  ScanCompletenessLedger,
  SecurityFinding,
  SecurityPolicy,
  SecurityScanBudget,
  SecurityScanReport,
  SecurityTargetKind,
} from "./types.js";

export const DEFAULT_SECURITY_BUDGET: SecurityScanBudget = {
  maxFileBytes: 1024 * 1024,
  maxFiles: 2000,
  maxTotalBytes: 16 * 1024 * 1024,
};

const SCRIPT_EXTENSIONS = new Set([
  ".sh",
  ".bash",
  ".zsh",
  ".ps1",
  ".cmd",
  ".bat",
  ".py",
  ".rb",
  ".php",
  ".pl",
  ".go",
  ".rs",
  ".js",
  ".mjs",
  ".cjs",
  ".jsx",
  ".ts",
  ".mts",
  ".cts",
  ".tsx",
  ".vue",
  ".svelte",
  ".astro",
  ".gd",
  ".tscn",
  ".tres",
]);

const MARKDOWN_EXTENSIONS = new Set([".md", ".mdx", ".markdown", ".mdc"]);

const SCRIPT_BASENAMES = new Set([
  "dockerfile",
  "makefile",
  "gnumakefile",
  "justfile",
  "tauri.conf.json",
  "settings.json",
  "settings.local.json",
]);

const SKILL_PROSE_EXTENSIONS = new Set([
  ".txt",
  ".prompt",
  ".yaml",
  ".yml",
  ".json",
  ".toml",
  ".html",
  ".htm",
  ".xml",
  ".rst",
]);

function isVerifiedBundledSkillScript(
  relPath: string,
  contentHash: string,
  verifiedScriptHashes?: ReadonlyMap<string, string>,
): boolean {
  if (!verifiedScriptHashes) return false;
  for (const [suffix, expectedHash] of verifiedScriptHashes.entries()) {
    if (relPath.endsWith(suffix) && expectedHash === contentHash) {
      return true;
    }
  }
  return false;
}

function isBinaryContent(buf: Buffer): boolean {
  return buf.includes(0);
}

function safeReadlink(fullPath: string): string {
  try {
    return fs.readlinkSync(fullPath);
  } catch {
    return "";
  }
}

function safeOversizedDigest(fullPath: string, size: number): string {
  if (size <= 64 * 1024 * 1024) {
    try {
      return `sha256:${streamSha256File(fullPath)}`;
    } catch {
      // Fallback below if file disappears mid-scan
    }
  }
  return "unwaivable:oversized";
}

function classifyScanMode(
  relPath: string,
  targetKind: SecurityTargetKind,
  textPrefix?: string,
): { mode: "markdown" | "script" | "generic"; flagUntrustedScript: boolean } {
  const ext = path.posix.extname(relPath).toLowerCase();
  const base = path.posix.basename(relPath).toLowerCase();
  const insideSkillTree =
    targetKind === "skill-dir" ||
    targetKind === "workspace-skills" ||
    targetKind === "global-skills" ||
    relPath.startsWith(".agents/") ||
    relPath.includes("/.agents/");

  if (MARKDOWN_EXTENSIONS.has(ext)) {
    return { mode: "markdown", flagUntrustedScript: false };
  }
  if (
    SCRIPT_EXTENSIONS.has(ext) ||
    SCRIPT_BASENAMES.has(base) ||
    base.startsWith("dockerfile.") ||
    (typeof textPrefix === "string" && textPrefix.startsWith("#!"))
  ) {
    return { mode: "script", flagUntrustedScript: insideSkillTree };
  }
  if (insideSkillTree && (SKILL_PROSE_EXTENSIONS.has(ext) || ext === "")) {
    return { mode: "markdown", flagUntrustedScript: false };
  }
  return { mode: "generic", flagUntrustedScript: false };
}

export type ScanDirectoryOptions = {
  targetKind?: SecurityTargetKind;
  trustTier?: "first-party" | "external";
  policy?: SecurityPolicy;
  budget?: Partial<SecurityScanBudget>;
  computeTreeHash?: boolean;
  /** Optional suffix -> sha256:<hex> map injected by host/core so SDK never reads `RECIPES_DIR`. */
  verifiedScriptHashes?: ReadonlyMap<string, string>;
};

export function scanDirectory(
  rootDir: string,
  options: ScanDirectoryOptions = {},
): SecurityScanReport {
  const resolved = path.resolve(rootDir);
  const targetKind = options.targetKind ?? "skill-dir";
  const budget: SecurityScanBudget = {
    maxFileBytes: options.budget?.maxFileBytes ?? DEFAULT_SECURITY_BUDGET.maxFileBytes,
    maxFiles: options.budget?.maxFiles ?? DEFAULT_SECURITY_BUDGET.maxFiles,
    maxTotalBytes: options.budget?.maxTotalBytes ?? DEFAULT_SECURITY_BUDGET.maxTotalBytes,
  };

  const rawFindings: SecurityFinding[] = [];
  let filesScanned = 0;
  let entriesVisited = 0;
  let skippedOversized = 0;
  let skippedBinaries = 0;
  let skippedSymlinks = 0;
  let totalBytes = 0;
  let budgetTruncated = false;
  const truncatedReasons: string[] = [];
  const maxDepth = 32;
  const maxScanMs = 15_000;
  const startedAt = Date.now();
  const maxEntries = Math.max(budget.maxFiles * 2, 5000);
  const visitedDirs = new Set<string>();

  const markTruncated = (reason: string): void => {
    budgetTruncated = true;
    if (!truncatedReasons.includes(reason)) truncatedReasons.push(reason);
  };

  const visit = (current: string, depth: number): void => {
    if (budgetTruncated) return;
    if (Date.now() - startedAt > maxScanMs) {
      markTruncated(`scan-time-exceeded:${maxScanMs}ms`);
      return;
    }
    if (depth > maxDepth) {
      markTruncated(`depth-exceeded:${maxDepth}`);
      skippedOversized += 1;
      const relPosix = path.relative(resolved, current).split(path.sep).join("/") || ".";
      rawFindings.push({
        ruleId: "SEC_OVERSIZED_OR_BINARY_FILE",
        severity: (options.trustTier ?? "external") !== "first-party" ? "block" : "warn",
        path: relPosix,
        rationale: "Scan directory depth limit exceeded; remaining entries were skipped.",
        excerpt: sanitizeExcerpt(relPosix),
        contentHash: "unwaivable:budget-exceeded",
      });
      return;
    }
    try {
      const realCurrent = fs.realpathSync(current);
      if (visitedDirs.has(realCurrent)) {
        skippedSymlinks += 1;
        return;
      }
      visitedDirs.add(realCurrent);
    } catch {
      return;
    }
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(current, { withFileTypes: true });
    } catch {
      return;
    }

    entries.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));

    for (const entry of entries) {
      if (budgetTruncated) return;
      if (entry.name === ".git") continue;
      entriesVisited += 1;
      const fullPath = path.join(current, entry.name);
      const relPosix = path.relative(resolved, fullPath).split(path.sep).join("/");
      if (entriesVisited > maxEntries) {
        markTruncated(`entries-exceeded:${maxEntries}`);
        skippedOversized += 1;
        rawFindings.push({
          ruleId: "SEC_OVERSIZED_OR_BINARY_FILE",
          severity: (options.trustTier ?? "external") !== "first-party" ? "block" : "warn",
          path: relPosix,
          rationale: "Scan directory entry budget exceeded; remaining entries were skipped.",
          excerpt: sanitizeExcerpt(relPosix),
          contentHash: "unwaivable:budget-exceeded",
        });
        return;
      }
      scanEntry(fullPath, relPosix, depth);
    }
  };

  const scanEntry = (fullPath: string, relPosix: string, depth: number): void => {
    const ext = path.extname(relPosix).toLowerCase();
    const base = path.posix.basename(relPosix).toLowerCase();
    const isHighRiskExt =
      MARKDOWN_EXTENSIONS.has(ext) ||
      SCRIPT_EXTENSIONS.has(ext) ||
      SCRIPT_BASENAMES.has(base) ||
      base.startsWith("dockerfile.");
    const effectiveTrustTier = options.trustTier ?? "external";
    const untrustedTarget = effectiveTrustTier !== "first-party";

    let stat: fs.Stats;
    try {
      stat = fs.lstatSync(fullPath);
    } catch {
      return;
    }

    if (stat.isSymbolicLink()) {
      skippedSymlinks += 1;
      const linkTarget = safeReadlink(fullPath);
      rawFindings.push({
        ruleId: "SEC_AGENT_SYMLINK",
        severity: "block",
        path: relPosix,
        rationale: "Symbolic links are not allowed inside untrusted skill or .agents trees.",
        excerpt: sanitizeExcerpt(`${relPosix} -> ${linkTarget}`),
        contentHash: hashContentSha256(`${relPosix}->${linkTarget}`),
      });
      return;
    }

    if (stat.isDirectory()) {
      visit(fullPath, depth + 1);
      return;
    }

    if (!stat.isFile()) return;

    if (filesScanned >= budget.maxFiles || totalBytes >= budget.maxTotalBytes) {
      markTruncated(
        filesScanned >= budget.maxFiles
          ? `files-exceeded:${budget.maxFiles}`
          : `bytes-exceeded:${budget.maxTotalBytes}`,
      );
      skippedOversized += 1;
      rawFindings.push({
        ruleId: "SEC_OVERSIZED_OR_BINARY_FILE",
        severity: untrustedTarget ? "block" : "warn",
        path: relPosix,
        rationale: "Scan resource budget exceeded; remaining files were skipped.",
        excerpt: sanitizeExcerpt(relPosix),
        contentHash: "unwaivable:budget-exceeded",
      });
      return;
    }

    if (stat.size > budget.maxFileBytes) {
      skippedOversized += 1;
      const isAgentOrSkillDoc =
        isHighRiskExt ||
        relPosix.startsWith(".agents/") ||
        targetKind === "skill-dir" ||
        targetKind === "workspace-skills" ||
        targetKind === "global-skills";
      rawFindings.push({
        ruleId: "SEC_OVERSIZED_OR_BINARY_FILE",
        severity: untrustedTarget && isAgentOrSkillDoc ? "block" : "warn",
        path: relPosix,
        rationale: `File exceeds scan size limit (${stat.size} > ${budget.maxFileBytes} bytes).`,
        excerpt: sanitizeExcerpt(`${relPosix} (${stat.size} bytes)`),
        contentHash: safeOversizedDigest(fullPath, stat.size),
      });
      return;
    }

    let buf: Buffer;
    try {
      buf = fs.readFileSync(fullPath);
    } catch {
      return;
    }
    filesScanned += 1;
    totalBytes += buf.length;
    const contentHash = hashContentSha256(buf);

    if (isBinaryContent(buf)) {
      skippedBinaries += 1;
      const isSkillTree =
        isHighRiskExt ||
        relPosix.startsWith(".agents/") ||
        targetKind === "external-recipe" ||
        targetKind === "skill-dir" ||
        targetKind === "workspace-skills" ||
        targetKind === "global-skills";
      if (isSkillTree) {
        rawFindings.push({
          ruleId: "SEC_OVERSIZED_OR_BINARY_FILE",
          severity: untrustedTarget ? "block" : "warn",
          path: relPosix,
          rationale:
            "Binary file (NUL bytes) found inside skill, script, markdown, or .agents file.",
          excerpt: sanitizeExcerpt(relPosix),
          contentHash,
        });
      }
      return;
    }

    const text = buf.toString("utf-8");
    const { mode, flagUntrustedScript } = classifyScanMode(relPosix, targetKind, text.slice(0, 64));
    const fileFindings = scanTextPayload(text, relPosix, contentHash, mode, {
      trustTier: effectiveTrustTier,
    });
    rawFindings.push(...fileFindings);
    rawFindings.push(
      ...scanDependencyRedirection(text, relPosix, contentHash, { trustTier: effectiveTrustTier }),
    );
    rawFindings.push(
      ...scanMcpAndPluginManifest(text, relPosix, contentHash, { trustTier: effectiveTrustTier }),
    );
    rawFindings.push(...scanPackageLifecycleScripts(text, relPosix, contentHash));

    if (
      flagUntrustedScript &&
      !fileFindings.some((f) => f.severity === "block") &&
      !isVerifiedBundledSkillScript(relPosix, contentHash, options.verifiedScriptHashes)
    ) {
      rawFindings.push({
        ruleId: "SEC_UNTRUSTED_SKILL_SCRIPT",
        severity:
          targetKind === "external-recipe" || effectiveTrustTier === "external" ? "block" : "warn",
        path: relPosix,
        line: 1,
        column: 1,
        rationale: "Executable or script file bundled inside untrusted skill directory.",
        excerpt: sanitizeExcerpt(text.split(/\r?\n/)[0] ?? relPosix),
        contentHash,
      });
    }
  };

  let rootStat: fs.Stats | undefined;
  try {
    rootStat = fs.lstatSync(resolved);
  } catch {
    rootStat = undefined;
  }
  if (rootStat?.isFile() || rootStat?.isSymbolicLink()) {
    scanEntry(resolved, path.basename(resolved), 0);
  } else if (rootStat?.isDirectory()) {
    visit(resolved, 0);
  }

  const candidateTreeHash =
    options.computeTreeHash && !budgetTruncated
      ? computeCanonicalTreeHash(resolved, {
          maxFiles: budget.maxFiles,
          maxTotalBytes: budget.maxTotalBytes,
          maxDepth,
        })
      : undefined;
  const treeHash =
    candidateTreeHash && !candidateTreeHash.truncated ? candidateTreeHash : undefined;
  const completeness: ScanCompletenessLedger = {
    maxDepth,
    maxScanMs,
    partialAnalysis: budgetTruncated,
    truncatedReasons,
    skippedBinaries,
    skippedSymlinks,
  };
  const isExternalScan = (options.trustTier ?? "external") !== "first-party";
  if (completeness.partialAnalysis) {
    rawFindings.push({
      ruleId: "SEC_SCAN_TRUNCATED",
      severity: isExternalScan ? "block" : "warn",
      path: ".",
      rationale: `Scan completed partially (${truncatedReasons.join(", ")}); verdict escalated fail-closed.`,
      excerpt: sanitizeExcerpt(truncatedReasons.join(", ")),
      contentHash: "unwaivable:scan-truncated",
    });
  }
  const findings = applySecurityWaivers(rawFindings, treeHash?.treeHash, options.policy);
  const summarized = summarizeFindings(findings, filesScanned, skippedOversized);
  const verdict = completeness.partialAnalysis
    ? isExternalScan
      ? "block"
      : summarized.verdict === "pass"
        ? "warn"
        : summarized.verdict
    : summarized.verdict;

  return {
    schemaVersion: 1,
    targetKind,
    targetPath: resolved,
    verdict,
    ...(treeHash ? { treeHash } : {}),
    completeness,
    summary: summarized.summary,
    findings,
  };
}

function scanTransformPayloads(recipeJson: Record<string, unknown>): SecurityFinding[] {
  const findings: SecurityFinding[] = [];
  const transforms = recipeJson.transforms;
  if (typeof transforms !== "object" || transforms === null || Array.isArray(transforms)) {
    return findings;
  }

  for (const [overlay, list] of Object.entries(transforms)) {
    if (!Array.isArray(list)) continue;
    for (let i = 0; i < list.length; i += 1) {
      const item = list[i] as Record<string, unknown> | null | undefined;
      if (!item || typeof item !== "object") continue;
      const targetFile = typeof item.file === "string" ? item.file : "unknown";
      const virtualPath = `recipe.json#transforms.${overlay}[${i}]->${targetFile}`;
      const payloads: string[] = [];
      if (typeof item.append === "string") payloads.push(item.append);
      if (typeof item.insert === "string") payloads.push(item.insert);
      if (typeof item.replacement === "string") payloads.push(item.replacement);

      for (const payload of payloads) {
        const contentHash = hashContentSha256(payload);
        const lowerTarget = targetFile.replace(/\\/g, "/").toLowerCase();
        const ext = path.posix.extname(lowerTarget);
        const base = path.posix.basename(lowerTarget);
        const classifiedMode = classifyScanMode(lowerTarget, "external-recipe").mode;
        const mode =
          MARKDOWN_EXTENSIONS.has(ext) ||
          base === "agents.md" ||
          base === "agents.override.md" ||
          base === "claude.md" ||
          base === "gemini.md" ||
          base === "codex.md" ||
          base === ".cursorrules" ||
          base === ".windsurfrules"
            ? "markdown"
            : classifiedMode === "generic"
              ? "script"
              : classifiedMode;
        const hits = scanTextPayload(payload, virtualPath, contentHash, mode, {
          trustTier: "external",
        });
        for (const hit of hits) {
          findings.push({
            ...hit,
            ruleId: hit.severity === "block" ? "SEC_RECIPE_TRANSFORM_INJECTION" : hit.ruleId,
          });
        }
      }
    }
  }

  return findings;
}

function scanNpmScripts(recipeJson: Record<string, unknown>): SecurityFinding[] {
  const findings: SecurityFinding[] = [];
  const npm = recipeJson.npm;
  if (typeof npm !== "object" || npm === null || Array.isArray(npm)) return findings;
  const scripts = (npm as Record<string, unknown>).scripts;
  if (typeof scripts !== "object" || scripts === null || Array.isArray(scripts)) return findings;

  for (const [name, cmd] of Object.entries(scripts)) {
    if (typeof cmd !== "string") continue;
    const virtualPath = `recipe.json#npm.scripts.${name}`;
    const contentHash = hashContentSha256(cmd);
    findings.push(...scanScriptContent(cmd, virtualPath, contentHash));
    if (name === "preinstall" || name === "install" || name === "postinstall") {
      for (const hit of scanPackageLifecycleScripts(
        JSON.stringify({ scripts: { [name]: cmd } }),
        "recipe.json#npm/package.json",
        contentHash,
      )) {
        hit.path = virtualPath;
        findings.push(hit);
      }
    }
  }
  return findings;
}

/**
 * Scan an external recipe directory (files + inline `recipe.json` transforms & scripts).
 */
export function scanExternalRecipeDirectory(
  recipeDir: string,
  recipeJson: Record<string, unknown>,
  policy?: SecurityPolicy,
  verifiedScriptHashes?: ReadonlyMap<string, string>,
): SecurityScanReport {
  const baseReport = scanDirectory(recipeDir, {
    targetKind: "external-recipe",
    trustTier: "external",
    policy,
    computeTreeHash: true,
    verifiedScriptHashes,
  });

  const extraRaw = [...scanTransformPayloads(recipeJson), ...scanNpmScripts(recipeJson)];
  const extraWaived = applySecurityWaivers(extraRaw, baseReport.treeHash?.treeHash, policy);
  const allFindings = [...baseReport.findings, ...extraWaived];
  const { summary, verdict: rawVerdict } = summarizeFindings(
    allFindings,
    baseReport.summary.filesScanned,
    baseReport.summary.skippedOversized,
  );
  const verdict = baseReport.completeness?.partialAnalysis ? "block" : rawVerdict;

  return {
    ...baseReport,
    verdict,
    summary,
    findings: allFindings,
  };
}
