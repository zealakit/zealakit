import "../register.js";
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  getInfo,
  getRecipe,
  getTemplate,
  INFO_SCHEMA_VERSION,
  isRecipeCompatible,
  queryMetadata,
  validateScaffoldConfig,
  withDefaultRecipes,
} from "@zealakit/core/internal";

const template = getTemplate("vite-svelte");

describe("vite-svelte registration and metadata", () => {
  it("is registered as a Node client template with the Svelte framework", () => {
    assert.ok(template);
    assert.equal(template.name, "Vite + Svelte");
    assert.equal(template.scope, "client");
    assert.equal(template.uiFramework, "svelte");
    assert.equal(template.ecosystem, undefined);
    assert.equal(template.path, "node/vite-svelte");
  });

  it("is visible through metadata queries and filters", () => {
    const info = getInfo({ templateId: "vite-svelte" });
    assert.equal(info.schemaVersion, INFO_SCHEMA_VERSION);
    assert.deepEqual(
      info.data.templates.map((entry) => entry.id),
      ["vite-svelte"],
    );

    const byFramework = queryMetadata({ uiFramework: "svelte" });
    assert.equal(byFramework.ok, true);
    if (byFramework.ok) {
      assert.deepEqual(
        byFramework.data.templates.map((entry) => entry.id),
        ["vite-svelte"],
      );
    }
  });

  it("accepts framework-agnostic recipes and rejects React/Vue-only recipes", () => {
    assert.ok(template);
    for (const recipeId of ["biome", "eslint", "storybook", "nanostores", "kyjs", "axios"]) {
      const recipe = getRecipe(recipeId);
      assert.ok(recipe, `${recipeId} should be registered`);
      assert.ok(isRecipeCompatible(recipe, template), `${recipeId} should support vite-svelte`);
    }

    for (const recipeId of ["mui", "antd", "shadcn-ui", "zustand", "pinia", "nuxt-ui"]) {
      const recipe = getRecipe(recipeId);
      assert.ok(recipe, `${recipeId} should be registered`);
      assert.ok(
        !isRecipeCompatible(recipe, template),
        `${recipeId} must not be offered to vite-svelte`,
      );
    }
  });

  it("validates with the default client recipes", () => {
    assert.ok(template);
    const recipeIds = withDefaultRecipes(template.scope, []);
    assert.deepEqual(recipeIds, ["client-shared-pieces"]);
    const validation = validateScaffoldConfig({
      projectName: "svelte-app",
      templateId: "vite-svelte",
      recipeIds,
    });
    assert.deepEqual(validation, { valid: true, errors: [] });
  });
});
