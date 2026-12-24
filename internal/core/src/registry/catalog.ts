import { AsyncLocalStorage } from "node:async_hooks";

import type { EcosystemPackageCatalog, EcosystemPackageEntry } from "../catalog/types.js";
import type { DisciplineId } from "../constants/disciplines.js";
import type { ProgressiveSkillEntry } from "../lighthouse/types.js";
import type { ToolchainDetector } from "../process/run-process.js";
import type { CheckAnalyzer } from "../project/check-types.js";
import type { ManifestAdapter } from "../scaffold/manifest.js";
import type {
  EcosystemId,
  FinalizeContext,
  NpmRecipeManifest,
  RecipeCategory,
  RecipeConfig,
  Scope,
  TemplateConfig,
  UiFramework,
} from "../types.js";

export type PostFinalizeHook = (targetDir: string, context: FinalizeContext) => void;

export type DisciplineMetadataInput = {
  id: DisciplineId;
  name: string;
  summary: string;
  skills: readonly string[];
  docTypes: readonly string[];
  defaultSpecDirs: readonly string[];
};

/** Template and recipe catalog. Registration order = prompt option order. */
export class Registry {
  private readonly templateMap = new Map<string, TemplateConfig>();
  private readonly recipeMap = new Map<string, RecipeConfig>();
  private readonly adapterMap = new Map<EcosystemId, ManifestAdapter>();
  private readonly detectorMap = new Map<EcosystemId, ToolchainDetector>();
  private readonly catalogMap = new Map<EcosystemId, EcosystemPackageCatalog>();
  private readonly postFinalizeMap = new Map<EcosystemId, PostFinalizeHook[]>();
  private readonly disciplineMap = new Map<DisciplineId, DisciplineMetadataInput>();
  private readonly skillMap = new Map<string, ProgressiveSkillEntry>();
  private readonly checkAnalyzerMap = new Map<string, CheckAnalyzer>();

  registerTemplate(template: TemplateConfig): void {
    this.templateMap.set(template.id, template);
  }

  registerRecipe(recipe: RecipeConfig): void {
    this.recipeMap.set(recipe.id, recipe);
  }

  registerAdapter(ecosystem: EcosystemId, adapter: ManifestAdapter): void {
    this.adapterMap.set(ecosystem, adapter);
  }

  getAdapter(ecosystem: EcosystemId): ManifestAdapter | undefined {
    return this.adapterMap.get(ecosystem);
  }

  registerDetector(ecosystem: EcosystemId, detector: ToolchainDetector): void {
    this.detectorMap.set(ecosystem, detector);
  }

  getDetector(ecosystem: EcosystemId): ToolchainDetector | undefined {
    return this.detectorMap.get(ecosystem);
  }

  detectors(): Array<[EcosystemId, ToolchainDetector]> {
    return [...this.detectorMap.entries()];
  }

  registerPackageCatalog(ecosystem: EcosystemId, catalog: EcosystemPackageCatalog): void {
    this.catalogMap.set(ecosystem, catalog);
  }

  getPackageCatalog(ecosystem: EcosystemId = "node"): EcosystemPackageCatalog | undefined {
    return this.catalogMap.get(ecosystem);
  }

  getAllCatalogPackages(ecosystem?: EcosystemId): EcosystemPackageEntry[] {
    if (ecosystem !== undefined) {
      return [...(this.catalogMap.get(ecosystem)?.packages ?? [])];
    }
    const all: EcosystemPackageEntry[] = [];
    for (const catalog of this.catalogMap.values()) {
      all.push(...catalog.packages);
    }
    return all;
  }

  registerPostFinalizeHook(ecosystem: EcosystemId, hook: PostFinalizeHook): void {
    const existing = this.postFinalizeMap.get(ecosystem) ?? [];
    if (!existing.includes(hook)) {
      this.postFinalizeMap.set(ecosystem, [...existing, hook]);
    }
  }

  getPostFinalizeHooks(ecosystem: EcosystemId): readonly PostFinalizeHook[] {
    return this.postFinalizeMap.get(ecosystem) ?? [];
  }

  registerDiscipline(discipline: DisciplineMetadataInput): void {
    this.disciplineMap.set(discipline.id, discipline);
  }

  getDiscipline(id: DisciplineId): DisciplineMetadataInput | undefined {
    return this.disciplineMap.get(id);
  }

  disciplines(): DisciplineMetadataInput[] {
    return [...this.disciplineMap.values()];
  }

  registerProgressiveSkill(skill: ProgressiveSkillEntry): void {
    this.skillMap.set(skill.id, skill);
  }

  getProgressiveSkill(id: string): ProgressiveSkillEntry | undefined {
    return this.skillMap.get(id);
  }

  progressiveSkills(): ProgressiveSkillEntry[] {
    return [...this.skillMap.values()];
  }

  registerCheckAnalyzer(analyzer: CheckAnalyzer): void {
    this.checkAnalyzerMap.set(analyzer.id, analyzer);
  }

  getCheckAnalyzers(): CheckAnalyzer[] {
    return [...this.checkAnalyzerMap.values()];
  }

  clear(): void {
    this.templateMap.clear();
    this.recipeMap.clear();
    this.adapterMap.clear();
    this.detectorMap.clear();
    this.catalogMap.clear();
    this.postFinalizeMap.clear();
    this.disciplineMap.clear();
    this.skillMap.clear();
    this.checkAnalyzerMap.clear();
  }

  getTemplate(id: string): TemplateConfig | undefined {
    const direct = this.templateMap.get(id);
    if (direct) return direct;
    const alias = LEGACY_TEMPLATE_ALIASES[id];
    return alias ? this.templateMap.get(alias) : undefined;
  }

  getRecipe(id: string): RecipeConfig | undefined {
    return this.recipeMap.get(id);
  }

  templates(): TemplateConfig[] {
    return [...this.templateMap.values()];
  }

  recipes(): RecipeConfig[] {
    return [...this.recipeMap.values()];
  }
}

/** Process-wide registry that ecosystem packages register into by default. */
const LEGACY_TEMPLATE_ALIASES: Record<string, string> = {
  "rust-tauri-desktop": "tauri-app",
  "game-godot": "godot",
  "game-bloom": "bloom",
  "py-ai-agent": "ai-agent",
  "py-ai-rag": "ai-rag",
  "py-analytics": "analytics",
  "py-ml-inference": "ml-inference",
  "python-worker": "worker",
  "rust-actix-api": "actix-api",
  "rust-axum-api": "axum-api",
  "rust-cli-worker": "cli-worker",
  "rust-edge-linux": "edge-linux",
  "rust-embedded-mcu": "embedded-mcu",
  "rust-esp-app": "esp-app",
  "rust-file-io": "file-io",
  "rust-gpui-app": "gpui-app",
  "rust-tauri-app": "tauri-app",
  "rust-wasm-core": "wasm-core",
};

const defaultRegistry = new Registry();
const registryStorage = new AsyncLocalStorage<Registry>();

function activeRegistry(): Registry {
  return registryStorage.getStore() ?? defaultRegistry;
}

/** Run `fn` against an isolated `Registry` instance (propagates across async awaits). */
export function runWithRegistry<T>(registry: Registry, fn: () => T): T {
  return registryStorage.run(registry, fn);
}

export function registerTemplate(template: TemplateConfig): void {
  activeRegistry().registerTemplate(template);
}

export function registerRecipe(recipe: RecipeConfig): void {
  activeRegistry().registerRecipe(recipe);
}

export function registerManifestAdapter(ecosystem: EcosystemId, adapter: ManifestAdapter): void {
  activeRegistry().registerAdapter(ecosystem, adapter);
}

export function getRegisteredManifestAdapter(ecosystem: EcosystemId): ManifestAdapter | undefined {
  return activeRegistry().getAdapter(ecosystem);
}

export function registerToolchainDetector(
  ecosystem: EcosystemId,
  detector: ToolchainDetector,
): void {
  activeRegistry().registerDetector(ecosystem, detector);
}

export function getToolchainDetector(ecosystem: EcosystemId): ToolchainDetector | undefined {
  return activeRegistry().getDetector(ecosystem);
}

export function getAllToolchainDetectors(): Array<[EcosystemId, ToolchainDetector]> {
  return activeRegistry().detectors();
}

export function registerPackageCatalog(
  ecosystem: EcosystemId,
  catalog: EcosystemPackageCatalog,
): void {
  activeRegistry().registerPackageCatalog(ecosystem, catalog);
}

export function getPackageCatalog(
  ecosystem: EcosystemId = "node",
): EcosystemPackageCatalog | undefined {
  return activeRegistry().getPackageCatalog(ecosystem);
}

export function getAllCatalogPackages(ecosystem?: EcosystemId): EcosystemPackageEntry[] {
  return activeRegistry().getAllCatalogPackages(ecosystem);
}

export function registerPostFinalizeHook(ecosystem: EcosystemId, hook: PostFinalizeHook): void {
  activeRegistry().registerPostFinalizeHook(ecosystem, hook);
}

export function getPostFinalizeHooks(ecosystem: EcosystemId): readonly PostFinalizeHook[] {
  return activeRegistry().getPostFinalizeHooks(ecosystem);
}

export function registerDiscipline(discipline: DisciplineMetadataInput): void {
  activeRegistry().registerDiscipline(discipline);
}

export function getDiscipline(id: DisciplineId): DisciplineMetadataInput | undefined {
  return activeRegistry().getDiscipline(id);
}

export function getAllDisciplines(): DisciplineMetadataInput[] {
  return activeRegistry().disciplines();
}

export function registerProgressiveSkill(skill: ProgressiveSkillEntry): void {
  activeRegistry().registerProgressiveSkill(skill);
}

export function getRegisteredProgressiveSkill(id: string): ProgressiveSkillEntry | undefined {
  return activeRegistry().getProgressiveSkill(id);
}

export function getRegisteredProgressiveSkills(): ProgressiveSkillEntry[] {
  return activeRegistry().progressiveSkills();
}

export function registerCheckAnalyzer(analyzer: CheckAnalyzer): void {
  activeRegistry().registerCheckAnalyzer(analyzer);
}

export function getCheckAnalyzers(): CheckAnalyzer[] {
  return activeRegistry().getCheckAnalyzers();
}

export function clearRegistry(): void {
  activeRegistry().clear();
}

export function getTemplate(id: string): TemplateConfig | undefined {
  return activeRegistry().getTemplate(id);
}

export function getAllTemplates(): TemplateConfig[] {
  return activeRegistry().templates();
}

export function getAllTemplateIds(): string[] {
  return getAllTemplates().map((template) => template.id);
}

export function getRecipe(id: string): RecipeConfig | undefined {
  return activeRegistry().getRecipe(id);
}

export function getAllRecipes(): RecipeConfig[] {
  return activeRegistry().recipes();
}

export function getAllRecipeIds(): string[] {
  return getAllRecipes().map((recipe) => recipe.id);
}

export function getRecipeCategories(recipe: RecipeConfig): RecipeCategory[] {
  return Array.isArray(recipe.category) ? [...recipe.category] : [recipe.category];
}

export function recipeHasCategory(recipe: RecipeConfig, category: RecipeCategory): boolean {
  return getRecipeCategories(recipe).includes(category);
}

export function getRecipesByCategory(category: RecipeCategory): RecipeConfig[] {
  return getAllRecipes().filter((recipe) => recipeHasCategory(recipe, category));
}

export function recipeSupportsScope(recipe: RecipeConfig, scope: Scope): boolean {
  return recipe.supportedScopes === "all" || recipe.supportedScopes.includes(scope);
}

/**
 * Prepend default recipes for the scope (and optional ecosystem/uiFramework);
 * keeps user order and drops duplicates.
 *
 * `uiFramework === undefined` leaves UI framework unfiltered; `null` represents
 * a template with no UI framework (excluding recipes that require one).
 */
export function withDefaultRecipes(
  scope: Scope,
  recipeIds: string[],
  ecosystem?: EcosystemId,
  uiFramework?: UiFramework | null,
): string[] {
  const defaults = getAllRecipes()
    .filter((recipe) => {
      if (!recipe.default || !recipeSupportsScope(recipe, scope)) {
        return false;
      }
      if (
        ecosystem !== undefined &&
        (recipe.ecosystem ?? recipe.manifest.ecosystem ?? "node") !== ecosystem
      ) {
        return false;
      }
      if (uiFramework === undefined) {
        return true;
      }
      if (!recipe.uiFrameworks || recipe.uiFrameworks.length === 0) {
        return true;
      }
      return uiFramework !== null && recipe.uiFrameworks.includes(uiFramework);
    })
    .map((recipe) => recipe.id);

  return [...new Set([...defaults, ...recipeIds])];
}

export const DEFAULT_TEMPLATE_ID = "vite-react";

export function getTemplateDevCommand(template: TemplateConfig): string {
  return template.devCommand ?? "npm run dev";
}

/** Overlay folder name for recipe overlays under recipes/<recipe>/overlays. */
export function getTemplateOverlayId(templateId: string): string {
  const template = getTemplate(templateId);
  return template?.overlay ?? template?.id ?? templateId;
}

/** The npm manifest branch of a recipe, or `undefined` for other ecosystems. */
export function getNpmManifest(recipe: RecipeConfig): NpmRecipeManifest | undefined {
  return recipe.manifest.ecosystem === "node" ? recipe.manifest : undefined;
}
