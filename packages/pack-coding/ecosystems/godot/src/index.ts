import {
  type EcosystemRegistration,
  registerRecipe,
  registerTemplate,
  registerToolchainDetector,
  setManifestAdapter,
} from "@zealakit/core/ecosystem";

import { detectGodotToolchain } from "./detect.js";
import { godotManifestAdapter } from "./manifest/adapter.js";
import { RECIPE_LIST } from "./registry/recipes.js";
import { templateList } from "./registry/templates.js";

/** Register Godot 4 templates, recipes, and the project.godot manifest adapter with core. */
export function registerGodotEcosystem(): void {
  setManifestAdapter("godot", godotManifestAdapter);
  registerToolchainDetector("godot", detectGodotToolchain);
  for (const template of templateList) {
    registerTemplate(template);
  }
  for (const recipe of RECIPE_LIST) {
    registerRecipe(recipe);
  }
}

/** Explicit registration handle for programmatic consumers (`createZealakit`). */
export const godotEcosystem: EcosystemRegistration = {
  id: "godot",
  register: registerGodotEcosystem,
};

export { detectGodotToolchain, type DetectGodotEnvironmentOptions } from "./detect.js";
export { godotManifestAdapter, isValidGodotProjectName } from "./manifest/adapter.js";
export { type ParsedProjectGodot, parseProjectGodot } from "./project-godot.js";
export { templateList } from "./registry/templates.js";
