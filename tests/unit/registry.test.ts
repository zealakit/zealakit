import "../register.js";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";

import {
  getAllRecipes,
  getAllTemplateIds,
  getAllTemplates,
  getNpmManifest,
  getRecipeCategories,
  getRecipeDir,
  getTemplateDir,
  getTemplateOverlayId,
  PACKAGE_ROOT,
  RECIPE_CATEGORIES,
  SCOPES,
  UI_FRAMEWORKS,
} from "@zealakit/core/internal";

const NODE_RECIPE_MODULES_DIR = path.join(
  PACKAGE_ROOT,
  "packages/pack-coding/ecosystems/node/src/registry/recipes",
);
const GO_RECIPE_MODULES_DIR = path.join(
  PACKAGE_ROOT,
  "packages/pack-coding/ecosystems/go/src/registry/recipes",
);
const NON_RECIPE_MODULES = new Set(["index.ts", "define.ts", "shared.ts"]);

const familyKeys = new Set([
  ...getAllTemplateIds(),
  ...getAllTemplateIds().map(getTemplateOverlayId),
]);

function assertAgentsSymlink(dir: string): void {
  if (!fs.existsSync(path.join(dir, ".agents"))) return;
  const cursor = path.join(dir, ".cursor");
  assert.ok(fs.lstatSync(cursor).isSymbolicLink(), `${cursor} must be a symlink`);
  assert.equal(fs.readlinkSync(cursor), ".agents", `${cursor} must point at .agents`);
}

describe("template registry", () => {
  it("advertises only UI frameworks backed by a registered template", () => {
    for (const framework of UI_FRAMEWORKS) {
      assert.ok(
        getAllTemplates().some((template) => template.uiFramework === framework),
        `no registered template uses UI framework '${framework}'`,
      );
    }
  });

  for (const template of getAllTemplates()) {
    it(`template ${template.id} is well-formed`, () => {
      assert.ok((SCOPES as readonly string[]).includes(template.scope));
      if (template.uiFramework) {
        assert.ok((UI_FRAMEWORKS as readonly string[]).includes(template.uiFramework));
      }
      const dir = getTemplateDir(template.id);
      const ecosystem = template.ecosystem ?? "node";
      if (ecosystem === "go") {
        assert.ok(fs.existsSync(path.join(dir, "go.mod")), `go.mod missing for ${template.id}`);
      } else if (ecosystem === "python") {
        assert.ok(
          fs.existsSync(path.join(dir, "pyproject.toml")),
          `pyproject.toml missing for ${template.id}`,
        );
      } else if (ecosystem === "rust") {
        assert.ok(
          fs.existsSync(path.join(dir, "Cargo.toml")) ||
            fs.existsSync(path.join(dir, "src-tauri", "Cargo.toml")),
          `Cargo.toml missing for ${template.id}`,
        );
      } else if (ecosystem === "godot") {
        assert.ok(
          fs.existsSync(path.join(dir, "game/project.godot")),
          `game/project.godot missing for ${template.id}`,
        );
      } else {
        assert.ok(
          fs.existsSync(path.join(dir, "package.json")),
          `package.json missing for ${template.id}`,
        );
      }
      assert.ok(
        fs.existsSync(path.join(dir, ".env.example")),
        `.env.example missing for ${template.id}`,
      );
      assertAgentsSymlink(dir);
    });
  }
});

describe("recipe registry", () => {
  it("has exactly one module per recipe in each ecosystem registry", () => {
    const modulesIn = (dir: string): string[] =>
      fs
        .readdirSync(dir)
        .filter((file) => file.endsWith(".ts") && !NON_RECIPE_MODULES.has(file))
        .map((file) => file.replace(/\.ts$/, ""))
        .sort();
    const recipeIdsIn = (ecosystem: string): string[] =>
      getAllRecipes()
        .filter((recipe) => (recipe.ecosystem ?? "node") === ecosystem)
        .map((recipe) => recipe.id)
        .sort();

    assert.deepEqual(modulesIn(NODE_RECIPE_MODULES_DIR), recipeIdsIn("node"));
    assert.deepEqual(modulesIn(GO_RECIPE_MODULES_DIR), recipeIdsIn("go"));
  });

  for (const recipe of getAllRecipes()) {
    it(`recipe ${recipe.id} is well-formed`, () => {
      assert.ok(fs.existsSync(getRecipeDir(recipe.id)), `recipes/${recipe.id}/ missing`);
      assertAgentsSymlink(getRecipeDir(recipe.id));

      for (const category of getRecipeCategories(recipe)) {
        assert.ok((RECIPE_CATEGORIES as readonly string[]).includes(category), category);
      }
      for (const framework of recipe.uiFrameworks ?? []) {
        assert.ok((UI_FRAMEWORKS as readonly string[]).includes(framework), framework);
      }

      const npm = getNpmManifest(recipe);
      const keyed = {
        fileTransforms: recipe.fileTransforms,
        overlayPackages: npm?.overlayPackages,
        overlayDevDependencies: npm?.overlayDevDependencies,
      };
      for (const [field, map] of Object.entries(keyed)) {
        for (const key of Object.keys(map ?? {})) {
          assert.ok(familyKeys.has(key), `${field}.${key} is not a template or overlay id`);
        }
      }
    });
  }
});
