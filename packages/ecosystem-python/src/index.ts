import {
  type EcosystemRegistration,
  registerRecipe,
  registerTemplate,
  registerToolchainDetector,
  setManifestAdapter,
  type ToolchainReport,
} from "@zealakit/core/ecosystem";

import { detectPythonEnvironment } from "./detect.js";
import { pythonManifestAdapter } from "./manifest/adapter.js";
import { RECIPE_LIST } from "./registry/recipes/index.js";
import { templateList } from "./registry/templates.js";

async function detectPythonToolchain(options?: {
  timeoutMs?: number;
  minimumVersion?: string;
}): Promise<ToolchainReport> {
  const report = await detectPythonEnvironment({
    timeoutMs: options?.timeoutMs,
    minimumVersion: options?.minimumVersion,
  });
  return {
    status: report.status,
    ok: report.status === "ready",
    version: report.python.version ?? report.uv.version,
    minimumVersion: report.minimumVersion,
    message: report.message,
    issues: report.issues,
    details: {
      uv: report.uv,
      python: report.python,
    },
  };
}

/** Register Python templates, recipes and the pyproject.toml manifest adapter with core. */
export function registerPythonEcosystem(): void {
  setManifestAdapter("python", pythonManifestAdapter);
  registerToolchainDetector("python", detectPythonToolchain);
  for (const template of templateList) {
    registerTemplate(template);
  }
  for (const recipe of RECIPE_LIST) {
    registerRecipe(recipe);
  }
}

/** Explicit registration handle for programmatic consumers (`createZealakit`). */
export const pythonEcosystem: EcosystemRegistration = {
  id: "python",
  register: registerPythonEcosystem,
};

export {
  type DetectPythonEnvironmentOptions,
  detectPythonEnvironment,
  type PythonEnvironmentReport,
  type PythonToolStatus,
} from "./detect.js";
export { pythonManifestAdapter } from "./manifest/adapter.js";
export { defineRecipe } from "./registry/recipes/define.js";
export { RECIPE_LIST } from "./registry/recipes/index.js";
export { templateList } from "./registry/templates.js";
export { isValidPythonProjectName } from "./validation/project-name.js";
