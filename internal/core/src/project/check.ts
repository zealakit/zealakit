import path from "node:path";

import type { DisciplineId } from "../constants/disciplines.js";
import { ScaffoldValidationError } from "../diagnostics.js";
import { inspectGitWorktreeSafe } from "../process/git-safe.js";
import {
  type ProductDocCheckConfig,
  PROJECT_MANIFEST_FILE,
  readProjectManifest,
} from "../project-manifest.js";
import { getCheckAnalyzers, getRecipe, getTemplate } from "../registry/index.js";
import { KIT_VERSION } from "../scaffold/paths.js";
import { auditWorkspaceSkills } from "../security/index.js";
import { analyzeAgentSkills } from "./agent-skills.js";
import { applySafeFixes } from "./autofix.js";
import { analyzeBoundaries } from "./boundaries.js";
import {
  type AnalysisState,
  type CheckProjectOptions,
  type CheckSummary,
  compareKitVersions,
  type DocAuditSummary,
  type ProjectCheckReport,
  type StructureDiagnostic,
} from "./check-types.js";
import { analyzeDependencies, analyzeEnv } from "./dependencies.js";
import { analyzeLayout } from "./layout.js";
import { analyzeModularity } from "./modularity.js";
import { walkProjectSourceFiles } from "./source-utils.js";

export {
  type AppliedStructureFix,
  type CheckCategory,
  type CheckProjectOptions,
  type CheckSummary,
  compareKitVersions,
  type DiagnosticSeverity,
  type DocAuditSummary,
  type ProjectCheckReport,
  type StructureDiagnostic,
} from "./check-types.js";

/** Run registered discipline check analyzers matching `disciplines` and aggregate `docAudit`. */
export function runDisciplineCheckAnalyzers(
  root: string,
  disciplines: readonly DisciplineId[],
  docCheck: ProductDocCheckConfig | undefined,
  strict: boolean,
): { diagnostics: StructureDiagnostic[]; docAudit?: DocAuditSummary } {
  if (disciplines.length === 0) return { diagnostics: [] };
  const activeSet = new Set<DisciplineId>(disciplines);
  const matching = getCheckAnalyzers().filter((analyzer) => activeSet.has(analyzer.discipline));
  if (matching.length === 0) {
    return {
      diagnostics: [...activeSet].map((discipline) => ({
        code: "DISCIPLINE_ANALYZER_UNAVAILABLE",
        category: "product-docs" as const,
        severity: "warn" as const,
        rule: "discipline-analyzer-registered",
        message: `Discipline '${discipline}' is declared in zealakit.json, but no check analyzer is registered in this runtime.`,
        fixHint: `Install or register the '${discipline}' discipline plugin/satellite so product docs are validated.`,
        autoFixable: false,
      })),
    };
  }

  const diagnostics: StructureDiagnostic[] = [];
  let scannedFiles = 0;
  let exemptedFiles = 0;
  let truncated = false;
  let skippedOversized = 0;
  const byDocType: Record<string, number> = {};
  const searchedPaths = new Set<string>();

  for (const analyzer of matching) {
    const result = analyzer.run({ root, strict, disciplines, docCheck });
    diagnostics.push(...result.diagnostics);
    scannedFiles += result.scannedFiles;
    exemptedFiles += result.exemptedFiles;
    if (result.truncated) truncated = true;
    if (result.skippedOversized) skippedOversized += result.skippedOversized;
    if (result.searchedPaths) {
      for (const p of result.searchedPaths) searchedPaths.add(p);
    }
    if (result.byDocType) {
      for (const [docType, count] of Object.entries(result.byDocType)) {
        byDocType[docType] = (byDocType[docType] ?? 0) + count;
      }
    }
  }

  const searchedList = [...searchedPaths];
  if (scannedFiles === 0 && exemptedFiles === 0 && diagnostics.length === 0) {
    diagnostics.push({
      code: "DOC_AUDIT_NO_FILES",
      category: "product-docs",
      severity: "info",
      rule: "doc-audit-files-found",
      message: `No product spec files matched under: ${searchedList.length > 0 ? searchedList.join(", ") : "(default paths)"}.`,
      fixHint: "Add specs under docs/product/ or configure docCheck.paths in zealakit.json.",
      autoFixable: false,
    });
  }

  return {
    diagnostics,
    docAudit: {
      activeDisciplines: [...activeSet],
      scannedFiles,
      exemptedFiles,
      ...(searchedList.length > 0 ? { searchedPaths: searchedList } : {}),
      ...(Object.keys(byDocType).length > 0 ? { byDocType } : {}),
      ...(truncated ? { truncated: true } : {}),
      ...(skippedOversized > 0 ? { skippedOversized } : {}),
    },
  };
}

function summarize(diagnostics: readonly StructureDiagnostic[]): CheckSummary {
  let errors = 0;
  let warnings = 0;
  let info = 0;
  let autoFixable = 0;
  for (const item of diagnostics) {
    if (item.severity === "error") errors += 1;
    else if (item.severity === "warn") warnings += 1;
    else info += 1;
    if (item.autoFixable) autoFixable += 1;
  }
  return { errors, warnings, info, autoFixable };
}

function buildReport(
  dir: string,
  isZealakitProject: boolean,
  strict: boolean,
  diagnostics: StructureDiagnostic[],
  manifest?: ProjectCheckReport["manifest"],
  docAudit?: DocAuditSummary,
): ProjectCheckReport {
  const summary = summarize(diagnostics);
  return {
    schemaVersion: 1,
    ok: summary.errors === 0 && (!strict || summary.warnings === 0),
    dir,
    isZealakitProject,
    strict,
    ...(manifest ? { manifest } : {}),
    summary,
    diagnostics,
    ...(docAudit ? { docAudit } : {}),
  };
}

function isDirtyGitWorktree(root: string): boolean {
  const state = inspectGitWorktreeSafe(root);
  return state === "dirty" || state === "unsafe";
}

function runReadOnlyAnalysis(
  root: string,
  options: CheckProjectOptions,
): { report: ProjectCheckReport; state: AnalysisState } {
  const strict = options.strict === true;
  const state: AnalysisState = {
    root,
    strict,
    diagnostics: [],
    missingSkills: new Map(),
    missingAgentEntries: new Map(),
    missingDocsChecker: false,
    needsCursorRepair: false,
  };

  const loaded = readProjectManifest(root);
  if (!loaded) {
    state.diagnostics.push({
      code: "MANIFEST_MISSING",
      category: "manifest",
      severity: "error",
      rule: "manifest-present",
      path: PROJECT_MANIFEST_FILE,
      message: `No '${PROJECT_MANIFEST_FILE}' in '${root}'.`,
      fixHint: `Initialize or restore '${PROJECT_MANIFEST_FILE}' matching schema/zealakit.schema.json.`,
      autoFixable: false,
    });
    return { report: buildReport(root, false, strict, state.diagnostics), state };
  }

  if (!loaded.ok) {
    state.diagnostics.push({
      code: "MANIFEST_INVALID",
      category: "manifest",
      severity: "error",
      rule: "manifest-valid",
      path: PROJECT_MANIFEST_FILE,
      message: loaded.errors.join(" "),
      fixHint: `Fix invalid field(s) reported in '${PROJECT_MANIFEST_FILE}'.`,
      autoFixable: false,
    });
    return { report: buildReport(root, true, strict, state.diagnostics), state };
  }

  const { manifest } = loaded;
  const manifestSummary: ProjectCheckReport["manifest"] = {
    template: manifest.template,
    ecosystem: manifest.ecosystem,
    kitVersion: manifest.kitVersion,
    recipes: [...manifest.recipes],
    ...(manifest.disciplines && manifest.disciplines.length > 0
      ? { disciplines: [...manifest.disciplines] }
      : {}),
  };

  if (manifest.kitVersion !== KIT_VERSION) {
    state.diagnostics.push({
      code: "MANIFEST_KIT_VERSION_SKEW",
      category: "manifest",
      severity: "info",
      rule: "kit-version-match",
      path: PROJECT_MANIFEST_FILE,
      message: `${PROJECT_MANIFEST_FILE} records kitVersion '${manifest.kitVersion}', while the active zealakit runner is '${KIT_VERSION}'.`,
      fixHint: `Install or run zealakit@${manifest.kitVersion} (or re-align the project's kitVersion) if collaborators see different scaffold or check behavior.`,
      autoFixable: false,
    });
  }

  const resolvedTemplate = getTemplate(manifest.template);
  if (resolvedTemplate && resolvedTemplate.id !== manifest.template) {
    state.diagnostics.push({
      code: "MANIFEST_TEMPLATE_UNKNOWN",
      category: "manifest",
      severity: "info",
      rule: "template-renamed",
      path: PROJECT_MANIFEST_FILE,
      message: `Template '${manifest.template}' was renamed to '${resolvedTemplate.id}' (resolved via deprecated alias).`,
      fixHint: `Update "template" in ${PROJECT_MANIFEST_FILE} from "${manifest.template}" to "${resolvedTemplate.id}".`,
      autoFixable: false,
    });
  } else if (!resolvedTemplate) {
    state.diagnostics.push({
      code: "MANIFEST_TEMPLATE_UNKNOWN",
      category: "manifest",
      severity: "warn",
      rule: "template-known",
      path: PROJECT_MANIFEST_FILE,
      message: `Template '${manifest.template}' is not known to this zealakit version.`,
      fixHint: "Upgrade zealakit or verify `template` in zealakit.json.",
      autoFixable: false,
    });
  }

  const seenUnknownRecipes = new Set<string>();
  for (const recipeId of manifest.recipes) {
    if (!getRecipe(recipeId) && !seenUnknownRecipes.has(recipeId)) {
      seenUnknownRecipes.add(recipeId);
      state.diagnostics.push({
        code: "MANIFEST_RECIPE_UNKNOWN",
        category: "manifest",
        severity: "warn",
        rule: "recipe-known",
        path: PROJECT_MANIFEST_FILE,
        message: `Recipe '${recipeId}' in zealakit.json is not registered in this zealakit version.`,
        fixHint: "Pass `--trust-external` if external, or upgrade zealakit.",
        autoFixable: false,
      });
    }
  }

  if (compareKitVersions(manifest.kitVersion, KIT_VERSION) > 0) {
    state.diagnostics.push({
      code: "MANIFEST_KIT_VERSION_AHEAD",
      category: "manifest",
      severity: "warn",
      rule: "kit-version-compatible",
      path: PROJECT_MANIFEST_FILE,
      message: `Project was generated by zealakit ${manifest.kitVersion}, newer than the installed ${KIT_VERSION}.`,
      fixHint: `Upgrade installed zealakit to >= ${manifest.kitVersion}.`,
      autoFixable: false,
    });
  }

  for (const ext of manifest.externalRecipes ?? []) {
    if (ext.source.startsWith("github:") && !ext.sha) {
      state.diagnostics.push({
        code: "MANIFEST_EXTERNAL_UNPINNED",
        category: "manifest",
        severity: "warn",
        rule: "external-github-pinned",
        path: PROJECT_MANIFEST_FILE,
        message: `External recipe '${ext.id}' (${ext.source}) is missing a pinned commit 'sha'.`,
        fixHint: "Re-apply external recipe or pin commit `sha` in zealakit.json.",
        autoFixable: false,
      });
    }
  }

  const sharedSourceFiles = walkProjectSourceFiles(root);
  analyzeLayout(root, manifest.template, manifest.recipes, state.diagnostics);
  analyzeAgentSkills(state, manifest.template, manifest.recipes);
  analyzeBoundaries(root, manifest.ecosystem, manifest.template, state.diagnostics);
  analyzeModularity(
    root,
    manifest.ecosystem,
    manifest.template,
    state.diagnostics,
    sharedSourceFiles,
  );

  const securityReport = auditWorkspaceSkills(root, { policy: options.securityPolicy });
  for (const finding of securityReport.findings) {
    state.diagnostics.push({
      code: finding.ruleId,
      category: "security",
      severity:
        finding.severity === "block" ? "error" : finding.severity === "warn" ? "warn" : "info",
      rule: finding.ruleId.toLowerCase().replace(/_/g, "-"),
      path: finding.path,
      message: `${finding.rationale} (excerpt: "${finding.excerpt}", hash: ${finding.contentHash.slice(0, 19)})`,
      fixHint:
        finding.severity === "block"
          ? "Inspect or remove the flagged content, or pass an explicit user-level hash waiver (--acknowledge-finding)."
          : "Review the flagged skill content.",
      autoFixable: false,
    });
  }

  analyzeDependencies(
    root,
    manifest.ecosystem,
    manifest.template,
    manifest.recipes,
    state.diagnostics,
    options.installCommand,
  );
  analyzeEnv(root, manifest.template, manifest.recipes, state.diagnostics);

  let docAudit: DocAuditSummary | undefined;
  if (manifest.disciplines && manifest.disciplines.length > 0) {
    const discResult = runDisciplineCheckAnalyzers(
      root,
      manifest.disciplines,
      manifest.docCheck,
      strict,
    );
    state.diagnostics.push(...discResult.diagnostics);
    docAudit = discResult.docAudit;
  }

  return {
    report: buildReport(root, true, strict, state.diagnostics, manifestSummary, docAudit),
    state,
  };
}

/**
 * Audit a project against `zealakit.json`, template/recipe layouts, agent docs/skills,
 * declared dependencies, and `.env` parity. Offline and read-only unless `fix: true`.
 */
export function checkProjectStructure(
  dir: string,
  options: CheckProjectOptions = {},
): ProjectCheckReport {
  const root = path.resolve(dir);
  const { report, state } = runReadOnlyAnalysis(root, options);

  if (!options.fix || !report.isZealakitProject || report.summary.autoFixable === 0) {
    return report;
  }

  const hasSecurityBlocker = state.diagnostics.some(
    (d) => d.category === "security" && d.severity === "error",
  );
  if (hasSecurityBlocker) {
    const blockedDiag = {
      code: "FIX_BLOCKED_BY_SECURITY",
      category: "security" as const,
      severity: "error" as const,
      rule: "security-blocks-autofix",
      message: "Refusing automatic fixes because blocking security findings are present.",
      fixHint: "Resolve or waive blocking security findings before running `zealakit check --fix`.",
      autoFixable: false,
    };
    const nextDiags = [...state.diagnostics, blockedDiag];
    return buildReport(root, true, report.strict, nextDiags, report.manifest);
  }

  if (!options.force && isDirtyGitWorktree(root)) {
    const message =
      "Working tree has uncommitted changes; commit/stash changes or pass --force with --fix.";
    throw new ScaffoldValidationError(message, [message]);
  }

  const appliedFixes = applySafeFixes(state);
  const refreshed = runReadOnlyAnalysis(root, { ...options, fix: false }).report;
  return {
    ...refreshed,
    appliedFixes,
  };
}
