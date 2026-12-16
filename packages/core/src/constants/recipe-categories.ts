/** Exclusive / tagged recipe groups used by prompts and compat. */
export const RECIPE_CATEGORIES = [
  "linter",
  "state",
  "ui",
  "css",
  "form",
  "fetcher",
  "orm",
  "protocol",
  "infrastructure",
  "utils",
  "testing",
  "documentation",
  "auth",
  "ci",
  "visualization",
  "zealakit",
] as const;

export type RecipeCategory = (typeof RECIPE_CATEGORIES)[number];
