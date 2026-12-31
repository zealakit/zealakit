import { getRecipeIncompatibility, suggestAlternatives } from "../compat.js";
import {
  formatDiagnostic,
  incompatDiagnostic,
  recipeConflictDiagnostic,
  unknownRecipesDiagnostic,
  unknownTemplateDiagnostic,
} from "../diagnostics.js";
import {
  getAllTemplateIds,
  getRecipe,
  getRecipeCategories,
  getTemplate,
} from "../registry/index.js";
import type { ValidationResult } from "../types.js";

function result(errors: string[]): ValidationResult {
  return { valid: errors.length === 0, errors };
}

export function validateTemplate(templateId: string): ValidationResult {
  if (getTemplate(templateId)) {
    return result([]);
  }
  return result([formatDiagnostic(unknownTemplateDiagnostic(templateId, getAllTemplateIds()))]);
}

export function validateRecipeIds(recipeIds: string[]): ValidationResult {
  const unknown = recipeIds.filter((id) => !getRecipe(id));
  if (unknown.length === 0) {
    return result([]);
  }
  return result([formatDiagnostic(unknownRecipesDiagnostic(unknown))]);
}

/**
 * At most one exclusive recipe per category (non-exclusive ones like Storybook may coexist),
 * plus symmetric cross-category `conflictsWith` checks.
 */
export function validateRecipeConflicts(recipeIds: string[]): ValidationResult {
  const uniqueIds = [...new Set(recipeIds)];
  const exclusiveByCategory = new Map<string, string[]>();

  for (const recipeId of uniqueIds) {
    const recipe = getRecipe(recipeId);
    if (!recipe?.exclusive) {
      continue;
    }
    for (const category of getRecipeCategories(recipe)) {
      exclusiveByCategory.set(category, [...(exclusiveByCategory.get(category) ?? []), recipeId]);
    }
  }

  const errors: string[] = [];
  for (const [category, ids] of exclusiveByCategory) {
    if (ids.length > 1) {
      errors.push(formatDiagnostic(recipeConflictDiagnostic(category, ids)));
    }
  }

  const reportedPairs = new Set<string>();
  for (let i = 0; i < uniqueIds.length; i += 1) {
    const a = uniqueIds[i]!;
    const recipeA = getRecipe(a);
    for (let j = i + 1; j < uniqueIds.length; j += 1) {
      const b = uniqueIds[j]!;
      const recipeB = getRecipe(b);
      const conflicts =
        recipeA?.conflictsWith?.includes(b) === true ||
        recipeB?.conflictsWith?.includes(a) === true;
      if (!conflicts) continue;
      const [first, second] = a < b ? [a, b] : [b, a];
      const pairKey = `${first}::${second}`;
      if (reportedPairs.has(pairKey)) continue;
      reportedPairs.add(pairKey);
      errors.push(
        formatDiagnostic({
          title: "Incompatible recipes selected",
          selected: [first, second],
          reason: `Recipe '${first}' conflicts with '${second}' (both own shared UI wrapper paths or styling layers).`,
          resolution: `Remove '${first}' or '${second}'. When using a third-party UI kit, add individual headless primitive recipes without 'zealakit-ui-base' or 'zealakit-headless-kit'.`,
        }),
      );
    }
  }

  return result(errors);
}

/** Every recipe's `requiresAnyOf` must be satisfied by the selection. */
export function validateRecipeRequirements(recipeIds: string[]): ValidationResult {
  const selected = new Set(recipeIds);
  const errors: string[] = [];
  for (const recipeId of selected) {
    const needs = getRecipe(recipeId)?.requiresAnyOf;
    if (needs && needs.length > 0 && !needs.some((id) => selected.has(id))) {
      errors.push(
        formatDiagnostic({
          title: "Recipe needs another recipe",
          selected: [recipeId],
          reason: `Recipe '${recipeId}' requires one of: ${needs.join(", ")}.`,
          resolution: `Add one of ${needs.map((id) => `'${id}'`).join(" or ")} with -w.`,
        }),
      );
    }
  }
  return result(errors);
}

/** Scope, UI framework, and overlay availability for every recipe on the template. */
export function validateRecipeCompatibility(
  templateId: string,
  recipeIds: string[],
): ValidationResult {
  const template = getTemplate(templateId);
  if (!template) {
    return result([]);
  }

  const errors: string[] = [];
  for (const recipeId of recipeIds) {
    const recipe = getRecipe(recipeId);
    const reason = recipe && getRecipeIncompatibility(recipe, template);
    if (!reason) {
      continue;
    }
    const alternatives = suggestAlternatives(recipeId, template);
    errors.push(formatDiagnostic(incompatDiagnostic(recipeId, reason, alternatives)));
  }
  return result(errors);
}
