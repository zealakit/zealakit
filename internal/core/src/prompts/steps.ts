import { getCompatibleRecipes, isRecipeCompatible } from "../compat.js";
import { getAllRecipes, getRecipe } from "../registry/index.js";
import type {
  RecipeCategory,
  RecipeConfig,
  RecipePromptGroup,
  Scope,
  TemplateConfig,
} from "../types.js";

/**
 * Interactive `zealakit create` flow, per template scope.
 *
 * This is shared metadata (also exposed by `zealakit info` and consumed by
 * external UIs), not terminal formatting — the CLI only renders the labels.
 */

export type PromptStepCondition = "headless-ui" | "no-ui" | "ui-base";

/** Pick at most one exclusive recipe of `category` (or none), plus optional `extraRecipeIds`. */
export type SelectStep = {
  kind: "select";
  category: RecipeCategory;
  message: string;
  noneLabel: string;
  initialValue?: string;
  /** Additional compatible recipes offered alongside `category` (e.g. `zealakit-headless-kit` in `ui`). */
  extraRecipeIds?: string[];
  /** When set, only ask this step if previously selected recipes satisfy the condition. */
  when?: PromptStepCondition;
  /** Extra dim note printed above the prompt (e.g. hybrid ORM caveat) */
  notice?: string;
};

/** Yes/no for a single non-exclusive recipe. */
export type ConfirmStep = {
  kind: "confirm";
  recipeId: string;
  message: string;
  notice?: string;
};

/** Multi-select zero or more non-exclusive recipes in a `promptGroup`. */
export type MultiselectStep = {
  kind: "multiselect";
  promptGroup: RecipePromptGroup;
  message: string;
  /** When set, only ask this step if previously selected recipes satisfy the condition. */
  when?: PromptStepCondition;
  notice?: string;
};

export type PromptStep = SelectStep | ConfirmStep | MultiselectStep;

const LINTER_STEP: SelectStep = {
  kind: "select",
  category: "linter",
  message: "Select linter / formatter:",
  noneLabel: "No linter",
  initialValue: "oxc",
};

const ORM_STEP_SERVER: SelectStep = {
  kind: "select",
  category: "orm",
  message: "Select ORM:",
  noneLabel: "No ORM (in-memory adapters)",
};

const ORM_STEP_HYBRID: SelectStep = {
  kind: "select",
  category: "orm",
  message: "Select ORM (optional, small apps only):",
  noneLabel: "No ORM",
  notice:
    "\nWarning: hybrid templates (Next, Nuxt, Astro hybrid, etc.) are not a pure backend. ORM support is limited — use only for small projects; prefer a dedicated backend framework for production APIs.",
};

const AUTH_STEP: SelectStep = {
  kind: "select",
  category: "auth",
  message: "Select authentication:",
  noneLabel: "No authentication",
};

/** Docs recipes are per ecosystem; incompatible ones are skipped in prompts. */
const DOCS_STEPS: PromptStep[] = [
  {
    kind: "confirm",
    recipeId: "docs",
    message: "Add a docs skill (agent-ready README)?",
  },
  {
    kind: "confirm",
    recipeId: "docs-go",
    message: "Add the Go docs skill (agent-ready README)?",
  },
  {
    kind: "confirm",
    recipeId: "docs-python",
    message: "Add the Python docs skill (agent-ready README)?",
  },
];

const CLIENT_APP_STEPS: PromptStep[] = [
  {
    kind: "select",
    category: "state",
    message: "Select state management:",
    noneLabel: "No state management",
  },
  {
    kind: "select",
    category: "form",
    message: "Select form + validation:",
    noneLabel: "No form library",
  },
  {
    kind: "select",
    category: "fetcher",
    message: "Select HTTP fetcher:",
    noneLabel: "No HTTP client",
  },
  {
    kind: "select",
    category: "ui",
    message: "Select UI kit:",
    noneLabel: "No UI kit",
    extraRecipeIds: ["zealakit-ui-base", "zealakit-headless-kit"],
  },
  {
    kind: "multiselect",
    promptGroup: "zealakit-primitives",
    when: "ui-base",
    message:
      "Select Zealakit headless primitives (optional — runtime engine auto-added as needed):",
    notice:
      "Layer 1: Runtime Engine (@zealakit/ui-engine) · Layer 2: Headless Primitives (selected below) · Layer 3: Styled UI Wrappers (zealakit-ui-base).",
  },
  {
    kind: "select",
    category: "css",
    message: "Select CSS / styling:",
    noneLabel: "No CSS library",
    when: "headless-ui",
  },
];

const CLIENT_TOOLING_STEPS: PromptStep[] = [
  LINTER_STEP,
  ...DOCS_STEPS,
  {
    kind: "multiselect",
    promptGroup: "dev-tools",
    message: "Select dev tools (optional — Enter for none):",
  },
];

const CLIENT_STEPS: PromptStep[] = [...CLIENT_APP_STEPS, ...CLIENT_TOOLING_STEPS];

/** Hybrid = client stack + optional ORM (with caveat). ORM sits before tooling. */
const HYBRID_STEPS: PromptStep[] = [
  ...CLIENT_APP_STEPS,
  ORM_STEP_HYBRID,
  AUTH_STEP,
  ...CLIENT_TOOLING_STEPS,
];

const SERVER_STEPS: PromptStep[] = [ORM_STEP_SERVER, AUTH_STEP, LINTER_STEP, ...DOCS_STEPS];

const MOBILE_STEPS: PromptStep[] = [
  {
    kind: "select",
    category: "state",
    message: "Select state management:",
    noneLabel: "No state management",
  },
  {
    kind: "select",
    category: "form",
    message: "Select form + validation:",
    noneLabel: "No form library",
  },
  {
    kind: "select",
    category: "fetcher",
    message: "Select HTTP fetcher:",
    noneLabel: "No HTTP client",
  },
  {
    kind: "select",
    category: "ui",
    message: "Select UI library:",
    noneLabel: "No UI library",
  },
  {
    kind: "select",
    category: "css",
    message: "Select styling system:",
    noneLabel: "No styling system (StyleSheet)",
    when: "no-ui",
  },
  LINTER_STEP,
  ...DOCS_STEPS,
];

const GAME_STEPS: PromptStep[] = [LINTER_STEP, ...DOCS_STEPS];

/** Interactive flow per template scope (also exported by `zealakit info`). */
export const STEPS_BY_SCOPE: Record<Scope, PromptStep[]> = {
  client: CLIENT_STEPS,
  hybrid: HYBRID_STEPS,
  server: SERVER_STEPS,
  infrastructure: [...DOCS_STEPS],
  mobile: MOBILE_STEPS,
  game: GAME_STEPS,
};

/** Recipes the step offers on `template`; an empty list means the step is skipped. */
export function getStepOptions(step: PromptStep, template: TemplateConfig): RecipeConfig[] {
  if (step.kind === "confirm") {
    const recipe = getRecipe(step.recipeId);
    return recipe && isRecipeCompatible(recipe, template) ? [recipe] : [];
  }
  if (step.kind === "multiselect") {
    return getAllRecipes().filter(
      (recipe) =>
        !recipe.exclusive &&
        !recipe.default &&
        recipe.promptGroup === step.promptGroup &&
        isRecipeCompatible(recipe, template),
    );
  }
  const options = getCompatibleRecipes(template, step.category).filter(
    (recipe) => recipe.exclusive,
  );
  if (!step.extraRecipeIds || step.extraRecipeIds.length === 0) {
    return options;
  }
  const seen = new Set(options.map((recipe) => recipe.id));
  for (const id of step.extraRecipeIds) {
    if (seen.has(id)) continue;
    const recipe = getRecipe(id);
    if (recipe && isRecipeCompatible(recipe, template)) {
      seen.add(id);
      options.push(recipe);
    }
  }
  return options;
}

/** Whether a conditional step should be shown given earlier selections in the wizard. */
export function shouldRunStep(step: PromptStep, selectedRecipeIds: readonly string[]): boolean {
  if ((step.kind === "select" || step.kind === "multiselect") && step.when === "headless-ui") {
    return selectedRecipeIds.some((id) => getRecipe(id)?.headless === true);
  }
  if ((step.kind === "select" || step.kind === "multiselect") && step.when === "no-ui") {
    return !selectedRecipeIds.some((id) => getRecipe(id)?.category === "ui");
  }
  if ((step.kind === "select" || step.kind === "multiselect") && step.when === "ui-base") {
    return selectedRecipeIds.includes("zealakit-ui-base");
  }
  return true;
}

/** `initialValue` when it is one of the offered options, otherwise `undefined` (= none). */
export function getStepInitialValue(step: PromptStep, options: RecipeConfig[]): string | undefined {
  return step.kind === "select" && options.some((recipe) => recipe.id === step.initialValue)
    ? step.initialValue
    : undefined;
}
