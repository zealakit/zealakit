import {
  circularDependencyDiagnostic,
  formatDiagnostic,
  missingDependencyDiagnostic,
} from "./diagnostics.js";
import { getAllRecipes, getRecipe } from "./registry/index.js";
import type { EcosystemId, RecipeConfig } from "./types.js";
import {
  validateRecipeCompatibility,
  validateRecipeConflicts,
  validateRecipeRequirements,
} from "./validation/recipes.js";

export const ECOSYSTEM_RECIPE_ALIASES: Readonly<
  Record<string, Partial<Record<EcosystemId, string>>>
> = {
  docker: { node: "docker", go: "docker-go", python: "docker-python", rust: "docker-rust" },
  ky: { node: "kyjs" },
  eventbus: {
    node: "eventbus-node",
    go: "eventbus-go",
    python: "eventbus-python",
    rust: "eventbus-rust",
  },
  "eventbus-redis": {
    node: "eventbus-redis-node",
    go: "eventbus-redis-go",
    python: "eventbus-redis-python",
    rust: "eventbus-redis-rust",
  },
  grpc: { node: "grpc-node", go: "grpc-go", python: "grpc-python", rust: "grpc-rust" },
  graphql: { node: "graphql-node", python: "graphql-python", rust: "graphql-rust" },
  realtime: {
    node: "realtime-node",
    go: "realtime-go",
    python: "realtime-python",
    rust: "realtime-rust",
  },
};

export function resolveEcosystemRecipeAlias(
  id: string,
  ecosystem: EcosystemId,
  lookup: Lookup = getRecipe,
): string {
  const mapped = ECOSYSTEM_RECIPE_ALIASES[id]?.[ecosystem];
  if (mapped && lookup(mapped)) {
    return mapped;
  }
  return id;
}

export function normalizeEcosystemRecipeAliases(
  ids: readonly string[],
  ecosystem: EcosystemId,
  lookup: Lookup = getRecipe,
): string[] {
  return [...new Set(ids.map((id) => resolveEcosystemRecipeAlias(id, ecosystem, lookup)))];
}

export type RecipeResolveError =
  | { code: "missing"; recipeId: string; requiredBy: string }
  | { code: "cycle"; cycle: string[] };

export type RecipeResolveResult =
  | {
      ok: true;
      /** Apply order: dependencies before dependents; otherwise preserves selection order */
      recipeIds: string[];
      /** Selected by the user (after defaults), excluding transitive deps */
      selectedIds: string[];
      /** Transitive dependencies pulled in automatically */
      autoInjected: string[];
    }
  | { ok: false; error: RecipeResolveError };

type Lookup = (id: string) => RecipeConfig | undefined;

/**
 * Expand `dependsOn` transitively, detect cycles / missing ids, dedupe, and
 * return a deterministic order: dependency-first DFS over the selection order
 * (stable; does not reshuffle unrelated recipes by registry position).
 */
export function resolveRecipeDependencies(
  selectedIds: string[],
  lookup: Lookup = getRecipe,
): RecipeResolveResult {
  const selected = [...new Set(selectedIds)];
  const visiting = new Set<string>();
  const visited = new Set<string>();
  const stack: string[] = [];
  const ordered: string[] = [];

  function visit(id: string, from: string | undefined): RecipeResolveError | undefined {
    const recipe = lookup(id);
    if (!recipe) {
      return { code: "missing", recipeId: id, requiredBy: from ?? id };
    }
    if (visited.has(id)) {
      return undefined;
    }
    if (visiting.has(id)) {
      const start = stack.indexOf(id);
      return { code: "cycle", cycle: [...stack.slice(start), id] };
    }

    visiting.add(id);
    stack.push(id);
    for (const dep of recipe.dependsOn ?? []) {
      const error = visit(dep, id);
      if (error) {
        return error;
      }
    }
    stack.pop();
    visiting.delete(id);
    visited.add(id);
    ordered.push(id);
    return undefined;
  }

  for (const id of selected) {
    const error = visit(id, undefined);
    if (error) {
      return { ok: false, error };
    }
  }

  const selectedSet = new Set(selected);
  return {
    ok: true,
    recipeIds: ordered,
    selectedIds: selected,
    autoInjected: ordered.filter((id) => !selectedSet.has(id)),
  };
}

export function formatRecipeResolveError(error: RecipeResolveError): string {
  if (error.code === "missing") {
    return formatDiagnostic(missingDependencyDiagnostic(error.recipeId, error.requiredBy));
  }
  return formatDiagnostic(circularDependencyDiagnostic(error.cycle));
}

export function resolveRecipeCapability(
  intent: string,
  templateId: string,
  installedIds: readonly string[],
) {
  const eligible = [];
  const rejected = [];
  const installed = new Set(installedIds);
  for (const { id, capability } of getAllRecipes()) {
    if (!capability?.provides.includes(intent)) continue;
    const resolved = resolveRecipeDependencies([...installed, id]);
    const reasons = resolved.ok
      ? [
          ...validateRecipeCompatibility(templateId, resolved.recipeIds).errors,
          ...validateRecipeConflicts(resolved.recipeIds).errors,
          ...validateRecipeRequirements(resolved.recipeIds).errors,
        ]
      : [formatRecipeResolveError(resolved.error)];
    if (reasons.length) rejected.push({ id, reasons });
    else
      eligible.push({ id, installed: installed.has(id), capability, status: "pending" as const });
  }

  const compareIds = (a: { id: string }, b: { id: string }) =>
    a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  eligible.sort((a, b) => Number(b.installed) - Number(a.installed) || compareIds(a, b));
  rejected.sort(compareIds);
  return {
    schemaVersion: 1,
    intent,
    templateId,
    eligible,
    rejected,
    chosenId: eligible.length === 1 ? eligible[0]!.id : null,
    nextAction:
      eligible.length === 1
        ? `Run zealakit add ${eligible[0]!.id} --dry-run before applying.`
        : eligible.length > 1
          ? "Select a compatible recipe ID and preview it with zealakit add --dry-run."
          : "Review rejected constraints or choose an intent available for this project.",
  };
}
