import { getAllRecipes, getRecipeCategories } from "../registry/index.js";
import type { RuleMetadata } from "./types.js";

/**
 * Static compatibility rules derived from the registry. Shared by `info`,
 * external JSON consumers, and documentation tooling.
 *
 * `visibleRecipeIds` restricts referenced recipe ids so filtered responses never
 * point at entities that were filtered out.
 */
export function getRuleMetadata(visibleRecipeIds?: ReadonlySet<string>): RuleMetadata[] {
  const all = getAllRecipes();
  const visible = (recipeId: string): boolean =>
    visibleRecipeIds === undefined || visibleRecipeIds.has(recipeId);
  const ids = (list: typeof all): string[] =>
    list.map((recipe) => recipe.id).filter((id) => visible(id));

  return [
    {
      id: "scope-match",
      description:
        "A recipe applies only to templates whose scope is listed in supportedScopes (strict: hybrid does not accept server-only recipes).",
    },
    {
      id: "hybrid-orm-caveat",
      description:
        "ORM recipes also support hybrid (Next, Nuxt, etc.) as best-effort for small apps; interactive prompts and dry-run warn that a dedicated backend framework is preferred for production APIs.",
      recipes: ids(all.filter((recipe) => getRecipeCategories(recipe).includes("orm"))),
    },
    {
      id: "ui-framework-match",
      description:
        "A recipe with uiFrameworks applies only to templates using one of them; uiFrameworks null means UI-framework-agnostic.",
    },
    {
      id: "overlay-required",
      description:
        "A recipe that ships overlays must have an overlay for the template's overlay id.",
    },
    {
      id: "exclusive-per-category",
      description: "At most one exclusive recipe may be selected per category.",
      recipes: ids(all.filter((recipe) => recipe.exclusive)),
    },
    {
      id: "non-exclusive-coexist",
      description:
        "Non-exclusive recipes can be combined with any exclusive pick in the same category.",
      recipes: ids(all.filter((recipe) => !recipe.exclusive && !recipe.default)),
    },
    {
      id: "default-recipes",
      description:
        "Injected automatically (prepended) for every template matching their scope, ecosystem, and UI framework; never prompted.",
      recipes: ids(all.filter((recipe) => recipe.default)),
    },
    {
      id: "recipe-dependencies",
      description:
        "Recipes may declare dependsOn; transitive deps are auto-injected before write, cycles and missing ids fail preflight.",
      recipes: ids(all.filter((recipe) => (recipe.dependsOn?.length ?? 0) > 0)),
    },
    {
      id: "explicit-recipe-conflicts",
      description:
        "Recipes may declare conflictsWith to prevent cross-category file or styling-layer collisions (validated symmetrically).",
      recipes: ids(all.filter((recipe) => (recipe.conflictsWith?.length ?? 0) > 0)),
    },
    {
      id: "chart-ui-kit-overlap",
      description:
        "Charting recipes (tanstack-charts, unovis) emit a non-blocking advisory warning when paired with UI kits that provide native chart ecosystems (shadcn-ui, shadcn-vue, antd, mui, nuxt-ui).",
      recipes: ids(
        all.filter((recipe) => recipe.id === "tanstack-charts" || recipe.id === "unovis"),
      ),
    },
    {
      id: "rn-primitives-encapsulation",
      description:
        "React Native Reusables wraps @rn-primitives/* under src/components/ui/; screens and feature modules must never import @rn-primitives/* directly.",
      recipes: ids(all.filter((recipe) => recipe.id === "react-native-reusables")),
    },
    {
      id: "no-duplicate-lib-libs",
      description:
        "Mobile (react-native) projects use src/libs/ for library wrappers/APIs/constants and top-level src/utils/ for pure helpers; src/lib/ is forbidden so src/lib and src/libs never coexist.",
      recipes: ids(
        all.filter(
          (recipe) => recipe.supportedScopes === "all" || recipe.supportedScopes.includes("mobile"),
        ),
      ),
    },
    {
      id: "game-scope-boundaries",
      description:
        "Game projects (scope: game — godot, bloom) are polyrepo-only (blocked in monorepo mode), keep simulation logic engine-free, skip web/DDD rules, and run game-specific static security and cache hygiene checks.",
      recipes: ids(
        all.filter(
          (recipe) => recipe.supportedScopes === "all" || recipe.supportedScopes.includes("game"),
        ),
      ),
    },
  ];
}
