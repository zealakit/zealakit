import "../register.js";
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  checkRecipeCompatibility,
  getInfo,
  getRecipe,
  getTemplate,
  isRecipeCompatible,
  validateScaffoldConfig,
} from "@zealakit/core/internal";

const templateIds = ["stdlib-api", "gin-api", "stdlib-worker"];

const goRecipes = [
  {
    id: "postgres",
    name: "PostgreSQL",
    goModules: { "github.com/jackc/pgx/v5": "v5.7.4" },
  },
  {
    id: "mysql",
    name: "MySQL",
    goModules: { "github.com/go-sql-driver/mysql": "v1.9.3" },
  },
  {
    id: "mongodb",
    name: "MongoDB",
    goModules: { "go.mongodb.org/mongo-driver/v2": "v2.8.2" },
  },
] as const;

describe("Go recipe registration", () => {
  it("registers all Go recipes in registration order", () => {
    const goIds = getInfo()
      .data.recipes.filter((recipe) => recipe.ecosystem === "go")
      .map((recipe) => recipe.id);
    assert.deepEqual(goIds, [
      "postgres",
      "mysql",
      "mongodb",
      "docker-go",
      "docs-go",
      "github-actions-go",
      "goose",
      "sqlc",
      "redis",
      "eventbus-go",
      "eventbus-redis-go",
      "grpc-go",
      "realtime-go",
      "go-auth",
    ]);
  });

  for (const expected of goRecipes) {
    it(`registers ${expected.id} with Go metadata`, () => {
      const recipe = getRecipe(expected.id);
      assert.ok(recipe);
      assert.equal(recipe.name, expected.name);
      assert.equal(recipe.ecosystem, "go");
      assert.equal(recipe.path, `go/${expected.id}`);
      assert.deepEqual(recipe.supportedScopes, ["server", "infrastructure"]);
      assert.equal(recipe.category, "infrastructure");
      assert.equal(recipe.exclusive, true);
    });

    it(`exposes ${expected.id} through Info metadata`, () => {
      const info = getInfo({ recipeId: expected.id });
      assert.deepEqual(
        info.data.recipes.map((recipe) => recipe.id),
        [expected.id],
      );
      const metadata = info.data.recipes[0];
      assert.ok(metadata);
      assert.equal(metadata.ecosystem, "go");
      assert.deepEqual(metadata.templates, templateIds);
      assert.deepEqual(metadata.incompatibleTemplates, []);
      assert.deepEqual(metadata.goModules, expected.goModules);
      assert.ok(metadata.transformedFiles["go.mod"] === undefined);
      assert.ok(metadata.hasAgentEntry);
    });
  }

  it("keeps database recipes mutually exclusive", () => {
    const validation = validateScaffoldConfig({
      projectName: "database-conflict",
      templateId: "stdlib-api",
      recipeIds: ["postgres", "mysql"],
    });
    assert.equal(validation.valid, false);
    assert.match(validation.errors.join("\n"), /exclusive|conflict/i);

    const mongoConflict = validateScaffoldConfig({
      projectName: "database-conflict-mongo",
      templateId: "stdlib-api",
      recipeIds: ["postgres", "mongodb"],
    });
    assert.equal(mongoConflict.valid, false);
    assert.match(mongoConflict.errors.join("\n"), /exclusive|conflict/i);
  });
});

describe("Go recipe compatibility", () => {
  for (const expected of goRecipes) {
    it(`${expected.id} supports every Go template and rejects Node templates`, () => {
      const recipe = getRecipe(expected.id);
      assert.ok(recipe);
      for (const templateId of templateIds) {
        const template = getTemplate(templateId);
        assert.ok(template);
        assert.ok(isRecipeCompatible(recipe, template), templateId);
      }
      for (const templateId of ["nest", "hono", "vite-react", "next"]) {
        const template = getTemplate(templateId);
        assert.ok(template);
        assert.equal(isRecipeCompatible(recipe, template), false);
        assert.equal(checkRecipeCompatibility(recipe, template)?.code, "ecosystem");
      }
    });
  }
});
