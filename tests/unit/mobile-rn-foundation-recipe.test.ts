import "../register.js";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, describe, it } from "node:test";

import {
  applyAddPlan,
  buildScaffoldPlan,
  checkProjectStructure,
  executeScaffoldPlan,
  getInfo,
  getRecipe,
  PACKAGE_ROOT,
  planAddRecipes,
  withDefaultRecipes,
} from "@zealakit/core/internal";

const workRoot = fs.mkdtempSync(path.join(os.tmpdir(), "zealakit-rn-foundation-"));
after(() => fs.rmSync(workRoot, { recursive: true, force: true }));
let counter = 0;
const tmp = () => fs.mkdtempSync(path.join(workRoot, `case-${++counter}-`));
const OXFMT_BIN = path.join(PACKAGE_ROOT, "node_modules/.bin/oxfmt");

describe("default zealakit-rn-foundation recipe for react-native", () => {
  it("registers zealakit-rn-foundation as a mobile react-native default recipe", () => {
    const recipe = getRecipe("zealakit-rn-foundation");
    assert.ok(recipe);
    assert.equal(recipe.default, true);
    assert.equal(recipe.exclusive, false);
    assert.equal(recipe.category, "utils");
    assert.deepEqual(recipe.supportedScopes, ["mobile"]);
    assert.deepEqual(recipe.uiFrameworks, ["react-native"]);
    assert.equal(
      recipe.manifest.ecosystem === "node" && recipe.manifest.packages?.["@zealakit/rn-foundation"],
      "1.0.0-beta.1",
    );

    const rnInfo = getInfo({ templateId: "react-native" });
    const rnMeta = rnInfo.data.templates.find((t) => t.id === "react-native");
    assert.ok(rnMeta);
    assert.deepEqual(rnMeta.defaultRecipes, ["zealakit-rn-foundation"]);

    for (const otherTemplate of ["vite-react", "next", "hono"]) {
      const otherInfo = getInfo({ templateId: otherTemplate });
      const otherMeta = otherInfo.data.templates.find((t) => t.id === otherTemplate);
      assert.ok(otherMeta);
      assert.equal(otherMeta.defaultRecipes.includes("zealakit-rn-foundation"), false);
    }

    assert.deepEqual(withDefaultRecipes("mobile", [], "node", "react-native"), [
      "zealakit-rn-foundation",
    ]);
    assert.deepEqual(withDefaultRecipes("mobile", [], "node", null), []);
    assert.deepEqual(withDefaultRecipes("mobile", [], "node", "lynx" as never), []);
  });

  it("auto-injects @zealakit/rn-foundation, OverlayProvider, and skill into default react-native scaffold", async () => {
    const projectDir = path.join(tmp(), "rn-default");
    const plan = buildScaffoldPlan(
      {
        projectName: "rn-default",
        templateId: "react-native",
        recipeIds: ["oxc"],
      },
      projectDir,
      { requestedRecipeIds: ["oxc"] },
    );
    assert.deepEqual(plan.blockers, []);
    assert.ok(plan.config.recipeIds.includes("zealakit-rn-foundation"));
    assert.ok(plan.autoInjected.includes("zealakit-rn-foundation"));

    await executeScaffoldPlan(plan);

    const pkg = JSON.parse(fs.readFileSync(path.join(projectDir, "package.json"), "utf-8")) as {
      dependencies: Record<string, string>;
    };
    assert.equal(pkg.dependencies["@zealakit/rn-foundation"], "1.0.0-beta.1");

    const appIndex = fs.readFileSync(path.join(projectDir, "src/app/index.tsx"), "utf-8");
    assert.match(
      appIndex,
      /import \{ NavigationContainer \} from "@react-navigation\/native";\nimport \{ OverlayProvider \} from "@zealakit\/rn-foundation\/overlay";/,
    );
    assert.match(
      appIndex,
      /<OverlayProvider>\n          <RootNavigator \/>\n        <\/OverlayProvider>/,
    );

    const fmtCheck = spawnSync(OXFMT_BIN, ["--check", "src/app/index.tsx"], {
      cwd: projectDir,
      encoding: "utf-8",
    });
    assert.equal(fmtCheck.status, 0, fmtCheck.stdout + fmtCheck.stderr);

    assert.ok(
      fs.existsSync(path.join(projectDir, ".agents/skills/zealakit-rn-foundation/SKILL.md")),
    );
    assert.match(
      fs.readFileSync(path.join(projectDir, "AGENTS.md"), "utf-8"),
      /zealakit-rn-foundation/,
    );

    const report = checkProjectStructure(projectDir);
    assert.equal(report.summary.errors, 0, JSON.stringify(report.diagnostics));
  });

  it("composes cleanly with nativewind, react-native-reusables, and tanstack-query without formatting or transform conflicts", async () => {
    for (const extraRecipes of [
      ["oxc", "nativewind"],
      ["oxc", "react-native-reusables"],
      ["oxc", "tanstack-query"],
    ]) {
      const projectDir = path.join(tmp(), `rn-compose-${extraRecipes[1]}`);
      const plan = buildScaffoldPlan(
        {
          projectName: `rn-compose-${extraRecipes[1]}`,
          templateId: "react-native",
          recipeIds: extraRecipes,
        },
        projectDir,
      );
      assert.deepEqual(plan.blockers, []);
      await executeScaffoldPlan(plan);

      const appIndex = fs.readFileSync(path.join(projectDir, "src/app/index.tsx"), "utf-8");
      if (extraRecipes.includes("tanstack-query")) {
        assert.match(
          appIndex,
          /<OverlayProvider>\n          <QueryProvider>\n            <RootNavigator \/>\n          <\/QueryProvider>\n        <\/OverlayProvider>/,
        );
      } else {
        assert.match(appIndex, /import "\.\.\/\.\.\/global\.css";/);
        assert.match(
          appIndex,
          /<OverlayProvider>\n          <RootNavigator \/>\n        <\/OverlayProvider>/,
        );
      }

      const fmtCheck = spawnSync(OXFMT_BIN, ["--check", "src/app/index.tsx"], {
        cwd: projectDir,
        encoding: "utf-8",
      });
      assert.equal(
        fmtCheck.status,
        0,
        `${extraRecipes.join(",")}: ${fmtCheck.stdout}${fmtCheck.stderr}`,
      );

      const pkg = JSON.parse(fs.readFileSync(path.join(projectDir, "package.json"), "utf-8")) as {
        dependencies: Record<string, string>;
      };
      assert.equal(pkg.dependencies["@zealakit/rn-foundation"], "1.0.0-beta.1");

      const report = checkProjectStructure(projectDir);
      assert.equal(report.summary.errors, 0, JSON.stringify(report.diagnostics));
    }
  });

  it("is idempotent when zealakit add zealakit-rn-foundation runs on a fresh react-native project", async () => {
    const projectDir = path.join(tmp(), "rn-idempotent");
    const plan = buildScaffoldPlan(
      {
        projectName: "rn-idempotent",
        templateId: "react-native",
        recipeIds: ["oxc"],
      },
      projectDir,
    );
    await executeScaffoldPlan(plan);

    const addPlan = planAddRecipes(projectDir, ["zealakit-rn-foundation"]);
    assert.deepEqual(addPlan.blockers, []);
    assert.deepEqual(addPlan.added, []);
    assert.deepEqual(addPlan.alreadyApplied, ["zealakit-rn-foundation"]);
    assert.deepEqual(addPlan.changes, []);
  });

  it("upgrades a legacy react-native project via zealakit add zealakit-rn-foundation without corrupting unrelated adds", async () => {
    // Simulate a pre-existing react-native project created before zealakit-rn-foundation was a default
    const legacyDir = path.join(tmp(), "rn-legacy");
    const legacyPlan = buildScaffoldPlan(
      {
        projectName: "rn-legacy",
        templateId: "react-native",
        recipeIds: ["oxc"],
      },
      legacyDir,
      { includeDefaults: false },
    );
    await executeScaffoldPlan(legacyPlan);

    // Adding an unrelated recipe (zustand) must NOT silently inject zealakit-rn-foundation into manifest
    const zustandPlan = planAddRecipes(legacyDir, ["zustand"]);
    assert.deepEqual(zustandPlan.blockers, []);
    assert.equal(zustandPlan.autoInjected.includes("zealakit-rn-foundation"), false);

    // Explicitly adding zealakit-rn-foundation applies all real files, deps, and transforms
    const addPlan = planAddRecipes(legacyDir, ["zealakit-rn-foundation"]);
    assert.deepEqual(addPlan.blockers, []);
    assert.deepEqual(addPlan.added, ["zealakit-rn-foundation"]);
    assert.ok(addPlan.changes.some((c) => c.path === "src/app/index.tsx"));
    assert.ok(
      addPlan.changes.some((c) => c.path === ".agents/skills/zealakit-rn-foundation/SKILL.md"),
    );

    applyAddPlan(addPlan);

    const pkg = JSON.parse(fs.readFileSync(path.join(legacyDir, "package.json"), "utf-8")) as {
      dependencies: Record<string, string>;
    };
    assert.equal(pkg.dependencies["@zealakit/rn-foundation"], "1.0.0-beta.1");

    const appIndex = fs.readFileSync(path.join(legacyDir, "src/app/index.tsx"), "utf-8");
    assert.match(
      appIndex,
      /<OverlayProvider>\n          <RootNavigator \/>\n        <\/OverlayProvider>/,
    );
    assert.ok(
      fs.existsSync(path.join(legacyDir, ".agents/skills/zealakit-rn-foundation/SKILL.md")),
    );
    assert.match(
      fs.readFileSync(path.join(legacyDir, "AGENTS.md"), "utf-8"),
      /zealakit-rn-foundation/,
    );

    const report = checkProjectStructure(legacyDir);
    assert.equal(report.summary.errors, 0, JSON.stringify(report.diagnostics));
  });
});
