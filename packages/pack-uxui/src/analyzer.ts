import type { StructureDiagnostic } from "@zealakit/zlk-sdk";
import {
  CORE_UX_STATES,
  OPERATE_UX_STATES,
  parseProductFrontmatter,
  REQUIRED_SECTIONS_BY_DOC_TYPE,
  scanProductMarkdown,
  type UxTarget,
} from "@zealakit/zlk-sdk/docs";

import { lintUxSlopRules, type UxDesignTokens, type UxSlopFinding } from "./slop-rules.js";

export type UxAnalyzeOptions = {
  relativePath: string;
  content: string;
  /** Optional target override (`web`, `app`, `game`); defaults to frontmatter `target` or `web`. */
  target?: UxTarget;
  /** Optional static JSON snapshot of known `@zealakit/*` primitives (no coding-pkg import). */
  knownPrimitives?: ReadonlySet<string>;
  /** Optional structured design tokens (overrides embedded `design-tokens` fence). */
  tokens?: UxDesignTokens | null;
};

export type UxAnalyzeResult = {
  diagnostics: StructureDiagnostic[];
  slopFindings: UxSlopFinding[];
  docType?: "ux-system" | "ux-spec";
  target?: UxTarget;
};

/**
 * Pure text-only UX/UI document analyzer decoupled from `@zealakit/zlk-pack-coding`.
 * When `primitives` contains `@zealakit/*` entries but no catalog snapshot is supplied,
 * emits an explicit `info` diagnostic (`DOC_UX_CATALOG_UNAVAILABLE`) instead of importing coding packages.
 */
export function analyzeUxDocument(options: UxAnalyzeOptions): UxAnalyzeResult {
  const diagnostics: StructureDiagnostic[] = [];
  const parsed = parseProductFrontmatter(options.content);
  if (!parsed.ok) {
    diagnostics.push({
      code: "DOC_FRONTMATTER_INVALID",
      category: "product-docs",
      severity: "error",
      rule: "doc-frontmatter-valid",
      path: options.relativePath,
      message: parsed.errors.join(" "),
      autoFixable: false,
    });
    return { diagnostics, slopFindings: [] };
  }

  const fm = parsed.frontmatter;
  if (fm.docType !== "ux-system" && fm.docType !== "ux-spec") {
    return { diagnostics, slopFindings: [] };
  }

  const target: UxTarget = options.target ?? fm.target ?? "web";
  const scanned = scanProductMarkdown(parsed.body, parsed.bodyStartLine);
  const headingSet = new Set(scanned.headings);
  const required = [...REQUIRED_SECTIONS_BY_DOC_TYPE[fm.docType]];
  if (fm.docType === "ux-spec" && !fm.designSystem) {
    required.push("design tokens");
  }
  if (fm.docType === "ux-spec" && target === "game" && fm.status === "active") {
    required.push("input & navigation");
  }
  for (const section of required) {
    if (!headingSet.has(section)) {
      diagnostics.push({
        code: "DOC_SECTION_MISSING",
        category: "product-docs",
        severity: fm.status === "draft" ? "info" : "warn",
        rule: "doc-required-sections",
        path: options.relativePath,
        message: `Missing required H2 section '## ${section}'.`,
        autoFixable: false,
      });
    }
  }

  if (fm.docType === "ux-spec") {
    const mode = fm.surfaceMode ?? "operate";
    const expectedStates = mode === "operate" ? OPERATE_UX_STATES : CORE_UX_STATES;
    const missingStates = expectedStates.filter((s) => !scanned.coveredUxStates.has(s));
    if (missingStates.length > 0) {
      diagnostics.push({
        code: "DOC_UX_STATE_MISSING",
        category: "product-docs",
        severity: fm.status === "draft" ? "info" : "warn",
        rule: "doc-ux-states",
        path: options.relativePath,
        message: `Missing UX states for mode '${mode}': ${missingStates.join(", ")}.`,
        autoFixable: false,
      });
    }
  }

  const zkPrimitives = (fm.primitives ?? []).filter((p) => p.startsWith("@zealakit/"));
  if (zkPrimitives.length > 0) {
    if (!options.knownPrimitives) {
      diagnostics.push({
        code: "DOC_UX_CATALOG_UNAVAILABLE",
        category: "product-docs",
        severity: "info",
        rule: "doc-ux-catalog-grounding",
        path: options.relativePath,
        message:
          "Skipped @zealakit/* primitive grounding because no catalog snapshot was provided (pack-coding decoupled).",
        autoFixable: false,
      });
    } else {
      for (const prim of zkPrimitives) {
        if (!options.knownPrimitives.has(prim)) {
          diagnostics.push({
            code: "DOC_UX_PRIMITIVE_UNKNOWN",
            category: "product-docs",
            severity: "warn",
            rule: "doc-ux-catalog-grounding",
            path: options.relativePath,
            message: `Unknown @zealakit/* primitive '${prim}'.`,
            autoFixable: false,
          });
        }
      }
    }
  }

  const slopFindings = lintUxSlopRules({
    relativePath: options.relativePath,
    content: parsed.body,
    docType: fm.docType,
    status: fm.status,
    target,
    tokens: options.tokens,
  });
  diagnostics.push(...slopFindings);

  return { diagnostics, slopFindings, docType: fm.docType, target };
}
