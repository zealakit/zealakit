import { AsyncLocalStorage } from "node:async_hooks";

import type { ToolchainDetector } from "../process/run-process.js";
import type { ManifestAdapter } from "../scaffold/manifest.js";
import type {
  EcosystemId,
  NpmRecipeManifest,
  RecipeCategory,
  RecipeConfig,
  Scope,
  TemplateConfig,
  UiFramework,
} from "../types.js";

/** Template and recipe catalog. Registration order = prompt option order. */
export class Registry {
  private readonly templateMap = new Map<string, TemplateConfig>();
  private readonly recipeMap = new Map<string, RecipeConfig>();
  private readonly adapterMap = new Map<EcosystemId, ManifestAdapter>();
  private readonly detectorMap = new Map<EcosystemId, ToolchainDetector>();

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

  clear(): void {
    this.templateMap.clear();
    this.recipeMap.clear();
    this.adapterMap.clear();
    this.detectorMap.clear();
  }

  getTemplate(id: string): TemplateConfig | undefined {
    return this.templateMap.get(id);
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
  return template?.overlay ?? templateId;
}

/** The npm manifest branch of a recipe, or `undefined` for other ecosystems. */
export function getNpmManifest(recipe: RecipeConfig): NpmRecipeManifest | undefined {
  return recipe.manifest.ecosystem === "node" ? recipe.manifest : undefined;
}
