import type { EcosystemPackageEntry } from "../catalog/types.js";
import { checkRecipeCompatibility } from "../compat.js";
import { DISCIPLINES, ECOSYSTEMS, RECIPE_CATEGORIES, SCOPES, UI_FRAMEWORKS } from "../constants.js";
import {
  getAllCatalogPackages,
  getRecipe,
  getRecipesByCategory,
  getTemplate,
  recipeHasCategory,
  recipeSupportsScope,
} from "../registry/index.js";
import { resolveEcosystemRecipeAlias } from "../resolve-recipes.js";
import type { EcosystemId, RecipeConfig, TemplateConfig } from "../types.js";
import type { InfoFilter, InfoFilterInput, NormalizeInfoFilterResult } from "./types.js";

/** Ecosystem ownership: explicit registry field, then `recipes/<ecosystem>/` path. */
export function getTemplateEcosystem(template: TemplateConfig): EcosystemId {
  return template.ecosystem ?? "node";
}

export function getRecipeEcosystem(recipe: RecipeConfig): EcosystemId {
  if (recipe.ecosystem) {
    return recipe.ecosystem;
  }
  const prefix = recipe.path?.split("/")[0] ?? "";
  return (ECOSYSTEMS as readonly string[]).includes(prefix) ? (prefix as EcosystemId) : "node";
}

function isMember<T extends string>(values: readonly T[], value: string | undefined): value is T {
  return value !== undefined && (values as readonly string[]).includes(value);
}

function describeAllowed(label: string, value: string, values: readonly string[]): string {
  return `Unknown ${label} '${value}'. Allowed: ${values.join(", ")}.`;
}

/**
 * Validate raw filter input and convert it into a typed `InfoFilter`.
 * Unknown values are reported instead of being silently dropped.
 */
export function normalizeInfoFilter(input: InfoFilterInput = {}): NormalizeInfoFilterResult {
  const errors: string[] = [];
  const filter: InfoFilter = {};

  if (input.ecosystem !== undefined) {
    if (isMember(ECOSYSTEMS, input.ecosystem)) {
      filter.ecosystem = input.ecosystem;
    } else {
      errors.push(describeAllowed("ecosystem", input.ecosystem, ECOSYSTEMS));
    }
  }

  if (input.discipline !== undefined) {
    if (isMember(DISCIPLINES, input.discipline)) {
      filter.discipline = input.discipline;
    } else {
      errors.push(describeAllowed("discipline", input.discipline, DISCIPLINES));
    }
  }

  if (input.scope !== undefined) {
    if (isMember(SCOPES, input.scope)) {
      filter.scope = input.scope;
    } else {
      errors.push(describeAllowed("scope", input.scope, SCOPES));
    }
  }

  if (input.uiFramework !== undefined) {
    if (isMember(UI_FRAMEWORKS, input.uiFramework)) {
      filter.uiFramework = input.uiFramework;
    } else {
      errors.push(describeAllowed("UI framework", input.uiFramework, UI_FRAMEWORKS));
    }
  }

  if (input.category !== undefined) {
    if (isMember(RECIPE_CATEGORIES, input.category)) {
      filter.category = input.category;
    } else {
      errors.push(describeAllowed("recipe category", input.category, RECIPE_CATEGORIES));
    }
  }

  if (input.templateId !== undefined) {
    const resolvedTemplate = getTemplate(input.templateId);
    if (resolvedTemplate) {
      filter.templateId = resolvedTemplate.id;
    } else {
      errors.push(
        `Unknown template '${input.templateId}'. Use \`zealakit info --json\` to list templates.`,
      );
    }
  }

  if (input.recipeId !== undefined) {
    const resolvedRecipeId = getRecipe(input.recipeId)
      ? input.recipeId
      : resolveEcosystemRecipeAlias(input.recipeId, filter.ecosystem ?? "node");
    if (getRecipe(resolvedRecipeId)) {
      filter.recipeId = resolvedRecipeId;
    } else {
      errors.push(
        `Unknown recipe '${input.recipeId}'. Use \`zealakit info --json\` to list recipes.`,
      );
    }
  }

  if (input.query !== undefined) {
    const trimmed = input.query.trim();
    if (trimmed.length > 128) {
      errors.push("Query filter exceeds maximum length of 128 characters.");
    } else if (trimmed.length > 0) {
      filter.query = trimmed;
    }
  }

  if (input.includeCatalog === true) {
    filter.includeCatalog = true;
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }
  return { ok: true, filter };
}

/** Deterministic key order for the JSON `filters` echo. */
export function orderInfoFilter(filter: InfoFilter): InfoFilter {
  const ordered: InfoFilter = {};
  if (filter.ecosystem) ordered.ecosystem = filter.ecosystem;
  if (filter.discipline) ordered.discipline = filter.discipline;
  if (filter.scope) ordered.scope = filter.scope;
  if (filter.uiFramework) ordered.uiFramework = filter.uiFramework;
  if (filter.templateId) ordered.templateId = filter.templateId;
  if (filter.recipeId) ordered.recipeId = filter.recipeId;
  if (filter.category) ordered.category = filter.category;
  if (filter.query) ordered.query = filter.query;
  if (filter.includeCatalog) ordered.includeCatalog = filter.includeCatalog;
  return ordered;
}

/** Deterministic string compare (locale-independent; keeps JSON ordering stable). */
export function compareStrings(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/**
 * Hard filter for a registered template. Compatibility with a recipe/category
 * delegates to `compat.ts`.
 */
export function matchesTemplateFilter(template: TemplateConfig, filter: InfoFilter): boolean {
  if (filter.ecosystem && getTemplateEcosystem(template) !== filter.ecosystem) {
    return false;
  }
  if (filter.scope && template.scope !== filter.scope) {
    return false;
  }
  if (filter.templateId) {
    const targetId = getTemplate(filter.templateId)?.id ?? filter.templateId;
    if (template.id !== targetId) {
      return false;
    }
  }
  if (filter.uiFramework && template.uiFramework !== filter.uiFramework) {
    return false;
  }

  if (filter.recipeId) {
    const recipe = getRecipe(filter.recipeId);
    if (!recipe || checkRecipeCompatibility(recipe, template)) {
      return false;
    }
  }

  if (filter.category) {
    const compatible = getRecipesByCategory(filter.category).some(
      (recipe) => !checkRecipeCompatibility(recipe, template),
    );
    if (!compatible) {
      return false;
    }
  }

  return true;
}

export function matchesCatalogEntryQuery(entry: EcosystemPackageEntry, needle: string): boolean {
  const haystacks: string[] = [
    entry.name,
    entry.family,
    entry.kind,
    entry.summary,
    entry.whenToUse,
    entry.recipeId ?? "",
    ...(entry.keywords ?? []),
    ...entry.exports.map((e) => `${e.subpath} ${e.description}`),
  ];
  return haystacks.some((h) => h.toLowerCase().includes(needle));
}

function matchesRecipeQuery(recipe: RecipeConfig, needle: string): boolean {
  const npm = recipe.manifest.ecosystem === "node" ? recipe.manifest : undefined;
  const haystacks: string[] = [
    recipe.id,
    recipe.name,
    recipe.hint ?? "",
    ...(recipe.keywords ?? []),
    ...Object.keys(npm?.packages ?? {}),
    ...Object.keys(npm?.devDependencies ?? {}),
    ...Object.values(npm?.overlayPackages ?? {}).flatMap((o) => Object.keys(o)),
  ];
  if (haystacks.some((h) => h.toLowerCase().includes(needle))) {
    return true;
  }
  const catalogEntries = getAllCatalogPackages(getRecipeEcosystem(recipe)).filter(
    (entry) => entry.recipeId === recipe.id,
  );
  return catalogEntries.some((entry) => matchesCatalogEntryQuery(entry, needle));
}

/** Hard filter for a registered recipe. */
export function matchesRecipeFilter(recipe: RecipeConfig, filter: InfoFilter): boolean {
  if (filter.ecosystem && getRecipeEcosystem(recipe) !== filter.ecosystem) {
    return false;
  }
  if (filter.scope && !recipeSupportsScope(recipe, filter.scope)) {
    return false;
  }
  if (filter.recipeId && recipe.id !== filter.recipeId) {
    return false;
  }
  if (filter.category && !recipeHasCategory(recipe, filter.category)) {
    return false;
  }
  if (
    filter.uiFramework &&
    recipe.uiFrameworks &&
    !recipe.uiFrameworks.includes(filter.uiFramework)
  ) {
    return false;
  }

  if (filter.templateId) {
    const template = getTemplate(filter.templateId);
    if (!template || checkRecipeCompatibility(recipe, template)) {
      return false;
    }
  }

  if (filter.query) {
    return matchesRecipeQuery(recipe, filter.query.toLowerCase());
  }

  return true;
}
