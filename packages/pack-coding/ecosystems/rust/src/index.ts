import {
  type EcosystemRegistration,
  registerRecipe,
  registerTemplate,
  registerToolchainDetector,
  setManifestAdapter,
  type ToolchainReport,
} from "@zealakit/core/ecosystem";

import { detectRustEnvironment } from "./detect.js";
import { rustManifestAdapter } from "./manifest/adapter.js";
import { RECIPE_LIST } from "./registry/recipes/index.js";
import { templateList } from "./registry/templates.js";

async function detectRustToolchain(options?: { timeoutMs?: number }): Promise<ToolchainReport> {
  const report = await detectRustEnvironment({ timeoutMs: options?.timeoutMs });
  return {
    status: report.status,
    ok: report.status === "ready",
    version: report.rustc.version ?? report.cargo.version,
    message: report.message,
    issues: report.issues,
    details: {
      rustc: report.rustc,
      cargo: report.cargo,
    },
  };
}

/** Register Rust templates, recipes, and the Cargo.toml manifest adapter with core. */
export function registerRustEcosystem(): void {
  setManifestAdapter("rust", rustManifestAdapter);
  registerToolchainDetector("rust", detectRustToolchain);
  for (const template of templateList) {
    registerTemplate(template);
  }
  for (const recipe of RECIPE_LIST) {
    registerRecipe(recipe);
  }
}

/** Explicit registration handle for programmatic consumers (`createZealakit`). */
export const rustEcosystem: EcosystemRegistration = {
  id: "rust",
  register: registerRustEcosystem,
};

export {
  type DetectRustEnvironmentOptions,
  detectRustEnvironment,
  type RustEnvironmentReport,
  type RustToolStatus,
} from "./detect.js";
export { rustManifestAdapter } from "./manifest/adapter.js";
export { templateList } from "./registry/templates.js";
export { isValidRustProjectName } from "./validation/project-name.js";
