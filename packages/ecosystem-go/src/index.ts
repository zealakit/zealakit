import {
  type EcosystemRegistration,
  registerRecipe,
  registerTemplate,
  registerToolchainDetector,
  setManifestAdapter,
  type ToolchainReport,
} from "@zealakit/core/ecosystem";

import { defaultRunCommand, detectGoEnvironment, resolveGoExecutable } from "./detect.js";
import { goManifestAdapter } from "./manifest/adapter.js";
import { RECIPE_LIST } from "./registry/recipes/index.js";
import { templateList } from "./registry/templates.js";

async function detectGoToolchain(options?: { timeoutMs?: number }): Promise<ToolchainReport> {
  const report = await detectGoEnvironment({ timeoutMs: options?.timeoutMs });
  return {
    status: report.status,
    ok: report.status === "ready",
    version: report.version,
    issues: report.issues,
  };
}

/** Register Go templates and the go.mod manifest adapter with core. */
export function registerGoEcosystem(): void {
  setManifestAdapter("go", goManifestAdapter);
  registerToolchainDetector("go", detectGoToolchain);
  for (const template of templateList) {
    registerTemplate(template);
  }
  for (const recipe of RECIPE_LIST) {
    registerRecipe(recipe);
  }
}

/** Explicit registration handle for programmatic consumers (`createZealakit`). */
export const goEcosystem: EcosystemRegistration = {
  id: "go",
  register: registerGoEcosystem,
};

export { defaultRunCommand, detectGoEnvironment, resolveGoExecutable };
export { goManifestAdapter, readGoModulePath } from "./manifest/adapter.js";
export { defineGoRecipe } from "./registry/recipes/define.js";
export { RECIPE_LIST, recipes } from "./registry/recipes/index.js";
export { templateList } from "./registry/templates.js";
export type {
  DetectGoEnvironmentOptions,
  GoEnvironmentIssue,
  GoEnvironmentReport,
  RunCommand,
  RunCommandResult,
  ToolchainStatus,
} from "./types.js";
export { isValidGoProjectName } from "./validation/project-name.js";
export {
  compareGoVersions,
  extractGoVersionLabel,
  formatGoSemVer,
  type GoSemVer,
  parseGoVersion,
  satisfiesMinimumGoVersion,
} from "./version.js";
