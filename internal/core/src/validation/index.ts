import { ECOSYSTEMS } from "../constants.js";
import { getTemplate } from "../registry/index.js";
import { getManifestAdapter } from "../scaffold/manifest.js";
import type { EcosystemId, ScaffoldConfig, ValidationResult } from "../types.js";
import {
  validateRecipeCompatibility,
  validateRecipeConflicts,
  validateRecipeIds,
  validateRecipeRequirements,
  validateTemplate,
} from "./recipes.js";
import { checkTargetDirectory, nonEmptyTargetMessage, type OverwritePolicy } from "./target-dir.js";

export {
  validateRecipeCompatibility,
  validateRecipeConflicts,
  validateRecipeIds,
  validateTemplate,
} from "./recipes.js";
export {
  checkTargetDirectory,
  directoryHasFiles,
  nonEmptyTargetMessage,
  type OverwritePolicy,
  resolveScaffoldTargetDir,
  type TargetDirectoryCheck,
} from "./target-dir.js";

export function validateProjectName(
  name: string,
  templateIdOrEcosystem?: string,
): ValidationResult {
  let ecosystem: EcosystemId = "node";
  if (templateIdOrEcosystem && (ECOSYSTEMS as readonly string[]).includes(templateIdOrEcosystem)) {
    ecosystem = templateIdOrEcosystem as EcosystemId;
  } else if (templateIdOrEcosystem) {
    ecosystem = getTemplate(templateIdOrEcosystem)?.ecosystem ?? "node";
  }
  return getManifestAdapter(ecosystem).validateProjectName(name);
}

/** All checks that do not touch the target directory (no prompts, no I/O on cwd). */
export function validateScaffoldConfig(config: ScaffoldConfig): ValidationResult {
  const templateCheck = validateTemplate(config.templateId);
  const template = templateCheck.valid ? getTemplate(config.templateId) : undefined;
  const errors = [
    ...(template ? [validateProjectName(config.projectName, template.ecosystem)] : []),
    templateCheck,
    validateRecipeIds(config.recipeIds),
    validateRecipeConflicts(config.recipeIds),
    validateRecipeCompatibility(config.templateId, config.recipeIds),
    validateRecipeRequirements(config.recipeIds),
  ].flatMap((check) => check.errors);

  return { valid: errors.length === 0, errors };
}

/**
 * Config checks plus the destination policy. Never prompts: with `refuse` a
 * non-empty destination is an error; with `allow` the caller has already
 * obtained consent.
 */
export function validateScaffoldInput(
  config: ScaffoldConfig,
  cwd: string,
  options: { overwrite: OverwritePolicy },
): ValidationResult {
  const configCheck = validateScaffoldConfig(config);
  if (!configCheck.valid) {
    return configCheck;
  }
  if (
    options.overwrite === "refuse" &&
    checkTargetDirectory(config.projectName, cwd).status === "non-empty"
  ) {
    return { valid: false, errors: [nonEmptyTargetMessage(config.projectName)] };
  }
  return { valid: true, errors: [] };
}
