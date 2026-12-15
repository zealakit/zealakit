import "../register.js";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";

import {
  getRecipe,
  PACKAGE_ROOT,
  SCOPES,
  STEPS_BY_SCOPE,
  UI_FRAMEWORKS,
} from "@zealakit/core/internal";

import { docsLayoutForTemplate } from "../../packages/core/src/scaffold/docs-profile.js";

describe("mobile scope and portable recipes foundation", () => {
  it("registers mobile scope and react-native / lynx UI frameworks", () => {
    assert.ok(SCOPES.includes("mobile"));
    assert.ok(UI_FRAMEWORKS.includes("react-native"));
    assert.ok(UI_FRAMEWORKS.includes("lynx"));

    const mobileSteps = STEPS_BY_SCOPE.mobile;
    assert.ok(mobileSteps.length > 0);
    assert.equal(
      mobileSteps.some(
        (step) =>
          step.kind === "select" &&
          (step.category === "ui" || step.category === "css" || step.category === "orm"),
      ),
      false,
      "mobile wizard must not prompt web UI kits, CSS frameworks, or ORMs",
    );
    assert.equal(
      mobileSteps.some((step) => step.kind === "multiselect" && step.promptGroup === "dev-tools"),
      false,
      "mobile wizard must not prompt web dev-tools like Storybook",
    );
  });

  it("maps mobile scope to 'app' docs layout", () => {
    assert.equal(
      docsLayoutForTemplate({
        id: "mock-mobile",
        name: "Mock Mobile",
        label: "Mock Mobile",
        description: "Mock mobile template",
        scope: "mobile",
        ecosystem: "node",
        uiFramework: "react-native",
        path: "node/mock-mobile",
      }),
      "app",
    );
  });

  it("keeps browser/Wasm/DOM recipes excluded from mobile while enabling portable JS/TS recipes", () => {
    for (const excluded of [
      "client-shared-pieces",
      "kyjs",
      "vitest",
      "shadcn-ui",
      "tailwindcss",
      "tauri-shell",
      "zealakit-headless-kit",
      "zealakit-media",
      "zealakit-pdf",
    ]) {
      const recipe = getRecipe(excluded);
      assert.ok(recipe, `${excluded} should exist`);
      assert.notEqual(recipe.supportedScopes, "all", `${excluded} must not use 'all' scopes`);
      assert.equal(
        recipe.supportedScopes.includes("mobile"),
        false,
        `${excluded} must exclude mobile scope`,
      );
    }

    for (const portable of ["axios", "zustand", "hookform-zod"]) {
      const recipe = getRecipe(portable);
      assert.ok(recipe, `${portable} should exist`);
      assert.ok(
        recipe.supportedScopes === "all" || recipe.supportedScopes.includes("mobile"),
        `${portable} should support mobile scope`,
      );
    }
  });

  it("ships runtime-safe TokenStorage adapter in axios fetcher without unconditional localStorage", () => {
    const fetcherPath = path.join(PACKAGE_ROOT, "recipes/node/axios/src/lib/fetcher/index.ts");
    const content = fs.readFileSync(fetcherPath, "utf8");
    assert.match(content, /typeof globalThis\.localStorage !== "undefined"/);
    assert.match(content, /export function configureTokenStorage/);
    assert.match(content, /export function configureApiBaseUrl/);
    assert.doesNotMatch(content, /(?<!globalThis\.)\blocalStorage\.(?:getItem|setItem)/);
  });
});
