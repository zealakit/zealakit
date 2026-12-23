/** Prompt groups tagging recipes surfaced in interactive create wizards. */
export const RECIPE_PROMPT_GROUPS = [
  "zealakit-headless",
  "zealakit-primitives",
  "dev-tools",
] as const;

export type RecipePromptGroup = (typeof RECIPE_PROMPT_GROUPS)[number];
