import "../register.js";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, describe, it } from "node:test";

import type { RecipeConfig, TemplateConfig } from "@zealakit/core/internal";
import {
  buildScaffoldPlan,
  checkProjectStructure,
  getAllRecipes,
  getAllTemplateIds,
  getCompatibleRecipes,
  getManifestAdapterForConfig,
  getRecipeCategories,
  getTemplate,
  isRecipeCompatible,
  RECIPE_CATEGORIES,
  stagePlan,
  validateScaffoldConfig,
} from "@zealakit/core/internal";

import {
  assertScaffoldInvariants,
  expectRejected,
  resolveRecipeIds,
  scaffold,
} from "../helpers/scaffold.js";

const pythonWorkRoot = fs.mkdtempSync(path.join(os.tmpdir(), "zealakit-py-matrix-"));
after(() => fs.rmSync(pythonWorkRoot, { recursive: true, force: true }));
let pyCounter = 0;

function verifyPythonPlan(templateId: string, picked: string[]): void {
  const recipeIds = resolveRecipeIds(templateId, picked);
  const config = { projectName: `py-app-${++pyCounter}`, templateId, recipeIds };
  const validation = validateScaffoldConfig(config);
  assert.equal(validation.valid, true, validation.errors.join("\n"));

  const plan = buildScaffoldPlan(config, pythonWorkRoot);
  assert.deepEqual(plan.blockers, []);
  const staged = stagePlan(plan);
  try {
    const adapter = getManifestAdapterForConfig(config);
    adapter.validateOutput?.(staged.dir, config);
    const report = checkProjectStructure(staged.dir);
    assert.equal(
      report.summary.errors,
      0,
      report.diagnostics.map((d) => `${d.code}: ${d.message}`).join("\n"),
    );
  } finally {
    staged.dispose();
  }
}

/**
 * Auto-generated coverage: every template × every recipe, plus each compatible
 * recipe inside a "full stack" (one exclusive pick per category + all extras).
 * A new template or recipe is covered here without writing a case.
 */

function conflictsWithPicked(candidate: RecipeConfig, picked: readonly RecipeConfig[]): boolean {
  return picked.some(
    (p) =>
      p.id !== candidate.id &&
      (p.conflictsWith?.includes(candidate.id) === true ||
        candidate.conflictsWith?.includes(p.id) === true),
  );
}

function fullStackWith(anchor: RecipeConfig, template: TemplateConfig): string[] {
  const picked: RecipeConfig[] = [anchor];
  const taken = new Set(anchor.exclusive ? getRecipeCategories(anchor) : []);

  for (const category of RECIPE_CATEGORIES) {
    if (taken.has(category)) continue;
    const choice = getCompatibleRecipes(template, category).find(
      (recipe) =>
        recipe.exclusive &&
        !recipe.default &&
        getRecipeCategories(recipe).every((c) => !taken.has(c)) &&
        !conflictsWithPicked(recipe, picked),
    );
    if (!choice) continue;
    picked.push(choice);
    for (const c of getRecipeCategories(choice)) taken.add(c);
  }

  for (const recipe of getAllRecipes()) {
    if (
      !recipe.exclusive &&
      !recipe.default &&
      isRecipeCompatible(recipe, template) &&
      !conflictsWithPicked(recipe, picked)
    ) {
      picked.push(recipe);
    }
  }

  return [...new Set(picked.map((recipe) => recipe.id))];
}

for (const templateId of getAllTemplateIds()) {
  const template = getTemplate(templateId);
  if (!template) continue;
  const ecosystem = template.ecosystem ?? "node";
  if (ecosystem === "go") continue;

  describe(`matrix: ${templateId}`, () => {
    it(`${templateId}: base template (defaults only)`, async () => {
      if (ecosystem === "python") verifyPythonPlan(templateId, []);
      else assertScaffoldInvariants(await scaffold(templateId, []));
    });

    const stacks = new Set<string>();
    for (const recipe of getAllRecipes()) {
      if (recipe.default) continue;

      if (!isRecipeCompatible(recipe, template)) {
        it(`${templateId}: rejects ${recipe.id}`, () => {
          expectRejected(templateId, [recipe.id]);
        });
        continue;
      }

      it(`${templateId} + ${recipe.id}`, async () => {
        if (ecosystem === "python") verifyPythonPlan(templateId, [recipe.id]);
        else assertScaffoldInvariants(await scaffold(templateId, [recipe.id]));
      });

      const stack = fullStackWith(recipe, template);
      const key = [...stack].sort().join(",");
      if (stack.length > 1 && !stacks.has(key)) {
        stacks.add(key);
        it(`${templateId} stack: ${stack.join(", ")}`, async () => {
          if (ecosystem === "python") verifyPythonPlan(templateId, stack);
          else assertScaffoldInvariants(await scaffold(templateId, stack));
        });
      }
    }
  });
}
