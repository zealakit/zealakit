import fs from "node:fs";
import path from "node:path";

import type {
  SecurityFinding,
  SecurityPolicy,
  SecurityScanSummary,
  SecurityVerdict,
  SecurityWaiver,
} from "./types.js";

function normalizeHash(hash: string): string {
  return hash.replace(/^sha256:/i, "").toLowerCase();
}

function matchesWaiverHash(waiverHash: string, candidateHash: string): boolean {
  if (candidateHash.startsWith("unwaivable:")) return false;
  const w = normalizeHash(waiverHash);
  const c = normalizeHash(candidateHash);
  if (!/^[0-9a-f]{12,64}$/.test(w)) return false;
  return c.startsWith(w);
}

function findMatchingWaiver(
  finding: SecurityFinding,
  treeHash: string | undefined,
  waivers: readonly SecurityWaiver[],
): SecurityWaiver | undefined {
  for (const waiver of waivers) {
    if (waiver.ruleId && waiver.ruleId !== finding.ruleId) continue;
    if (matchesWaiverHash(waiver.hash, finding.contentHash)) return waiver;
    if (treeHash && matchesWaiverHash(waiver.hash, treeHash)) return waiver;
  }
  return undefined;
}

/** Apply hash-bound waivers (only downgrades to `info`, preserving `waivedFrom`). */
export function applySecurityWaivers(
  findings: readonly SecurityFinding[],
  treeHash: string | undefined,
  policy?: SecurityPolicy,
): SecurityFinding[] {
  const waivers = policy?.waivers ?? [];
  if (waivers.length === 0) return [...findings];

  return findings.map((finding) => {
    if (finding.severity === "info") return finding;
    const matched = findMatchingWaiver(finding, treeHash, waivers);
    if (!matched) return finding;
    return {
      ...finding,
      waivedFrom: finding.severity,
      severity: "info",
    };
  });
}

export function loadBaselineFile(baselinePath: string): SecurityWaiver[] {
  const resolved = path.resolve(baselinePath);
  const stat = fs.lstatSync(resolved);
  if (stat.isSymbolicLink() || !stat.isFile()) {
    throw new Error(`Refusing to load non-regular or symlinked baseline file '${resolved}'.`);
  }
  const raw = JSON.parse(fs.readFileSync(resolved, "utf-8")) as unknown;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw new Error(`Baseline file '${resolved}' must be a JSON object.`);
  }
  const rec = raw as Record<string, unknown>;
  if (
    Object.hasOwn(rec, "__proto__") ||
    Object.hasOwn(rec, "constructor") ||
    Object.hasOwn(rec, "prototype")
  ) {
    throw new Error(`Baseline file '${resolved}' contains forbidden prototype keys.`);
  }
  const rawList = rec.waivers ?? rec.suppressions;
  if (!Array.isArray(rawList)) {
    throw new Error(`Baseline file '${resolved}' must contain a 'waivers' array.`);
  }
  const waivers: SecurityWaiver[] = [];
  for (let i = 0; i < rawList.length; i += 1) {
    const item = rawList[i];
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      throw new Error(`Baseline waiver #${i} must be an object.`);
    }
    const entry = item as Record<string, unknown>;
    if (
      Object.hasOwn(entry, "__proto__") ||
      Object.hasOwn(entry, "constructor") ||
      Object.hasOwn(entry, "prototype")
    ) {
      throw new Error(`Baseline waiver #${i} contains forbidden prototype keys.`);
    }
    if (typeof entry.hash !== "string" || !/^(?:sha256:)?[0-9a-f]{12,64}$/i.test(entry.hash)) {
      throw new Error(`Baseline waiver #${i} has invalid 'hash'. Expected 12-64 hex chars.`);
    }
    if (typeof entry.ruleId !== "string" || entry.ruleId.trim().length === 0) {
      throw new Error(`Baseline waiver #${i} must specify a non-empty 'ruleId'.`);
    }
    if (typeof entry.reason !== "string" || entry.reason.trim().length < 12) {
      throw new Error(`Baseline waiver #${i} must specify a 'reason' of at least 12 characters.`);
    }
    waivers.push({
      hash: entry.hash,
      ruleId: entry.ruleId.trim(),
      reason: entry.reason.trim(),
    });
  }
  return waivers;
}

export function summarizeFindings(
  findings: readonly SecurityFinding[],
  filesScanned: number,
  skippedOversized: number,
): { summary: SecurityScanSummary; verdict: SecurityVerdict } {
  let blocked = 0;
  let warnings = 0;
  let info = 0;
  let waived = 0;

  for (const item of findings) {
    if (item.waivedFrom !== undefined) waived += 1;
    if (item.severity === "block") blocked += 1;
    else if (item.severity === "warn") warnings += 1;
    else info += 1;
  }

  const verdict: SecurityVerdict = blocked > 0 ? "block" : warnings > 0 ? "warn" : "pass";
  return {
    summary: { blocked, warnings, info, waived, filesScanned, skippedOversized },
    verdict,
  };
}

function resolveRealOrLexical(target: string): string {
  try {
    return fs.realpathSync(target);
  } catch {
    return path.resolve(target);
  }
}

/**
 * Check whether an external recipe source string matches an explicit `allowedSources`
 * allowlist (`github:owner/*`, `github:owner/repo`, or pinned 40-char SHA).
 */
export function isExternalSourceAllowed(
  spec: string,
  allowedSources: readonly string[] | undefined,
  cwd: string = process.cwd(),
): boolean {
  if (allowedSources === undefined) return true;
  if (allowedSources.length === 0) return false;
  for (const pattern of allowedSources) {
    if (pattern === spec) return true;
    if (
      pattern.startsWith("github:") &&
      !pattern.includes("#") &&
      !pattern.endsWith("/*") &&
      spec.startsWith(`${pattern}#`)
    ) {
      return true;
    }
    if (pattern.endsWith("/*")) {
      const prefix = pattern.slice(0, -1);
      if (pattern.startsWith("github:")) {
        if (spec.startsWith(prefix)) {
          const remainder = spec.slice(prefix.length).split("#")[0] ?? "";
          if (/^[A-Za-z0-9_.-]+$/.test(remainder) && remainder !== "." && remainder !== "..") {
            return true;
          }
        }
      } else if (!spec.startsWith("github:")) {
        const base = resolveRealOrLexical(path.resolve(cwd, prefix.replace(/\/$/, "") || "."));
        const resolvedSpec = resolveRealOrLexical(path.resolve(cwd, spec));
        if (resolvedSpec === base || resolvedSpec.startsWith(`${base}${path.sep}`)) {
          return true;
        }
      }
    }
    if (/^[0-9a-f]{40}$/i.test(pattern) && spec.startsWith("github:")) {
      const hashParts = spec.split("#");
      if (hashParts.length === 2 && hashParts[1]?.toLowerCase() === pattern.toLowerCase()) {
        return true;
      }
    }
  }
  return false;
}
