import fs from "node:fs";
import path from "node:path";

import {
  assertPathSegmentsSafe,
  type CheckAnalyzer,
  type CheckAnalyzerContext,
  type CheckAnalyzerResult,
  getAllCatalogPackages,
  readTextInsideRoot,
  resolveStagingPath,
  sanitizeExcerpt,
  type StructureDiagnostic,
  walkProjectSourceFilesWithStats,
} from "@zealakit/core/discipline";

import {
  CORE_UX_STATES,
  DEFAULT_PRODUCT_SPEC_DIRS,
  DOC_HARD_LINE_LIMIT,
  DOC_SOFT_LINE_LIMIT,
  OPERATE_UX_STATES,
  type ProductDocType,
  REQUIRED_SECTIONS_BY_DOC_TYPE,
} from "./frontmatter-contract.js";
import { type ParsedProductFrontmatter, parseProductFrontmatter } from "./frontmatter-parser.js";
import { type ScannedMarkdown, scanProductMarkdown } from "./markdown-scanner.js";

const MARKDOWN_EXTENSIONS = new Set([".md", ".mdx"]);
const MAX_DOC_FILES = 500;
const MAX_DOC_BYTES = 512 * 1024;

type ParsedDocRecord = {
  relative: string;
  frontmatter: ParsedProductFrontmatter;
  scanned: ScannedMarkdown;
};

function isExcludedDocPath(relative: string): boolean {
  const normalized = relative.replace(/\\/g, "/");
  if (normalized === "README.md" || normalized === "CHANGELOG.md") return true;
  if (normalized.startsWith("plans/") || normalized.includes("/plans/")) return true;
  if (normalized.startsWith("plans-02/") || normalized.includes("/plans-02/")) return true;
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

function buildCatalogPrimitiveSet(): Set<string> {
  const valid = new Set<string>();
  for (const pkg of getAllCatalogPackages()) {
    valid.add(pkg.name);
    for (const exp of pkg.exports) {
      if (exp.subpath === "." || exp.subpath === "") continue;
      const suffix = exp.subpath.replace(/^\.\//, "");
      if (suffix.length > 0) {
        valid.add(`${pkg.name}/${suffix}`);
      }
    }
  }
  return valid;
}

export const productDocCheckAnalyzer: CheckAnalyzer = {
  id: "discipline-product-docs",
  discipline: "product",
  run(context: CheckAnalyzerContext): CheckAnalyzerResult {
    const diagnostics: StructureDiagnostic[] = [];
    const prefixes = (context.docCheck?.paths ?? DEFAULT_PRODUCT_SPEC_DIRS).map((p) =>
      p.endsWith("/") ? p : `${p}/`,
    );
    const { files, stats } = walkProjectSourceFilesWithStats(context.root, {
      extensions: MARKDOWN_EXTENSIONS,
      prefixes,
      maxFiles: MAX_DOC_FILES,
      maxFileBytes: MAX_DOC_BYTES,
    });

    if (stats.truncated || stats.skippedOversized > 0 || stats.skippedSymlinks > 0) {
      const reasons: string[] = [];
      if (stats.truncated) reasons.push(`hit maxFiles=${MAX_DOC_FILES}`);
      if (stats.skippedOversized > 0)
        reasons.push(`${stats.skippedOversized} oversized file(s) > ${MAX_DOC_BYTES} bytes`);
      if (stats.skippedSymlinks > 0) reasons.push(`${stats.skippedSymlinks} symlink(s) refused`);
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

    const parsedDocs: ParsedDocRecord[] = [];
    const docByRelPath = new Map<string, ParsedDocRecord>();
    const byDocType: Record<string, number> = {};
    let exemptedFiles = 0;

    for (const file of files) {
      if (isExcludedDocPath(file.relative)) {
        exemptedFiles += 1;
        continue;
      }
      const raw = readTextInsideRoot(context.root, file.relative, { maxBytes: MAX_DOC_BYTES });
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
      };
      parsedDocs.push(record);
      docByRelPath.set(file.relative, record);
      byDocType[parsed.frontmatter.docType] = (byDocType[parsed.frontmatter.docType] ?? 0) + 1;
    }

    const validPrimitives = buildCatalogPrimitiveSet();
    const idLocations = new Map<string, string[]>();
    for (const doc of parsedDocs) {
      for (const id of doc.scanned.definedIds) {
        const list = idLocations.get(id) ?? [];
        list.push(doc.relative);
        idLocations.set(id, list);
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
      const { frontmatter: fm, scanned, relative } = doc;
      const draftOnly = fm.status === "draft";
      const draftOrPlanned = isDraftOrPlanned(fm.status);
      const tag = fm.surfaceMode ? `${fm.docType}/${fm.surfaceMode}` : fm.docType;

      // Rule 2: DOC_SECTION_MISSING (conditional ## Design Tokens on standalone ux-spec)
      const requiredSections = [...REQUIRED_SECTIONS_BY_DOC_TYPE[fm.docType as ProductDocType]];
      if (fm.docType === "ux-spec" && !fm.designSystem) {
        requiredSections.push("design tokens");
      }
      const headingSet = new Set(scanned.headings);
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

      // Rule 7: DOC_UX_PRIMITIVE_UNKNOWN (ux-system & ux-spec; only for explicit `@zealakit/*` refs when catalog grounding is active)
      if ((fm.docType === "ux-system" || fm.docType === "ux-spec") && validPrimitives.size > 0) {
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
        const refPath = fm.designSystem;
        const safe = resolveInsideRootSafe(context.root, refPath);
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
            const targetRaw = readTextInsideRoot(context.root, refPath, {
              maxBytes: MAX_DOC_BYTES,
            });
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
        const safe = resolveInsideRootSafe(context.root, contractPath);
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

      // Rule 11: DOC_SIZE_EXCEEDED (waivable via single-line pragma, zero DOC_SIZE_WAIVED noise)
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
      searchedPaths: [...(context.docCheck?.paths ?? DEFAULT_PRODUCT_SPEC_DIRS)],
      ...(Object.keys(byDocType).length > 0 ? { byDocType } : {}),
      ...(stats.truncated ? { truncated: true } : {}),
      ...(stats.skippedOversized > 0 ? { skippedOversized: stats.skippedOversized } : {}),
    };
  },
};
