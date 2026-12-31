export {
  type AppliedStructureFix,
  type CheckCategory,
  type CheckSummary,
  compareKitVersions,
  type DiagnosticSeverity,
  lstatOrUndefined,
  statOrUndefined,
  type StructureDiagnostic,
} from "@zealakit/zlk-sdk";

import fs from "node:fs";

import type { AppliedStructureFix, CheckSummary, StructureDiagnostic } from "@zealakit/zlk-sdk";
import { statOrUndefined } from "@zealakit/zlk-sdk/fs";

import type { DisciplineId } from "../constants/disciplines.js";
import type { ProductDocCheckConfig } from "../project-manifest.js";
import { getRecipe, getTemplate } from "../registry/index.js";
import { getManifestAdapter } from "../scaffold/manifest.js";
import type { SecurityPolicy } from "../security/index.js";
import type { EcosystemId, StructureRuleSet } from "../types.js";

export const DOCS_RECIPES = new Set(["docs", "docs-go", "docs-python"]);

export type DocAuditSummary = {
  activeDisciplines: DisciplineId[];
  scannedFiles: number;
  exemptedFiles: number;
  byDocType?: Record<string, number>;
  searchedPaths?: string[];
  truncated?: boolean;
  skippedOversized?: number;
};

export type CheckAnalyzerContext = {
  root: string;
  strict: boolean;
  disciplines: readonly DisciplineId[];
  docCheck?: ProductDocCheckConfig;
};

export type CheckAnalyzerResult = {
  diagnostics: StructureDiagnostic[];
  scannedFiles: number;
  exemptedFiles: number;
  byDocType?: Record<string, number>;
  searchedPaths?: string[];
  truncated?: boolean;
  skippedOversized?: number;
};

export type CheckAnalyzer = {
  id: string;
  discipline: DisciplineId;
  run: (context: CheckAnalyzerContext) => CheckAnalyzerResult;
};

export type ProjectCheckReport = {
  schemaVersion: 1;
  ok: boolean;
  dir: string;
  isZealakitProject: boolean;
  strict: boolean;
  manifest?: {
    template: string;
    ecosystem: EcosystemId;
    kitVersion: string;
    recipes: string[];
    disciplines?: DisciplineId[];
  };
  summary: CheckSummary;
  diagnostics: StructureDiagnostic[];
  docAudit?: DocAuditSummary;
  appliedFixes?: AppliedStructureFix[];
};

export type CheckProjectOptions = {
  strict?: boolean;
  fix?: boolean;
  force?: boolean;
  /** Package manager used for suggested install commands. */
  installCommand?: string;
  /** Security policy (user/explicit waivers & allowlists). */
  securityPolicy?: SecurityPolicy;
};

export function tryAdapter(ecosystem: string) {
  try {
    return getManifestAdapter(ecosystem as EcosystemId);
  } catch {
    return undefined;
  }
}

export function normalizePythonName(name: string): string {
  return name
    .replace(/\[.*$/, "")
    .trim()
    .toLowerCase()
    .replace(/[-_.]+/g, "-");
}

export function readEnvKeys(filePath: string): string[] {
  const stat = statOrUndefined(filePath);
  if (!stat || !stat.isFile()) return [];
  try {
    return fs
      .readFileSync(filePath, "utf-8")
      .split(/\r?\n/)
      .map((line) => /^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=/.exec(line)?.[1])
      .filter((key): key is string => key !== undefined);
  } catch {
    return [];
  }
}

export function collectRuleSets(
  templateId: string,
  recipeIds: readonly string[],
): StructureRuleSet[] {
  const sets: StructureRuleSet[] = [];
  const template = getTemplate(templateId);
  if (template?.structure) sets.push(template.structure);
  for (const id of recipeIds) {
    const recipe = getRecipe(id);
    if (recipe?.structure) sets.push(recipe.structure);
  }
  return sets;
}

export type AnalysisState = {
  root: string;
  strict: boolean;
  diagnostics: StructureDiagnostic[];
  missingSkills: Map<string, Array<{ relative: string; sourcePath: string }>>;
  missingAgentEntries: Map<string, string[]>;
  missingDocsChecker: boolean;
  needsCursorRepair: boolean;
};
