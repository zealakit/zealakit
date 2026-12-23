import fs from "node:fs";

import type { DisciplineId } from "../constants/disciplines.js";
import type { ProductDocCheckConfig } from "../project-manifest.js";
import { getRecipe, getTemplate } from "../registry/index.js";
import { getManifestAdapter } from "../scaffold/manifest.js";
import type { SecurityPolicy } from "../security/index.js";
import type { EcosystemId, StructureRuleSet } from "../types.js";

export const DOCS_RECIPES = new Set(["docs", "docs-go", "docs-python"]);

export type DiagnosticSeverity = "error" | "warn" | "info";

export type CheckCategory =
  | "manifest"
  | "layout"
  | "agent-skills"
  | "security"
  | "architecture"
  | "dependencies"
  | "env"
  | "toolchain"
  | "product-docs";

export type StructureDiagnostic = {
  code: string;
  category: CheckCategory;
  severity: DiagnosticSeverity;
  rule: string;
  path?: string;
  message: string;
  fixHint?: string;
  autoFixable: boolean;
};

export type CheckSummary = {
  errors: number;
  warnings: number;
  info: number;
  autoFixable: number;
};

export type AppliedStructureFix = {
  code: string;
  path?: string;
  action: string;
};

export type DocAuditSummary = {
  activeDisciplines: DisciplineId[];
  scannedFiles: number;
  exemptedFiles: number;
  byDocType?: Record<string, number>;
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

export function compareKitVersions(a: string, b: string): number {
  const parse = (version: string) => {
    const [core = "", pre = ""] = version.split("-", 2);
    const numbers = core.split(".").map((part) => Number.parseInt(part, 10) || 0);
    const preParts = pre ? pre.split(".") : [];
    return { numbers, preParts };
  };
  const left = parse(a);
  const right = parse(b);
  for (let i = 0; i < 3; i += 1) {
    const diff = (left.numbers[i] ?? 0) - (right.numbers[i] ?? 0);
    if (diff !== 0) return diff;
  }
  if (left.preParts.length === 0 && right.preParts.length === 0) return 0;
  if (left.preParts.length === 0) return 1;
  if (right.preParts.length === 0) return -1;
  for (let i = 0; i < Math.max(left.preParts.length, right.preParts.length); i += 1) {
    const x = left.preParts[i];
    const y = right.preParts[i];
    if (x === undefined) return -1;
    if (y === undefined) return 1;
    const nx = Number(x);
    const ny = Number(y);
    const diff = Number.isNaN(nx) || Number.isNaN(ny) ? x.localeCompare(y) : nx - ny;
    if (diff !== 0) return diff;
  }
  return 0;
}

export function lstatOrUndefined(target: string): fs.Stats | undefined {
  try {
    return fs.lstatSync(target);
  } catch {
    return undefined;
  }
}

export function statOrUndefined(target: string): fs.Stats | undefined {
  try {
    return fs.statSync(target);
  } catch {
    return undefined;
  }
}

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
