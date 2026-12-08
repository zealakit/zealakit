import fs from "node:fs";
import path from "node:path";

import { getRecipe, getRecipeAgentEntry, type ScaffoldConfig } from "@zealakit/core/ecosystem";

import { modulePathForProject, readGoModulePath } from "../manifest/adapter.js";

function declaredGoModules(goMod: string): Map<string, string> {
  const modules = new Map<string, string>();
  let inBlock = false;
  for (const raw of goMod.split(/\r?\n/)) {
    const line = raw.replace(/\/\/.*$/, "").trim();
    if (/^require\s*\($/.test(line)) {
      inBlock = true;
      continue;
    }
    if (inBlock && line === ")") {
      inBlock = false;
      continue;
    }
    const single = /^require\s+(\S+)\s+(v\S+)$/.exec(line);
    const block = inBlock ? /^(\S+)\s+(v\S+)$/.exec(line) : null;
    const match = single ?? block;
    if (match?.[1] && match[2]) modules.set(match[1], match[2]);
  }
  return modules;
}

export function validateGoOutput(targetDir: string, config: ScaffoldConfig): string[] {
  const errors: string[] = [];
  const goModPath = path.join(targetDir, "go.mod");
  if (!fs.existsSync(goModPath)) {
    errors.push("go.mod is missing.");
    return errors;
  }

  const goMod = fs.readFileSync(goModPath, "utf-8");
  const modulePath = readGoModulePath(goMod);
  if (!modulePath) {
    errors.push("go.mod is missing a module declaration.");
    return errors;
  }

  const expectedModule = modulePathForProject(config.projectName);
  if (modulePath !== expectedModule) {
    errors.push(`go.mod module is '${modulePath}', expected '${expectedModule}'.`);
  }

  if (fs.existsSync(path.join(targetDir, "package.json"))) {
    errors.push("Go templates must not include package.json.");
  }

  const declared = declaredGoModules(goMod);
  for (const recipeId of config.recipeIds) {
    const recipe = getRecipe(recipeId);
    if (!recipe) {
      errors.push(`Unknown recipe '${recipeId}' in output validation.`);
      continue;
    }
    if (recipe.manifest.ecosystem === "go") {
      for (const mod of Object.keys(recipe.manifest.goModules)) {
        if (!declared.has(mod)) {
          errors.push(`Missing go module '${mod}' from recipe '${recipeId}' in go.mod.`);
        }
      }
    }

    const entry = getRecipeAgentEntry(recipeId);
    if (!entry) continue;
    for (const file of ["AGENTS.md", "CLAUDE.md"]) {
      const filePath = path.join(targetDir, file);
      if (!fs.existsSync(filePath)) continue;
      const doc = fs.readFileSync(filePath, "utf-8");
      for (const line of entry
        .split(/\r?\n/)
        .map((l) => l.trimEnd())
        .filter(Boolean)) {
        if (!doc.includes(line)) {
          errors.push(`${file} is missing agent entry line from recipe '${recipeId}'.`);
        }
      }
    }
  }

  return errors;
}
