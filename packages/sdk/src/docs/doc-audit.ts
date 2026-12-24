import fs from "node:fs";
import path from "node:path";

import type { StructureDiagnostic } from "../check-types.js";
import { assertPathSegmentsSafe, readTextInsideRoot, resolveStagingPath } from "../fs/index.js";
import { sanitizeExcerpt } from "../security/excerpt.js";
import { walkProjectSourceFilesWithStats } from "../source-utils.js";
import {
  CORE_UX_STATES,
  DEFAULT_PRODUCT_SPEC_DIRS,
  DOC_EXECUTIVE_CONTRACT_MAX_LINES,
  DOC_HARD_LINE_LIMIT,
  DOC_SOFT_LINE_LIMIT,
  OPERATE_UX_STATES,
  type ProductDocType,
  REQUIRED_SECTIONS_BY_DOC_TYPE,
} from "./frontmatter-contract.js";
import { type ParsedProductFrontmatter, parseProductFrontmatter } from "./frontmatter-parser.js";
import {
  normalizeH2Heading,
  type ScannedMarkdown,
  scanProductMarkdown,
} from "./markdown-scanner.js";

const MARKDOWN_EXTENSIONS = new Set([".md", ".mdx"]);
const MAX_DOC_FILES = 500;
const MAX_DOC_BYTES = 512 * 1024;
const SPLIT_CHILD_PLAN_PATH_RE = /^(?:docs\/product|specs)\/plans\/[^/]+\.mdx?$/i;
const SPLIT_CHILD_PLAN_NAME_RE = /^\d{2,3}-[a-z0-9]+(?:-[a-z0-9]+)*\.mdx?$/;
const DRIFT_DIR_RE = /^(?:docs\/product|specs)\/drift(?:\/|$)/i;

export type AuditProductDocsOptions = {
  paths?: readonly string[];
  targetFiles?: readonly string[];
  validPrimitives?: ReadonlySet<string>;
};

export type AuditProductDocsResult = {
  diagnostics: StructureDiagnostic[];
  scannedFiles: number;
  exemptedFiles: number;
  searchedPaths: string[];
  byDocType?: Record<string, number>;
  truncated?: boolean;
  skippedOversized?: number;
};

type ParsedDocRecord = {
  relative: string;
  frontmatter: ParsedProductFrontmatter;
  scanned: ScannedMarkdown;
  body: string;
};

function normalizeRelPosix(rel: string): string {
  return rel.replace(/\\/g, "/").replace(/^(?:\.\/)+/, "");
}

export function isSplitChildPlanPath(relative: string): boolean {
  return SPLIT_CHILD_PLAN_PATH_RE.test(normalizeRelPosix(relative));
}

function isExcludedDocPath(relative: string): boolean {
  const normalized = normalizeRelPosix(relative);
  if (normalized === "README.md" || normalized === "CHANGELOG.md") return true;
  if (normalized.startsWith("plans/") || normalized.startsWith("plans-02/")) return true;
  if (DRIFT_DIR_RE.test(normalized)) return true;
  return false;
}

function isDraftOrPlanned(status: ParsedProductFrontmatter["status"]): boolean {
  return status === "draft" || status === "planned";
}

function resolveInsideRootSafe(
  root: string,
  relPath: string,
): { ok: true; fullPath: string } | { ok: false } {
  if (
    relPath.length === 0 ||
    relPath.startsWith("/") ||
    relPath.includes("\\") ||
    relPath.includes("\0")
  ) {
    return { ok: false };
  }
  try {
    const resolved = resolveStagingPath(root, relPath);
    assertPathSegmentsSafe(root, resolved, { refuseLeafSymlink: true });
    return { ok: true, fullPath: resolved };
  } catch {
    return { ok: false };
  }
}

/** Count non-empty lines inside the `## Executive Contract` H2 section body (fence-aware, excluding heading). */
export function countExecutiveContractLines(body: string): number {
  const lines = body.split(/\r?\n/);
  let inContract = false;
  let fenceChar: "`" | "~" | null = null;
  let fenceLen = 0;
  let count = 0;
  for (const raw of lines) {
    if (fenceChar) {
      const closeRe = new RegExp(`^[ ]{0,3}${fenceChar}{${fenceLen},}\\s*$`);
      if (closeRe.test(raw)) {
        fenceChar = null;
        fenceLen = 0;
      }
      if (inContract && raw.trim() !== "") count += 1;
      continue;
    }
    const openMatch = /^[ ]{0,3}(`{3,}|~{3,})/.exec(raw);
    if (openMatch && openMatch[1]) {
      fenceChar = openMatch[1][0] as "`" | "~";
      fenceLen = openMatch[1].length;
      if (inContract) count += 1;
      continue;
    }
    const trimmed = raw.trim();
    const h2 = /^##\s+(.+)$/.exec(trimmed);
    if (h2 && h2[1]) {
      const normalized = normalizeH2Heading(h2[1]);
      if (inContract) break;
      if (normalized === "executive contract") {
        inContract = true;
      }
      continue;
    }
    if (inContract && trimmed !== "") {
      count += 1;
    }
  }
  return count;
}

/**
 * Pure product-doc auditor shared by `@zealakit/discipline-product` and `zealakit review`.
 * Enforces frontmatter, required sections (incl. split child plans), Executive Contract <= 30 lines,
 * cross-doc ID integrity, UX state matrix, contracts, orphaned TBDs, and size limits.
 */
export function auditProductDocs(
  root: string,
  options: AuditProductDocsOptions = {},
): AuditProductDocsResult {
  const diagnostics: StructureDiagnostic[] = [];
  const searchPaths = [...(options.paths ?? DEFAULT_PRODUCT_SPEC_DIRS)];
  const prefixes = searchPaths.map((p) => (p.endsWith("/") ? p : `${p}/`));

  let fileEntries: Array<{ relative: string }>;
  let truncated = false;
  let skippedOversized = 0;

  if (options.targetFiles && options.targetFiles.length > 0) {
    fileEntries = options.targetFiles
      .map((rel) => normalizeRelPosix(rel))
      .filter((rel) => MARKDOWN_EXTENSIONS.has(path.posix.extname(rel).toLowerCase()))
      .map((relative) => ({ relative }));
  } else {
    const walked = walkProjectSourceFilesWithStats(root, {
      extensions: MARKDOWN_EXTENSIONS,
      prefixes,
      maxFiles: MAX_DOC_FILES,
      maxFileBytes: MAX_DOC_BYTES,
    });
    fileEntries = walked.files;
    truncated = walked.stats.truncated;
    skippedOversized = walked.stats.skippedOversized;

    if (
      walked.stats.truncated ||
      walked.stats.skippedOversized > 0 ||
      walked.stats.skippedSymlinks > 0
    ) {
      const reasons: string[] = [];
      if (walked.stats.truncated) reasons.push(`hit maxFiles=${MAX_DOC_FILES}`);
      if (walked.stats.skippedOversized > 0) {
        reasons.push(`${walked.stats.skippedOversized} oversized file(s) > ${MAX_DOC_BYTES} bytes`);
      }
      if (walked.stats.skippedSymlinks > 0) {
        reasons.push(`${walked.stats.skippedSymlinks} symlink(s) refused`);
      }
      diagnostics.push({
        code: "DOC_AUDIT_TRUNCATED",
        category: "product-docs",
        severity: "warn",
        rule: "doc-audit-truncated",
        message: `Product doc audit scan was incomplete: ${reasons.join(", ")}.`,
        fixHint:
          "Split oversized specs, remove symlinks inside spec dirs, or narrow `docCheck.paths`.",
        autoFixable: false,
      });
    }
  }

  const parsedDocs: ParsedDocRecord[] = [];
  const docByRelPath = new Map<string, ParsedDocRecord>();
  const byDocType: Record<string, number> = {};
  let exemptedFiles = 0;

  for (const file of fileEntries) {
    if (isExcludedDocPath(file.relative)) {
      exemptedFiles += 1;
      continue;
    }
    const raw = readTextInsideRoot(root, file.relative, { maxBytes: MAX_DOC_BYTES });
    if (raw === undefined) continue;

    const isFolderReadme = path.posix.basename(file.relative) === "README.md";
    const parsed = parseProductFrontmatter(raw);
    if (!parsed.ok) {
      if (isFolderReadme && !raw.replace(/^\uFEFF/, "").startsWith("---")) {
        exemptedFiles += 1;
        continue;
      }
      diagnostics.push({
        code: "DOC_FRONTMATTER_INVALID",
        category: "product-docs",
        severity: "warn",
        rule: "doc-frontmatter-valid",
        path: file.relative,
        message: `Invalid frontmatter: ${sanitizeExcerpt(parsed.errors.join(" "), 240)}`,
        fixHint: "Fix YAML frontmatter to match schema/product-doc-frontmatter.schema.json.",
        autoFixable: false,
      });
      continue;
    }

    const scanned = scanProductMarkdown(parsed.body, parsed.bodyStartLine);
    const record: ParsedDocRecord = {
      relative: file.relative,
      frontmatter: parsed.frontmatter,
      scanned,
      body: parsed.body,
    };
    parsedDocs.push(record);
    docByRelPath.set(file.relative, record);
    byDocType[parsed.frontmatter.docType] = (byDocType[parsed.frontmatter.docType] ?? 0) + 1;
  }

  if (parsedDocs.length === 0 && diagnostics.length === 0) {
    diagnostics.push({
      code: "DOC_AUDIT_NO_FILES",
      category: "product-docs",
      severity: "info",
      rule: "doc-audit-presence",
      message: "No product documents found under configured spec directories.",
      fixHint: "Run `zealakit analyze --init` or `zealakit plan --init` to scaffold docs.",
      autoFixable: false,
    });
  }

  const validPrimitives = options.validPrimitives;
  const idLocations = new Map<string, string[]>();
  for (const doc of parsedDocs) {
    for (const id of doc.scanned.definedIds) {
      const list = idLocations.get(id) ?? [];
      list.push(doc.relative);
      idLocations.set(id, list);
    }
  }
  // When auditing explicit targetFiles, also index definedIds from sibling product docs so valid
  // cross-document REQ/NFR/EVT references do not produce false-positive DOC_ID_BROKEN_REF warnings.
  if (options.targetFiles && options.targetFiles.length > 0) {
    const siblings = walkProjectSourceFilesWithStats(root, {
      extensions: MARKDOWN_EXTENSIONS,
      prefixes,
      maxFiles: MAX_DOC_FILES,
      maxFileBytes: MAX_DOC_BYTES,
    });
    for (const sib of siblings.files) {
      if (docByRelPath.has(sib.relative) || isExcludedDocPath(sib.relative)) continue;
      const sibRaw = readTextInsideRoot(root, sib.relative, { maxBytes: MAX_DOC_BYTES });
      if (sibRaw === undefined) continue;
      const sibParsed = parseProductFrontmatter(sibRaw);
      if (!sibParsed.ok) continue;
      const sibScan = scanProductMarkdown(sibParsed.body, sibParsed.bodyStartLine);
      for (const id of sibScan.definedIds) {
        const list = idLocations.get(id) ?? [];
        list.push(sib.relative);
        idLocations.set(id, list);
      }
    }
  }

  // Rule 3: DOC_ID_DUPLICATE (never exempt)
  for (const [id, locations] of idLocations.entries()) {
    if (locations.length > 1) {
      diagnostics.push({
        code: "DOC_ID_DUPLICATE",
        category: "product-docs",
        severity: "warn",
        rule: "doc-id-unique",
        path: locations[0],
        message: `Duplicate identifier '${id}' defined in: ${locations.join(", ")}.`,
        fixHint: `Assign a unique ID so every REQ/NFR/EVT identifier is unambiguous.`,
        autoFixable: false,
      });
    }
  }

  for (const doc of parsedDocs) {
    const { frontmatter: fm, scanned, relative, body } = doc;
    const draftOnly = fm.status === "draft";
    const draftOrPlanned = isDraftOrPlanned(fm.status);
    const tag = fm.surfaceMode ? `${fm.docType}/${fm.surfaceMode}` : fm.docType;
    const childPlan = isSplitChildPlanPath(relative);
    const headingSet = new Set(scanned.headings);

    // Split child-plan filename convention & Executive Contract rule (Plan 11).
    if (childPlan) {
      const baseName = path.posix.basename(relative);
      if (!SPLIT_CHILD_PLAN_NAME_RE.test(baseName)) {
        diagnostics.push({
          code: "DOC_CHILD_PLAN_FILENAME",
          category: "product-docs",
          severity: draftOrPlanned ? "warn" : "error",
          rule: "doc-child-plan-filename",
          path: relative,
          message: `[${tag}] Child plan filename '${baseName}' must match '<order>-<workstream>.md' (e.g. '01-architecture.md').`,
          fixHint: "Rename the child plan using a 2-3 digit prefix and kebab-case slug.",
          autoFixable: false,
        });
      }
      if (fm.docType === "plan" && headingSet.has("executive contract")) {
        diagnostics.push({
          code: "DOC_CHILD_PLAN_DUPLICATE_CONTRACT",
          category: "product-docs",
          severity: "info",
          rule: "doc-child-plan-contract",
          path: relative,
          message: `[${tag}] Child plan includes '## Executive Contract'; keep the Executive Contract only in master docs/product/plan.md.`,
          fixHint: "Remove the duplicate section and link to `../plan.md` instead.",
          autoFixable: false,
        });
      }
    }

    // Rule 2: DOC_SECTION_MISSING (conditional ## Design Tokens on standalone ux-spec;
    // split child plans under docs/product/plans/ require ## Phases & Tasks without duplicating Executive Contract)
    let requiredSections = [...REQUIRED_SECTIONS_BY_DOC_TYPE[fm.docType as ProductDocType]];
    if (fm.docType === "plan" && childPlan) {
      requiredSections = requiredSections.filter((s) => s !== "executive contract");
    }
    if (fm.docType === "ux-spec" && !fm.designSystem) {
      requiredSections.push("design tokens");
    }
    for (const section of requiredSections) {
      if (!headingSet.has(section)) {
        diagnostics.push({
          code: "DOC_SECTION_MISSING",
          category: "product-docs",
          severity: draftOnly ? "info" : "warn",
          rule: "doc-required-sections",
          path: relative,
          message: `[${tag}] Missing required H2 section '## ${section}'.`,
          fixHint: `Add '## ${section}' matching the ${fm.docType} template.`,
          autoFixable: false,
        });
      }
    }

    // Enforce DOC_EXECUTIVE_CONTRACT_MAX_LINES (30) when ## Executive Contract is present (Plan 09).
    if (headingSet.has("executive contract")) {
      const contractLines = countExecutiveContractLines(body);
      if (contractLines > DOC_EXECUTIVE_CONTRACT_MAX_LINES) {
        diagnostics.push({
          code: "DOC_EXEC_CONTRACT_TOO_LONG",
          category: "product-docs",
          severity: draftOrPlanned ? "warn" : "error",
          rule: "doc-exec-contract-length",
          path: relative,
          message: `[${tag}] '## Executive Contract' has ${contractLines} lines (limit: ${DOC_EXECUTIVE_CONTRACT_MAX_LINES}).`,
          fixHint: `Trim '## Executive Contract' to <= ${DOC_EXECUTIVE_CONTRACT_MAX_LINES} lines and move detail into body sections.`,
          autoFixable: false,
        });
      }
    }

    // Rule 4: DOC_ID_BROKEN_REF
    for (const refId of new Set(scanned.referencedIds)) {
      if (!idLocations.has(refId)) {
        diagnostics.push({
          code: "DOC_ID_BROKEN_REF",
          category: "product-docs",
          severity: draftOrPlanned ? "info" : "warn",
          rule: "doc-id-resolvable",
          path: relative,
          message: `[${tag}] Reference to undefined identifier '${refId}'.`,
          fixHint: `Define '${refId}' in a product doc or fix the reference.`,
          autoFixable: false,
        });
      }
    }

    // Rule 5: DOC_REQ_MISSING_GWT (prd only)
    if (fm.docType === "prd") {
      for (const req of scanned.requirementBlocks) {
        if (!req.hasGiven || !req.hasWhen || !req.hasThen) {
          const missing = [
            !req.hasGiven ? "Given" : null,
            !req.hasWhen ? "When" : null,
            !req.hasThen ? "Then" : null,
          ]
            .filter(Boolean)
            .join(", ");
          diagnostics.push({
            code: "DOC_REQ_MISSING_GWT",
            category: "product-docs",
            severity: draftOnly ? "info" : "warn",
            rule: "doc-req-gwt",
            path: relative,
            message: `[${tag}] Requirement '${req.id}' is missing acceptance criteria keyword(s): ${missing}.`,
            fixHint: `Add Given / When / Then lines under '### ${req.id}' in '## Acceptance Criteria'.`,
            autoFixable: false,
          });
        }
      }
    }

    // Rule 6: DOC_UX_STATE_MISSING (ux-spec only, mode-aware)
    if (fm.docType === "ux-spec") {
      const mode = fm.surfaceMode ?? "operate";
      const requiredStates = mode === "operate" ? OPERATE_UX_STATES : CORE_UX_STATES;
      const missingStates = requiredStates.filter((state) => !scanned.coveredUxStates.has(state));
      if (missingStates.length > 0) {
        diagnostics.push({
          code: "DOC_UX_STATE_MISSING",
          category: "product-docs",
          severity: draftOnly ? "info" : "warn",
          rule: "doc-ux-state-matrix",
          path: relative,
          message: `[${tag}] State Matrix omits required state(s) for '${mode}' mode: ${missingStates.join(", ")}.`,
          fixHint: `Add the missing row(s) under '## State Matrix' (optional states may note 'N/A — <reason>').`,
          autoFixable: false,
        });
      }
    }

    // Rule 7: DOC_UX_PRIMITIVE_UNKNOWN (only when catalog grounding is provided)
    if (
      (fm.docType === "ux-system" || fm.docType === "ux-spec") &&
      validPrimitives &&
      validPrimitives.size > 0
    ) {
      for (const primitive of fm.primitives ?? []) {
        if (!primitive.startsWith("@zealakit/")) continue;
        if (!validPrimitives.has(primitive)) {
          diagnostics.push({
            code: "DOC_UX_PRIMITIVE_UNKNOWN",
            category: "product-docs",
            severity: "warn",
            rule: "doc-ux-primitive-catalog",
            path: relative,
            message: `[${tag}] Unknown Zealakit primitive '${sanitizeExcerpt(primitive, 80)}' not found in the static package catalog.`,
            fixHint:
              "Verify package/subpath names via `zealakit info --include-catalog` or MCP `list_recipes`.",
            autoFixable: false,
          });
        }
      }
    }

    // Rule 8: DOC_UX_SYSTEM_REF_INVALID (ux-spec when designSystem set)
    if (fm.docType === "ux-spec" && fm.designSystem) {
      const refPath = normalizeRelPosix(fm.designSystem);
      const safe = resolveInsideRootSafe(root, refPath);
      if (!safe.ok) {
        diagnostics.push({
          code: "DOC_UX_SYSTEM_REF_INVALID",
          category: "product-docs",
          severity: "warn",
          rule: "doc-ux-system-ref",
          path: relative,
          message: `[${tag}] designSystem path '${sanitizeExcerpt(refPath, 120)}' escapes the project root or uses a symlink.`,
          fixHint:
            "Use a safe workspace-relative POSIX path pointing to a `docType: ux-system` file.",
          autoFixable: false,
        });
      } else if (refPath === relative) {
        diagnostics.push({
          code: "DOC_UX_SYSTEM_REF_INVALID",
          category: "product-docs",
          severity: "warn",
          rule: "doc-ux-system-ref",
          path: relative,
          message: `[${tag}] designSystem cannot reference itself ('${sanitizeExcerpt(refPath, 120)}').`,
          fixHint: "Point `designSystem` to a separate `docType: ux-system` document.",
          autoFixable: false,
        });
      } else {
        const cached = docByRelPath.get(refPath);
        if (cached) {
          if (cached.frontmatter.docType !== "ux-system") {
            diagnostics.push({
              code: "DOC_UX_SYSTEM_REF_INVALID",
              category: "product-docs",
              severity: "warn",
              rule: "doc-ux-system-ref",
              path: relative,
              message: `[${tag}] designSystem '${sanitizeExcerpt(refPath, 120)}' has docType '${cached.frontmatter.docType}', expected 'ux-system'.`,
              fixHint: "Point `designSystem` to a valid `docType: ux-system` file.",
              autoFixable: false,
            });
          }
        } else if (!fs.existsSync(safe.fullPath)) {
          diagnostics.push({
            code: "DOC_UX_SYSTEM_REF_INVALID",
            category: "product-docs",
            severity: draftOrPlanned ? "info" : "warn",
            rule: "doc-ux-system-ref",
            path: relative,
            message: `[${tag}] designSystem file '${sanitizeExcerpt(refPath, 120)}' does not exist.`,
            fixHint: "Create the referenced `ux-system` doc or update `designSystem`.",
            autoFixable: false,
          });
        } else {
          const targetRaw = readTextInsideRoot(root, refPath, { maxBytes: MAX_DOC_BYTES });
          const targetParsed =
            targetRaw !== undefined ? parseProductFrontmatter(targetRaw) : undefined;
          if (
            !targetParsed ||
            !targetParsed.ok ||
            targetParsed.frontmatter.docType !== "ux-system"
          ) {
            diagnostics.push({
              code: "DOC_UX_SYSTEM_REF_INVALID",
              category: "product-docs",
              severity: "warn",
              rule: "doc-ux-system-ref",
              path: relative,
              message: `[${tag}] designSystem '${sanitizeExcerpt(refPath, 120)}' is not a valid 'docType: ux-system' document.`,
              fixHint: "Fix frontmatter on the target file so it declares `docType: ux-system`.",
              autoFixable: false,
            });
          }
        }
      }
    }

    // Rule 9: DOC_CONTRACT_MISSING (all doc types)
    for (const contractPath of fm.contracts ?? []) {
      const safe = resolveInsideRootSafe(root, contractPath);
      if (!safe.ok) {
        diagnostics.push({
          code: "DOC_CONTRACT_MISSING",
          category: "product-docs",
          severity: "warn",
          rule: "doc-contract-exists",
          path: relative,
          message: `[${tag}] Contract path '${sanitizeExcerpt(contractPath, 120)}' escapes the project root or uses a symlink.`,
          fixHint: "Use a safe workspace-relative POSIX path inside the repository.",
          autoFixable: false,
        });
      } else if (!fs.existsSync(safe.fullPath)) {
        diagnostics.push({
          code: "DOC_CONTRACT_MISSING",
          category: "product-docs",
          severity: draftOrPlanned ? "info" : "warn",
          rule: "doc-contract-exists",
          path: relative,
          message: `[${tag}] Referenced contract path '${sanitizeExcerpt(contractPath, 120)}' does not exist.`,
          fixHint:
            "Create the contract file or keep status as `draft`/`planned` until implemented.",
          autoFixable: false,
        });
      }
    }

    // Rule 10: DOC_TBD_ORPHANED (never exempt)
    if (scanned.orphanedPlaceholderLines.length > 0) {
      diagnostics.push({
        code: "DOC_TBD_ORPHANED",
        category: "product-docs",
        severity: "warn",
        rule: "doc-tbd-owned",
        path: relative,
        message: `[${tag}] Found ${scanned.orphanedPlaceholderLines.length} unowned TBD/TODO placeholder(s) at line(s): ${scanned.orphanedPlaceholderLines.slice(0, 5).join(", ")}.`,
        fixHint: "Assign an owner (`TBD(@handle)`) or resolve the placeholder.",
        autoFixable: false,
      });
    }

    // Rule 11: DOC_SIZE_EXCEEDED
    if (!scanned.hasSizeWaiver) {
      if (scanned.nonBlankBodyLines > DOC_HARD_LINE_LIMIT) {
        diagnostics.push({
          code: "DOC_SIZE_EXCEEDED",
          category: "product-docs",
          severity: "warn",
          rule: "doc-size-budget",
          path: relative,
          message: `[${tag}] Document has ${scanned.nonBlankBodyLines} non-blank body lines (hard ceiling: ${DOC_HARD_LINE_LIMIT}).`,
          fixHint:
            "Split into focused feature specs or add single-line `<!-- zealakit-doc-allow: size -->`.",
          autoFixable: false,
        });
      } else if (scanned.nonBlankBodyLines > DOC_SOFT_LINE_LIMIT) {
        diagnostics.push({
          code: "DOC_SIZE_EXCEEDED",
          category: "product-docs",
          severity: "info",
          rule: "doc-size-budget",
          path: relative,
          message: `[${tag}] Document has ${scanned.nonBlankBodyLines} non-blank body lines (soft budget: ${DOC_SOFT_LINE_LIMIT}).`,
          fixHint: "Consider splitting into focused specs before reaching the hard ceiling.",
          autoFixable: false,
        });
      }
    }
  }

  return {
    diagnostics,
    scannedFiles: parsedDocs.length,
    exemptedFiles,
    searchedPaths: searchPaths,
    ...(Object.keys(byDocType).length > 0 ? { byDocType } : {}),
    ...(truncated ? { truncated: true } : {}),
    ...(skippedOversized > 0 ? { skippedOversized } : {}),
  };
}
