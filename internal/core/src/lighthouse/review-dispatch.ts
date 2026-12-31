import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

import {
  audit3dBudget,
  detectArtifactManifestKind,
  validateCueSheet,
  validateLicenseManifest,
  validateMultimediaPlan,
} from "@zealakit/zlk-sdk/artifacts";
import {
  auditProductDocs,
  DEFAULT_PRODUCT_SPEC_DIRS,
  parseProductFrontmatter,
} from "@zealakit/zlk-sdk/docs";
import {
  assertPathSegmentsSafe,
  isPathInsideRoot,
  readTextInsideRoot,
  resolveStagingPath,
} from "@zealakit/zlk-sdk/fs";
import {
  sanitizeExcerpt,
  scanDependencyRedirection,
  scanMarkdownContent,
  scanMcpAndPluginManifest,
  scanPackageLifecycleScripts,
  scanTextPayload,
  scanUnicodeStealth,
} from "@zealakit/zlk-sdk/security";

import { inspectGitWorktreeSafe } from "../process/git-safe.js";
import { readProjectManifest } from "../project-manifest.js";
import { checkProjectStructure } from "../project/check.js";
import { getTemplate } from "../registry/catalog.js";
import { auditWorkspaceSkills } from "../security/workspace-audit.js";
import { computeResourceBudget, type ResourceBudget, type TaskWeight } from "./resource-guard.js";
import { listLoadedSatellites } from "./satellite-router.js";

export type ReviewSeverity = "P0" | "P1" | "P2";
export type ReviewTargetKind = "manifest-json" | "product-doc" | "code-or-diff";
export type ReviewIsolationMode = "auto" | "subagent" | "fallback";
export type ReviewMode = "full" | "lite";

export type ReviewIsolationMetadata = {
  requested: ReviewIsolationMode;
  effective: "fresh-subagent" | "fallback-single-pass";
  verifiedFreshContext: boolean;
  provenance: "cli-flag" | "fallback-default";
  stamp:
    | "Context Isolation: Fresh Subagent (Isolated)"
    | "Context Isolation: Fallback (Single-Pass)";
  note?: string;
};

export type ReviewFinding = {
  file: string;
  symbolOrRuleId: string;
  severity: ReviewSeverity;
  category: "security" | "schema" | "license" | "doc-contract" | "drift" | "structure";
  evidence: string;
  remediation: string;
};

export type ReviewValidatorRecord = {
  id: string;
  status: "pass" | "warn" | "fail" | "skipped";
  reason?: string;
};

export type ReviewDispatchSummary = {
  verdict: "Pass" | "Warn" | "Fail";
  requestedMode: ReviewMode;
  effectiveMode: ReviewMode;
  modeEscalated: boolean;
  escalationReason?: string;
  isolation: ReviewIsolationMetadata;
  codeCheck: "ran" | "skipped";
  skillAuditVerdict: string;
  gitState: string;
  commandsRun: string[];
  missingPacks: string[];
  isolatedInputs: string[];
  targetKinds: ReviewTargetKind[];
  validatorsRun: ReviewValidatorRecord[];
  findings: ReviewFinding[];
  truncatedFindingsCount: number;
  driftReportSuggestedPath?: string;
  resourceBudget: ResourceBudget;
  yagniCheckRequired: true;
  failureLoopHint?: string;
  checkOk?: boolean;
};

export type RunDeterministicReviewOptions = {
  targets?: readonly string[];
  mode?: ReviewMode;
  isolation?: ReviewIsolationMode;
  failureLoopHint?: string;
  maxAgents?: number;
  taskWeight?: TaskWeight;
  env?: NodeJS.ProcessEnv;
  fromMetaUrl?: string;
};

/** Usage error thrown when `--target` violates root containment or exceeds limits (exit code 2). */
export class UsageValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UsageValidationError";
  }
}

const MAX_EXPLICIT_TARGETS = 25;
const MAX_TARGET_BYTES = 512 * 1024;
const MAX_LITE_TARGETS = 3;
const MAX_LITE_NON_P0_FINDINGS = 10;

const CANONICAL_MANIFEST_PATHS = [
  "media-output/storyboard.json",
  "media-output/audio/cue-sheet.json",
  "media-output/licenses.json",
  "3d-output/licenses.json",
  "3d-output/scene-spec.json",
] as const;

const SENSITIVE_ESCALATION_PATTERNS: readonly RegExp[] = [
  /^(?:\.agents\/)?skills\//i,
  /(?:^|\/)\.agents\/skills\//i,
  /^(?:AGENTS(?:\.override)?|CLAUDE|GEMINI|CODEX)\.md$/i,
  /(?:^|\/)\.(?:claude|cursor|zlak-flow)\//i,
  /(?:^|\/)(?:zealakit\.config\.json|\.npmrc|mcp\.json|plugin\.json|dockerfile|project\.godot)$/i,
  /^zealakit\.json$/i,
  /(?:^|\/)licenses\.json$/i,
  /(?:^|\/)(?:package\.json|pnpm-lock\.yaml|package-lock\.json|yarn\.lock|Cargo\.lock|go\.sum)$/i,
  /(?:^|\/)security\//i,
  /(?:^|\/)\.github\//i,
];

const BACKTICKED_PATH_RE = /`((?:packages|internal|src|schema|skills)\/[A-Za-z0-9._\-/]+)`/g;

function resolveIsolationMetadata(requested: ReviewIsolationMode): ReviewIsolationMetadata {
  if (requested === "subagent") {
    return {
      requested,
      effective: "fresh-subagent",
      verifiedFreshContext: true,
      provenance: "cli-flag",
      stamp: "Context Isolation: Fresh Subagent (Isolated)",
    };
  }
  return {
    requested,
    effective: "fallback-single-pass",
    verifiedFreshContext: false,
    provenance: "fallback-default",
    stamp: "Context Isolation: Fallback (Single-Pass)",
    note: "Fallback (Unverified Fresh Context): single-pass isolated-input review; fresh subagent isolation not attested.",
  };
}

function mapSecuritySeverity(severity: "block" | "warn" | "info"): ReviewSeverity {
  if (severity === "block") return "P0";
  if (severity === "warn") return "P1";
  return "P2";
}

function mapDiagnosticSeverity(severity: "error" | "warn" | "info"): ReviewSeverity {
  if (severity === "error") return "P0";
  if (severity === "warn") return "P1";
  return "P2";
}

function validateExplicitTargetPath(root: string, rawTarget: string): string {
  const trimmed = rawTarget.trim();
  if (!trimmed) {
    throw new UsageValidationError("Empty --target path is not allowed.");
  }
  if (trimmed.includes("\0")) {
    throw new UsageValidationError(`Invalid --target '${trimmed}': contains NUL byte.`);
  }
  if (path.isAbsolute(trimmed) || /^[A-Za-z]:/.test(trimmed)) {
    throw new UsageValidationError(
      `Invalid --target '${trimmed}': must be a workspace-relative path.`,
    );
  }
  let resolved: string;
  try {
    resolved = resolveStagingPath(root, trimmed);
  } catch (err) {
    throw new UsageValidationError(
      `Invalid --target '${trimmed}': ${err instanceof Error ? err.message : String(err)}`,
    );
  }
  if (!isPathInsideRoot(root, resolved)) {
    throw new UsageValidationError(`Invalid --target '${trimmed}': escapes workspace root.`);
  }
  try {
    assertPathSegmentsSafe(root, resolved, { refuseLeafSymlink: true, label: trimmed });
  } catch (err) {
    throw new UsageValidationError(
      `Invalid --target '${trimmed}': ${err instanceof Error ? err.message : String(err)}`,
    );
  }
  const rel = path.relative(root, resolved).replace(/\\/g, "/");
  if (!rel || rel === "." || rel.startsWith("..")) {
    throw new UsageValidationError(`Invalid --target '${trimmed}': escapes workspace root.`);
  }
  return rel;
}

function checkLiteEscalation(
  requestedMode: ReviewMode,
  explicitTargets: readonly string[],
): { effectiveMode: ReviewMode; modeEscalated: boolean; escalationReason?: string } {
  if (requestedMode !== "lite") {
    return { effectiveMode: "full", modeEscalated: false };
  }
  if (explicitTargets.length === 0) {
    return {
      effectiveMode: "full",
      modeEscalated: true,
      escalationReason: "Auto-escalated from lite to full: unbounded workspace scan (no --target).",
    };
  }
  if (explicitTargets.length > MAX_LITE_TARGETS) {
    return {
      effectiveMode: "full",
      modeEscalated: true,
      escalationReason: `Auto-escalated from lite to full: ${explicitTargets.length} targets exceeds limit (${MAX_LITE_TARGETS}).`,
    };
  }
  for (const rel of explicitTargets) {
    if (SENSITIVE_ESCALATION_PATTERNS.some((re) => re.test(rel))) {
      return {
        effectiveMode: "full",
        modeEscalated: true,
        escalationReason: `Auto-escalated from lite to full: sensitive target '${rel}'.`,
      };
    }
  }
  return { effectiveMode: "lite", modeEscalated: false };
}

function sha256Short(text: string): string {
  return crypto.createHash("sha256").update(text, "utf-8").digest("hex").slice(0, 16);
}

function validateManifestContent(
  rel: string,
  rawText: string,
  findings: ReviewFinding[],
  validatorsRun: ReviewValidatorRecord[],
): boolean {
  const base = path.posix.basename(rel).toLowerCase();
  if (base === "package.json" || base === "tsconfig.json" || base === "zealakit.json") {
    return false;
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch (err) {
    if (detectArtifactManifestKind(rel) === null) return false;
    findings.push({
      file: rel,
      symbolOrRuleId: "MANIFEST_INVALID_JSON",
      severity: "P0",
      category: "schema",
      evidence: sanitizeExcerpt(err instanceof Error ? err.message : String(err), 160),
      remediation: "Fix JSON syntax errors in the manifest file.",
    });
    validatorsRun.push({ id: `manifest:${rel}`, status: "fail", reason: "invalid JSON" });
    return true;
  }

  const kind = detectArtifactManifestKind(rel, parsed);
  if (!kind) return false;

  if (kind === "storyboard") {
    const errors = validateMultimediaPlan(parsed);
    for (const msg of errors) {
      findings.push({
        file: rel,
        symbolOrRuleId: "MULTIMEDIA_PLAN_SCHEMA_INVALID",
        severity: "P0",
        category: "schema",
        evidence: sanitizeExcerpt(msg, 160),
        remediation: "Update storyboard.json to match schema/pack-multimedia-plan.schema.json.",
      });
    }
    validatorsRun.push({
      id: "manifest:storyboard",
      status: errors.length > 0 ? "fail" : "pass",
    });
    return true;
  }

  if (kind === "cue-sheet") {
    const errors = validateCueSheet(parsed);
    for (const msg of errors) {
      findings.push({
        file: rel,
        symbolOrRuleId: "CUE_SHEET_SCHEMA_INVALID",
        severity: "P0",
        category: "schema",
        evidence: sanitizeExcerpt(msg, 160),
        remediation: "Update cue-sheet.json to match schema/pack-cue-sheet.schema.json.",
      });
    }
    validatorsRun.push({
      id: "manifest:cue-sheet",
      status: errors.length > 0 ? "fail" : "pass",
    });
    return true;
  }

  if (kind === "licenses") {
    const errors = validateLicenseManifest(parsed);
    for (const msg of errors) {
      findings.push({
        file: rel,
        symbolOrRuleId: "LICENSE_MANIFEST_INVALID",
        severity: "P0",
        category: "license",
        evidence: sanitizeExcerpt(msg, 160),
        remediation: "Update licenses.json to match schema/pack-licenses.schema.json.",
      });
    }
    validatorsRun.push({
      id: "manifest:licenses",
      status: errors.length > 0 ? "fail" : "pass",
    });
    return true;
  }

  // 3d-scene (audit3dBudget runs validate3dSceneSpec internally)
  const budget = audit3dBudget(parsed);
  if (budget.errors.length > 0) {
    for (const msg of budget.errors) {
      findings.push({
        file: rel,
        symbolOrRuleId: "SCENE_3D_SCHEMA_INVALID",
        severity: "P0",
        category: "schema",
        evidence: sanitizeExcerpt(msg, 160),
        remediation: "Update the 3D scene spec to match schema/pack-3d-scene.schema.json.",
      });
    }
    validatorsRun.push({ id: "manifest:3d-scene", status: "fail" });
    return true;
  }
  let hasWarn = false;
  for (const f of budget.findings) {
    if (f.severity === "info") continue;
    const sev = f.severity === "error" ? "P0" : "P1";
    if (sev === "P1") hasWarn = true;
    findings.push({
      file: rel,
      symbolOrRuleId: f.code,
      severity: sev,
      category: "schema",
      evidence: sanitizeExcerpt(f.message, 160),
      remediation: "Adjust 3D asset triangle/texture budgets or document an exception.",
    });
  }
  validatorsRun.push({
    id: "manifest:3d-scene",
    status: hasWarn ? "warn" : "pass",
  });
  return true;
}

function isProductDocCandidate(rel: string, rawText?: string): boolean {
  const norm = rel.replace(/\\/g, "/");
  if (!/\.(?:md|mdx)$/i.test(norm)) return false;
  if (DEFAULT_PRODUCT_SPEC_DIRS.some((dir) => norm.startsWith(`${dir}/`))) {
    return true;
  }
  if (rawText !== undefined && /^---\r?\n[\s\S]*?\bdocType\s*:/m.test(rawText.slice(0, 2048))) {
    return true;
  }
  return false;
}

function collectProductDocFiles(root: string, explicitTargets: readonly string[]): string[] {
  const isIgnoredName = (rel: string): boolean => {
    const norm = rel.replace(/\\/g, "/");
    const base = path.posix.basename(norm);
    return (
      base === "README.md" ||
      base === "CHANGELOG.md" ||
      /^(?:docs\/product|specs)\/drift(?:\/|$)/i.test(norm)
    );
  };

  if (explicitTargets.length > 0) {
    return explicitTargets.filter((rel) => /\.(?:md|mdx)$/i.test(rel) && !isIgnoredName(rel));
  }
  const out: string[] = [];
  const walk = (relDir: string): void => {
    if (/^(?:docs\/product|specs)\/drift$/i.test(relDir)) return;
    const abs = path.join(root, relDir);
    if (!fs.existsSync(abs)) return;
    try {
      const st = fs.lstatSync(abs);
      if (st.isSymbolicLink() || !st.isDirectory()) return;
      for (const entry of fs.readdirSync(abs, { withFileTypes: true })) {
        if (entry.isSymbolicLink()) continue;
        const child = `${relDir}/${entry.name}`;
        if (entry.isDirectory()) walk(child);
        else if (entry.isFile() && /\.(?:md|mdx)$/i.test(entry.name) && !isIgnoredName(child)) {
          out.push(child);
        }
      }
    } catch {
      // Ignore unreadable directory.
    }
  };
  for (const dir of DEFAULT_PRODUCT_SPEC_DIRS) {
    walk(dir);
  }
  return out.sort();
}

function runDriftProbe(
  root: string,
  docFiles: readonly string[],
  findings: ReviewFinding[],
): number {
  let driftCount = 0;
  for (const relDoc of docFiles) {
    const raw = readTextInsideRoot(root, relDoc, { maxBytes: MAX_TARGET_BYTES });
    if (raw === undefined) continue;
    const fmParsed = parseProductFrontmatter(raw);
    const body = fmParsed.ok ? fmParsed.body : raw;
    const isDraftOrPlanned =
      fmParsed.ok &&
      (fmParsed.frontmatter.status === "draft" || fmParsed.frontmatter.status === "planned");
    const rawLines = body.split(/\r?\n/);
    const proseLines: string[] = [];
    let fenceChar: "`" | "~" | null = null;
    let fenceLen = 0;
    for (const line of rawLines) {
      if (fenceChar) {
        if (new RegExp(`^[ ]{0,3}${fenceChar}{${fenceLen},}\\s*$`).test(line)) {
          fenceChar = null;
          fenceLen = 0;
        }
        continue;
      }
      const open = /^[ ]{0,3}(`{3,}|~{3,})/.exec(line);
      if (open && open[1]) {
        fenceChar = open[1][0] as "`" | "~";
        fenceLen = open[1].length;
        continue;
      }
      proseLines.push(line);
    }
    const proseBody = proseLines.join("\n");
    const seen = new Set<string>();
    for (const match of proseBody.matchAll(BACKTICKED_PATH_RE)) {
      const refPath = match[1];
      if (!refPath || seen.has(refPath)) continue;
      if (refPath.includes("*") || refPath.includes("<") || refPath.includes("..")) continue;
      seen.add(refPath);
      const absRef = path.join(root, refPath);
      if (!isPathInsideRoot(root, absRef)) continue;
      if (!fs.existsSync(absRef)) {
        const sev: ReviewSeverity = isDraftOrPlanned ? "P2" : "P1";
        if (sev === "P1") driftCount += 1;
        findings.push({
          file: relDoc,
          symbolOrRuleId: "DOC_CODE_DRIFT_MISSING_PATH",
          severity: sev,
          category: "drift",
          evidence: sanitizeExcerpt(`Referenced path '${refPath}' not found in workspace.`, 160),
          remediation:
            "Update the document reference, implement the missing file, or record the deviation in a drift report.",
        });
      }
    }
  }
  return driftCount;
}

/**
 * Deterministic Layer-0 + Layer-1 context-driven review dispatcher.
 * Layer 0 security/manifest/license gates always run and fail closed (`verdict: "Fail"`).
 */
export function runDeterministicReview(
  cwd: string,
  options: RunDeterministicReviewOptions = {},
): ReviewDispatchSummary {
  const root = path.resolve(cwd);
  const requestedMode: ReviewMode = options.mode ?? "full";
  const requestedIsolation: ReviewIsolationMode = options.isolation ?? "auto";
  const rawTargets = options.targets ?? [];

  if (rawTargets.length > MAX_EXPLICIT_TARGETS) {
    throw new UsageValidationError(
      `Too many --target paths (${rawTargets.length}). Maximum allowed is ${MAX_EXPLICIT_TARGETS}.`,
    );
  }

  const explicitTargets = [...new Set(rawTargets.map((t) => validateExplicitTargetPath(root, t)))];
  const { effectiveMode, modeEscalated, escalationReason } = checkLiteEscalation(
    requestedMode,
    explicitTargets,
  );
  const isolation = resolveIsolationMetadata(requestedIsolation);

  const findings: ReviewFinding[] = [];
  const validatorsRun: ReviewValidatorRecord[] = [];
  const commandsRun: string[] = ["zealakit skill audit --json"];
  const targetKinds = new Set<ReviewTargetKind>();
  const isolatedInputs = new Set<string>(explicitTargets);

  // Layer 0A: Always-on workspace skill security audit (non-yieldable).
  const skillAudit = auditWorkspaceSkills(root);
  for (const f of skillAudit.findings) {
    findings.push({
      file: f.path,
      symbolOrRuleId: f.ruleId,
      severity: mapSecuritySeverity(f.severity),
      category: "security",
      evidence: sanitizeExcerpt(f.excerpt || f.rationale, 160),
      remediation: f.rationale,
    });
  }
  validatorsRun.push({
    id: "layer0:skill-audit",
    status:
      skillAudit.verdict === "block" ? "fail" : skillAudit.verdict === "warn" ? "warn" : "pass",
  });

  // Layer 0B: Explicit target safety + stealth/markdown scan + manifest validation.
  // Use lstatSync existence check only so symlinked canonical manifests flow into readTextInsideRoot
  // and fail closed with P0 MANIFEST_UNREADABLE rather than being silently skipped.
  const manifestCandidates =
    explicitTargets.length > 0
      ? explicitTargets
      : CANONICAL_MANIFEST_PATHS.filter((rel) => {
          try {
            fs.lstatSync(path.join(root, rel));
            return true;
          } catch {
            return false;
          }
        });

  const targetContentCache = new Map<string, string>();
  for (const rel of explicitTargets) {
    const raw = readTextInsideRoot(root, rel, { maxBytes: MAX_TARGET_BYTES });
    if (raw === undefined) {
      findings.push({
        file: rel,
        symbolOrRuleId: "REVIEW_TARGET_UNREADABLE",
        severity: "P0",
        category: "security",
        evidence: `Target '${rel}' is missing, unreadable, non-regular, or exceeds ${MAX_TARGET_BYTES} bytes.`,
        remediation: "Ensure the target exists, is a regular file <= 512 KiB, and is inside root.",
      });
      continue;
    }
    targetContentCache.set(rel, raw);
    const hash = sha256Short(raw);
    const isMd = /\.(?:md|mdx)$/i.test(rel);
    const isJson = /\.json$/i.test(rel);
    if (isMd) {
      targetKinds.add("product-doc");
      const secFindings = scanMarkdownContent(raw, rel, hash, { trustTier: "external" });
      for (const sf of secFindings) {
        findings.push({
          file: sf.path,
          symbolOrRuleId: sf.ruleId,
          severity: mapSecuritySeverity(sf.severity),
          category: "security",
          evidence: sanitizeExcerpt(sf.excerpt || sf.rationale, 160),
          remediation: sf.rationale,
        });
      }
    } else if (isJson) {
      const secFindings = [
        ...scanUnicodeStealth(raw, rel, hash),
        ...scanPackageLifecycleScripts(raw, rel, hash),
        ...scanMcpAndPluginManifest(raw, rel, hash, { trustTier: "external" }),
        ...scanDependencyRedirection(raw, rel, hash),
      ];
      for (const sf of secFindings) {
        findings.push({
          file: sf.path,
          symbolOrRuleId: sf.ruleId,
          severity: mapSecuritySeverity(sf.severity),
          category: "security",
          evidence: sanitizeExcerpt(sf.excerpt || sf.rationale, 160),
          remediation: sf.rationale,
        });
      }
    } else {
      targetKinds.add("code-or-diff");
      const secFindings = [
        ...scanTextPayload(raw, rel, hash, "script", { trustTier: "external" }),
        ...scanDependencyRedirection(raw, rel, hash),
      ];
      for (const sf of secFindings) {
        findings.push({
          file: sf.path,
          symbolOrRuleId: sf.ruleId,
          severity: mapSecuritySeverity(sf.severity),
          category: "security",
          evidence: sanitizeExcerpt(sf.excerpt || sf.rationale, 160),
          remediation: sf.rationale,
        });
      }
    }
  }

  for (const rel of manifestCandidates) {
    if (!/\.json$/i.test(rel)) continue;
    let raw = targetContentCache.get(rel);
    const alreadyScanned = raw !== undefined;
    if (raw === undefined) {
      if (explicitTargets.includes(rel)) continue; // Already reported unreadable.
      raw = readTextInsideRoot(root, rel, { maxBytes: MAX_TARGET_BYTES });
      if (raw === undefined) {
        findings.push({
          file: rel,
          symbolOrRuleId: "MANIFEST_UNREADABLE",
          severity: "P0",
          category: "schema",
          evidence: `Manifest '${rel}' is unreadable, symlinked, or exceeds ${MAX_TARGET_BYTES} bytes.`,
          remediation: "Ensure the manifest is a regular file <= 512 KiB inside the workspace.",
        });
        continue;
      }
    }
    if (!alreadyScanned) {
      const stealth = scanUnicodeStealth(raw, rel, sha256Short(raw));
      for (const sf of stealth) {
        findings.push({
          file: sf.path,
          symbolOrRuleId: sf.ruleId,
          severity: mapSecuritySeverity(sf.severity),
          category: "security",
          evidence: sanitizeExcerpt(sf.excerpt || sf.rationale, 160),
          remediation: sf.rationale,
        });
      }
    }
    const matched = validateManifestContent(rel, raw, findings, validatorsRun);
    if (matched) {
      targetKinds.add("manifest-json");
      isolatedInputs.add(rel);
    } else if (explicitTargets.includes(rel)) {
      targetKinds.add("code-or-diff");
    }
  }

  // Product docs audit (runs unconditionally with zero @zealakit/zlk-pack-coding dependency).
  const docTargetFilter =
    explicitTargets.length > 0
      ? explicitTargets.filter((rel) => isProductDocCandidate(rel, targetContentCache.get(rel)))
      : undefined;
  let driftReportSuggestedPath: string | undefined;

  if (docTargetFilter === undefined || docTargetFilter.length > 0) {
    const autoDocFiles = collectProductDocFiles(root, explicitTargets).filter((rel) =>
      explicitTargets.length === 0 ? true : isProductDocCandidate(rel, targetContentCache.get(rel)),
    );
    // Layer 0C: run markdown security/stealth scans on auto-discovered product docs too.
    if (explicitTargets.length === 0) {
      for (const relDoc of autoDocFiles) {
        const rawDoc = readTextInsideRoot(root, relDoc, { maxBytes: MAX_TARGET_BYTES });
        if (rawDoc === undefined) continue;
        const secFindings = scanMarkdownContent(rawDoc, relDoc, sha256Short(rawDoc), {
          trustTier: "external",
        });
        for (const sf of secFindings) {
          findings.push({
            file: sf.path,
            symbolOrRuleId: sf.ruleId,
            severity: mapSecuritySeverity(sf.severity),
            category: "security",
            evidence: sanitizeExcerpt(sf.excerpt || sf.rationale, 160),
            remediation: sf.rationale,
          });
        }
      }
    }

    const docAudit = auditProductDocs(
      root,
      docTargetFilter ? { targetFiles: docTargetFilter } : undefined,
    );
    let docFail = false;
    let docWarn = false;
    for (const d of docAudit.diagnostics) {
      if (d.code === "DOC_AUDIT_NO_FILES") continue;
      const sev = mapDiagnosticSeverity(d.severity);
      if (sev === "P0") docFail = true;
      if (sev === "P1") docWarn = true;
      findings.push({
        file: d.path ?? "docs/product",
        symbolOrRuleId: d.code,
        severity: sev,
        category: "doc-contract",
        evidence: sanitizeExcerpt(d.message, 160),
        remediation: d.fixHint ?? "Fix product doc contract issue reported above.",
      });
    }
    if (docAudit.scannedFiles > 0 || docFail || docWarn) {
      targetKinds.add("product-doc");
      validatorsRun.push({
        id: "product-docs",
        status: docFail ? "fail" : docWarn ? "warn" : "pass",
      });
    } else {
      validatorsRun.push({
        id: "product-docs",
        status: "skipped",
        reason: "no product docs found",
      });
    }

    if (effectiveMode === "full") {
      for (const f of autoDocFiles) isolatedInputs.add(f);
      if (autoDocFiles.length > 0) {
        const driftCount = runDriftProbe(root, autoDocFiles, findings);
        if (driftCount > 0) {
          const today = new Date().toISOString().slice(0, 10);
          driftReportSuggestedPath = `docs/product/drift/${today}_DRIFT_REPORT.md`;
          validatorsRun.push({
            id: "doc-code-drift",
            status: "warn",
            reason: `${driftCount} missing referenced path(s)`,
          });
        } else {
          validatorsRun.push({ id: "doc-code-drift", status: "pass" });
        }
      }
    } else {
      validatorsRun.push({
        id: "doc-code-drift",
        status: "skipped",
        reason: "lite mode",
      });
    }
  }

  // Code / project structure check (unchanged condition for empty temp dir compat).
  const gitState = inspectGitWorktreeSafe(root);
  const allSats = listLoadedSatellites({
    fromMetaUrl: options.fromMetaUrl ?? import.meta.url,
    env: options.env,
  });
  const codingSat = allSats.find((s) => s.id === "coding");
  const missingPacks = allSats.filter((s) => !s.installed).map((s) => s.packageName);
  const manifest = readProjectManifest(root);
  let codeCheck: "ran" | "skipped" = "skipped";
  let checkOk: boolean | undefined;

  if (manifest?.ok && (codingSat?.installed || getTemplate(manifest.manifest.template))) {
    const checkReport = checkProjectStructure(root, { strict: true });
    commandsRun.push("zealakit check --strict --json");
    codeCheck = "ran";
    checkOk = checkReport.ok;
    targetKinds.add("code-or-diff");
    for (const d of checkReport.diagnostics) {
      findings.push({
        file: d.path ?? ".",
        symbolOrRuleId: d.code,
        severity: mapDiagnosticSeverity(d.severity),
        category: "structure",
        evidence: sanitizeExcerpt(d.message, 160),
        remediation: d.fixHint ?? "Fix structure check issue reported above.",
      });
    }
    validatorsRun.push({ id: "project-check", status: checkReport.ok ? "pass" : "fail" });
  } else if (manifest && !manifest.ok) {
    findings.push({
      file: "zealakit.json",
      symbolOrRuleId: "ZEALAKIT_MANIFEST_INVALID",
      severity: "P0",
      category: "structure",
      evidence: "zealakit.json exists but could not be parsed or failed validation.",
      remediation: "Fix zealakit.json syntax and schema errors, then re-run `zealakit check`.",
    });
    validatorsRun.push({
      id: "project-check",
      status: "fail",
      reason: "invalid zealakit.json",
    });
  } else {
    validatorsRun.push({
      id: "project-check",
      status: "skipped",
      reason: "no valid zealakit.json",
    });
  }

  const hasP0 = findings.some((f) => f.severity === "P0");
  const hasP1 = findings.some((f) => f.severity === "P1");

  let verdict: "Pass" | "Warn" | "Fail" = "Pass";
  if (hasP0 || skillAudit.verdict === "block" || checkOk === false) {
    verdict = "Fail";
  } else if (hasP1 || skillAudit.verdict === "warn" || (manifest?.ok && codeCheck === "skipped")) {
    verdict = "Warn";
  }

  // Sort findings P0 -> P1 -> P2. Never truncate P0 findings.
  const rank: Record<ReviewSeverity, number> = { P0: 0, P1: 1, P2: 2 };
  findings.sort((a, b) => rank[a.severity] - rank[b.severity]);

  let outputFindings = findings;
  let truncatedFindingsCount = 0;
  if (effectiveMode === "lite") {
    const p0 = findings.filter((f) => f.severity === "P0");
    const nonP0 = findings.filter((f) => f.severity !== "P0");
    if (nonP0.length > MAX_LITE_NON_P0_FINDINGS) {
      truncatedFindingsCount = nonP0.length - MAX_LITE_NON_P0_FINDINGS;
      outputFindings = [...p0, ...nonP0.slice(0, MAX_LITE_NON_P0_FINDINGS)];
    }
  }

  return {
    verdict,
    requestedMode,
    effectiveMode,
    modeEscalated,
    ...(escalationReason ? { escalationReason } : {}),
    isolation,
    codeCheck,
    skillAuditVerdict: skillAudit.verdict,
    gitState,
    commandsRun,
    missingPacks,
    isolatedInputs: [...isolatedInputs].sort(),
    targetKinds: [...targetKinds],
    validatorsRun,
    findings: outputFindings,
    truncatedFindingsCount,
    ...(driftReportSuggestedPath ? { driftReportSuggestedPath } : {}),
    resourceBudget: computeResourceBudget({
      weight: options.taskWeight ?? "light",
      maxAgents: options.maxAgents,
      env: options.env,
    }),
    yagniCheckRequired: true,
    ...(options.failureLoopHint ? { failureLoopHint: options.failureLoopHint } : {}),
    ...(checkOk !== undefined ? { checkOk } : {}),
  };
}

export {
  checkProductArtifacts,
  initProductArtifacts,
  inspectProductArtifacts,
  ProductArtifactError,
  recordProductArtifact,
} from "../project/product-artifacts.js";
