import {
  type EcosystemRegistration,
  registerPackageCatalog,
  registerPostFinalizeHook,
  registerRecipe,
  registerTemplate,
  registerToolchainDetector,
  setManifestAdapter,
} from "@zealakit/core/ecosystem";

import { NODE_PACKAGE_CATALOG } from "./catalog/index.js";
import { detectNodeToolchain } from "./detect.js";
import { nodeManifestAdapter } from "./manifest/adapter.js";
import { RECIPE_LIST } from "./registry/recipes/index.js";
import { templateList } from "./registry/templates.js";
import { finalizeHeadlessUi } from "./zealakit-headless-ui/index.js";

/** Register Node templates, recipes, and the npm manifest adapter with core. */
export function registerNodeEcosystem(): void {
  setManifestAdapter("node", nodeManifestAdapter);
  registerToolchainDetector("node", detectNodeToolchain);
  registerPackageCatalog("node", NODE_PACKAGE_CATALOG);
  registerPostFinalizeHook("node", finalizeHeadlessUi);
  for (const template of templateList) {
    registerTemplate(template);
  }
  for (const recipe of RECIPE_LIST) {
    registerRecipe(recipe);
  }
}

/** Explicit registration handle for programmatic consumers (`createZealakit`). */
export const nodeEcosystem: EcosystemRegistration = {
  id: "node",
  register: registerNodeEcosystem,
};

export {
  type DetectNodeEnvironmentOptions,
  detectNodeEnvironment,
  type NodeEnvironmentReport,
} from "./detect.js";

export {
  appendExport,
  defineRecipe,
  ENABLE_TS_DECORATORS,
  nextUiProviders,
  nuxtConfigKeys,
  nuxtModule,
  serverOrmWiring,
  viteReactAppProvider,
} from "./registry/recipes/define.js";
export { RECIPE_LIST, recipes } from "./registry/recipes/index.js";
export { templateList } from "./registry/templates.js";
export { isValidNpmPackageName, validateProjectName } from "./validation/project-name.js";
