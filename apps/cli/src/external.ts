import path from "node:path";

import {
  getRecipe,
  type InspectedExternalSpec,
  inspectExternalSpec,
  isExternalRecipeSpec,
  type RecipeConfig,
  readProjectManifest,
  registerRecipe,
  resolveExternalRecipe,
} from "@zealakit/core/internal";
import pc from "picocolors";

import { loadSecurityPolicy, userConfigDir } from "./config.js";

export type ExternalLoad = { recipes: RecipeConfig[]; errors: string[] };

/** Where downloaded GitHub recipes are cached. */
export function externalCacheDir(env: NodeJS.ProcessEnv = process.env): string {
  return path.join(userConfigDir(env), "recipes");
}

/** Register a loaded external recipe; built-in and duplicate external ids cannot be replaced. */
function register(recipe: RecipeConfig, errors: string[], seenIds: Set<string>): boolean {
  if (seenIds.has(recipe.id)) {
    errors.push(`Duplicate external recipe id '${recipe.id}'.`);
    return false;
  }
  const existing = getRecipe(recipe.id);
  if (existing && !existing.external) {
    errors.push(
      `External recipe id '${recipe.id}' collides with a built-in recipe; rename it in recipe.json.`,
    );
    return false;
  }
  seenIds.add(recipe.id);
  registerRecipe(recipe);
  return true;
}

/** Inspect external specs offline without performing network fetches or tar extraction. */
export function inspectExternalSpecs(specs: string[], cwd: string): InspectedExternalSpec[] {
  const cacheDir = externalCacheDir();
  return specs.map((spec) => inspectExternalSpec(spec, { cwd, cacheDir }));
}

/** Inspect a project manifest's recorded external recipes offline. */
export function inspectProjectExternals(projectDir: string): InspectedExternalSpec[] {
  const loaded = readProjectManifest(projectDir);
  if (!loaded?.ok || !loaded.manifest.externalRecipes) return [];
  const specs = loaded.manifest.externalRecipes.map((item) =>
    item.sha && item.source.startsWith("github:")
      ? `${item.source.split("#")[0]}#${item.sha}`
      : item.source,
  );
  return inspectExternalSpecs(specs, projectDir);
}

/** Human summary for uncached `github:` sources before any network fetch happens. */
export function describeExternalNetworkSpecs(specs: InspectedExternalSpec[]): string {
  const lines = [pc.yellow(pc.bold("Uncached external GitHub recipes (network fetch required)"))];
  for (const item of specs) {
    if (item.kind === "github" && item.requiresNetwork) {
      lines.push(`  ${pc.cyan(item.spec)}  (${item.owner}/${item.repo}@${item.ref})`);
    }
  }
  return lines.join("\n");
}

/** Resolve every external spec (path or github:), register the recipes, report errors. */
export async function loadExternalSpecs(
  specs: string[],
  cwd: string,
  options: {
    allowNetwork?: boolean;
    allowUnsafeRecipe?: boolean;
    reservedIds?: ReadonlySet<string>;
    explicitConfig?: string;
  } = {},
): Promise<ExternalLoad> {
  const recipes: RecipeConfig[] = [];
  const errors: string[] = [];
  const seenIds = new Set<string>(options.reservedIds);
  const secPolicy = loadSecurityPolicy(cwd, process.env, options.explicitConfig).policy;
  for (const spec of specs) {
    const resolved = await resolveExternalRecipe(spec, {
      cwd,
      cacheDir: externalCacheDir(),
      securityPolicy: secPolicy,
      ...(options.allowNetwork !== undefined ? { allowNetwork: options.allowNetwork } : {}),
      ...(options.allowUnsafeRecipe !== undefined
        ? { allowUnsafeRecipe: options.allowUnsafeRecipe }
        : {}),
    });
    if (!resolved.ok) {
      errors.push(...resolved.errors.map((message) => `${spec}: ${message}`));
      continue;
    }
    if (register(resolved.recipe, errors, seenIds)) {
      recipes.push(resolved.recipe);
    }
  }
  return { recipes, errors };
}

/**
 * Re-register the external recipes a project was generated with (pinned to the
 * recorded commit for GitHub sources) so `add` / `doctor` / `outdated` can plan.
 */
export async function loadProjectExternals(
  projectDir: string,
  options: { allowNetwork?: boolean; allowUnsafeRecipe?: boolean } = {},
): Promise<ExternalLoad> {
  const loaded = readProjectManifest(projectDir);
  if (!loaded?.ok || !loaded.manifest.externalRecipes) return { recipes: [], errors: [] };
  const specs = loaded.manifest.externalRecipes.map((item) =>
    item.sha && item.source.startsWith("github:")
      ? `${item.source.split("#")[0]}#${item.sha}`
      : item.source,
  );
  return loadExternalSpecs(specs, projectDir, options);
}

/** Split a `-w` list into built-in ids and external specs. */
export function splitRecipeList(ids: string[]): { builtin: string[]; external: string[] } {
  return {
    builtin: ids.filter((id) => !isExternalRecipeSpec(id)),
    external: ids.filter((id) => isExternalRecipeSpec(id)),
  };
}

/** Human summary shown before anything external is applied. */
export function describeExternals(recipes: RecipeConfig[]): string {
  const lines = [pc.yellow(pc.bold("External recipes (untrusted, data only — no code runs)"))];
  for (const recipe of recipes) {
    const info = recipe.external;
    lines.push(
      `  ${pc.cyan(recipe.id)}  ${info?.source ?? ""}${info?.sha ? `  @ ${info.sha}` : ""}`,
      pc.dim(
        `    adds files, package merges and text transforms only; ${Object.keys(recipe.fileTransforms ?? {}).length} transform group(s)`,
      ),
    );
  }
  return lines.join("\n");
}
