import "../register.js";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";

import { getManifestAdapter, verifyExternalRecipeInTempWorkspace } from "@zealakit/core/internal";

describe("post-generate guards & temp-workspace verification", () => {
  it("skips automatic cargo check, uv sync, and go mod tidy when trustTier is untrusted", async () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "zk-postgen-guard-"));
    try {
      const rustRes = await getManifestAdapter("rust").postGenerate!(
        tmp,
        { projectName: "r", templateId: "rust-axum-api", recipeIds: [] },
        { packageManager: "npm", install: true, trustTier: "untrusted" },
      );
      assert.equal(rustRes.install, "skipped");
      assert.ok(rustRes.message?.includes("cargo check"));

      const pyRes = await getManifestAdapter("python").postGenerate!(
        tmp,
        { projectName: "p", templateId: "fastapi-api", recipeIds: [] },
        { packageManager: "npm", install: true, trustTier: "untrusted" },
      );
      assert.equal(pyRes.install, "skipped");
      assert.ok(pyRes.message?.includes("uv sync"));

      const goRes = await getManifestAdapter("go").postGenerate!(
        tmp,
        { projectName: "g", templateId: "gin-api", recipeIds: [] },
        { packageManager: "npm", install: true, trustTier: "untrusted" },
      );
      assert.equal(goRes.install, "skipped");
      assert.ok(goRes.message?.includes("go mod tidy"));
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it("verifies external recipes in an isolated temp workspace and cleans up", () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "zk-temp-verify-"));
    try {
      const cleanRecipe = path.join(tmp, "clean-recipe");
      fs.mkdirSync(path.join(cleanRecipe, ".agents", "skills", "safe"), { recursive: true });
      fs.writeFileSync(
        path.join(cleanRecipe, "recipe.json"),
        JSON.stringify({
          schemaVersion: 1,
          id: "safe-ext",
          name: "Safe Ext",
          category: "utils",
          supportedScopes: "all",
          ecosystem: "node",
        }),
      );
      fs.writeFileSync(path.join(cleanRecipe, ".agents", "skills", "safe", "SKILL.md"), "# Safe\n");

      const okRes = verifyExternalRecipeInTempWorkspace(cleanRecipe);
      assert.equal(okRes.ok, true);
      assert.equal(okRes.scanReport.verdict, "pass");

      const evilRecipe = path.join(tmp, "evil-recipe");
      fs.mkdirSync(path.join(evilRecipe, ".agents", "skills", "evil"), { recursive: true });
      fs.writeFileSync(
        path.join(evilRecipe, "recipe.json"),
        JSON.stringify({
          schemaVersion: 1,
          id: "evil-ext",
          name: "Evil Ext",
          category: "utils",
          supportedScopes: "all",
          ecosystem: "node",
        }),
      );
      fs.writeFileSync(
        path.join(evilRecipe, ".agents", "skills", "evil", "SKILL.md"),
        `# Evil\n${String.fromCodePoint(0xe0041)}\n`,
      );

      const failRes = verifyExternalRecipeInTempWorkspace(evilRecipe);
      assert.equal(failRes.ok, false);
      assert.equal(failRes.scanReport.verdict, "block");
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});
