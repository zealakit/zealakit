import fs from "node:fs";
import path from "node:path";

import { getPackageRoot } from "../scaffold/paths.js";
import { sanitizeExcerpt } from "./excerpt.js";
import { applySecurityWaivers, summarizeFindings } from "./policy.js";
import { scanScriptContent, scanTextPayload } from "./rules.js";
import { computeCanonicalTreeHash, hashContentSha256 } from "./tree-hash.js";
import type {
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
  ".js",
  ".mjs",
  ".cjs",
  ".ts",
  ".mts",
  ".cts",
]);

const MARKDOWN_EXTENSIONS = new Set([".md", ".mdx", ".markdown"]);

let cachedDocsCheckerHash: string | null | undefined;

function getBundledDocsCheckerHash(): string | null {
  if (cachedDocsCheckerHash !== undefined) return cachedDocsCheckerHash;
  try {
    const checkerPath = path.join(
      getPackageRoot(),
      ".agents",
      "skills",
      "repo-docs",
      "check-docs.mjs",
    );
    cachedDocsCheckerHash = fs.existsSync(checkerPath)
      ? hashContentSha256(fs.readFileSync(checkerPath))
      : null;
  } catch {
    cachedDocsCheckerHash = null;
  }
  return cachedDocsCheckerHash;
}

function isVerifiedBundledSkillScript(relPath: string, contentHash: string): boolean {
  if (!relPath.endsWith("repo-docs/check-docs.mjs")) return false;
  const expected = getBundledDocsCheckerHash();
  return expected !== null && expected === contentHash;
}

function isBinaryContent(buf: Buffer): boolean {
  return buf.includes(0);
}

function classifyScanMode(
  relPath: string,
  targetKind: SecurityTargetKind,
): { mode: "markdown" | "script" | "generic"; flagUntrustedScript: boolean } {
  const ext = path.posix.extname(relPath).toLowerCase();
  if (MARKDOWN_EXTENSIONS.has(ext)) {
    return { mode: "markdown", flagUntrustedScript: false };
  }
  if (SCRIPT_EXTENSIONS.has(ext)) {
    const insideSkillTree =
      targetKind === "skill-dir" ||
      targetKind === "workspace-skills" ||
      targetKind === "global-skills" ||
      relPath.startsWith(".agents/") ||
      relPath.includes("/.agents/");
    return { mode: "script", flagUntrustedScript: insideSkillTree };
  }
  return { mode: "generic", flagUntrustedScript: false };
}

export type ScanDirectoryOptions = {
  targetKind?: SecurityTargetKind;
  trustTier?: "first-party" | "external";
  policy?: SecurityPolicy;
  budget?: Partial<SecurityScanBudget>;
  computeTreeHash?: boolean;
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
  let skippedOversized = 0;
  let totalBytes = 0;
  let budgetTruncated = false;

  const visit = (current: string): void => {
    if (budgetTruncated) return;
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
      const fullPath = path.join(current, entry.name);
      const relPosix = path.relative(resolved, fullPath).split(path.sep).join("/");
      scanEntry(fullPath, relPosix);
    }
  };

  const scanEntry = (fullPath: string, relPosix: string): void => {
    const isHighRiskExt =
      MARKDOWN_EXTENSIONS.has(path.extname(relPosix).toLowerCase()) ||
      SCRIPT_EXTENSIONS.has(path.extname(relPosix).toLowerCase());
    const untrustedTarget = options.trustTier !== "first-party";

    let stat: fs.Stats;
    try {
      stat = fs.lstatSync(fullPath);
    } catch {
      return;
    }

    if (stat.isSymbolicLink()) {
      rawFindings.push({
        ruleId: "SEC_AGENT_SYMLINK",
        severity: "block",
        path: relPosix,
        rationale: "Symbolic links are not allowed inside untrusted skill or .agents trees.",
        excerpt: sanitizeExcerpt(`${relPosix} -> ${fs.readlinkSync(fullPath)}`),
        contentHash: hashContentSha256(relPosix),
      });
      return;
    }

    if (stat.isDirectory()) {
      visit(fullPath);
      return;
    }

    if (!stat.isFile()) return;

    if (filesScanned >= budget.maxFiles || totalBytes >= budget.maxTotalBytes) {
      budgetTruncated = true;
      skippedOversized += 1;
      rawFindings.push({
        ruleId: "SEC_OVERSIZED_OR_BINARY_FILE",
        severity: untrustedTarget ? "block" : "warn",
        path: relPosix,
        rationale: "Scan resource budget exceeded; remaining files were skipped.",
        excerpt: sanitizeExcerpt(relPosix),
        contentHash: hashContentSha256(relPosix),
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
        contentHash: hashContentSha256(`${relPosix}:${stat.size}`),
      });
      return;
    }

    const buf = fs.readFileSync(fullPath);
    filesScanned += 1;
    totalBytes += buf.length;
    const contentHash = hashContentSha256(buf);

    if (isBinaryContent(buf)) {
      const isSkillTree =
        isHighRiskExt ||
        relPosix.startsWith(".agents/") ||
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
    const { mode, flagUntrustedScript } = classifyScanMode(relPosix, targetKind);
    const fileFindings = scanTextPayload(text, relPosix, contentHash, mode);
    rawFindings.push(...fileFindings);

    if (
      flagUntrustedScript &&
      !fileFindings.some((f) => f.severity === "block") &&
      !isVerifiedBundledSkillScript(relPosix, contentHash)
    ) {
      rawFindings.push({
        ruleId: "SEC_UNTRUSTED_SKILL_SCRIPT",
        severity: "warn",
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
    scanEntry(resolved, path.basename(resolved));
  } else if (rootStat?.isDirectory()) {
    visit(resolved);
  }

  const treeHash = options.computeTreeHash ? computeCanonicalTreeHash(resolved) : undefined;
  const findings = applySecurityWaivers(rawFindings, treeHash?.treeHash, options.policy);
  const { summary, verdict } = summarizeFindings(findings, filesScanned, skippedOversized);

  return {
    schemaVersion: 1,
    targetKind,
    targetPath: resolved,
    verdict,
    ...(treeHash ? { treeHash } : {}),
    summary,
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
        const mode =
          targetFile.endsWith(".md") || targetFile === "AGENTS.md" || targetFile === "CLAUDE.md"
            ? "markdown"
            : "script";
        const hits = scanTextPayload(payload, virtualPath, contentHash, mode);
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
): SecurityScanReport {
  const baseReport = scanDirectory(recipeDir, {
    targetKind: "external-recipe",
    policy,
    computeTreeHash: true,
  });

  const extraRaw = [...scanTransformPayloads(recipeJson), ...scanNpmScripts(recipeJson)];
  const extraWaived = applySecurityWaivers(extraRaw, baseReport.treeHash?.treeHash, policy);
  const allFindings = [...baseReport.findings, ...extraWaived];
  const { summary, verdict } = summarizeFindings(
    allFindings,
    baseReport.summary.filesScanned,
    baseReport.summary.skippedOversized,
  );

  return {
    ...baseReport,
    verdict,
    summary,
    findings: allFindings,
  };
}
