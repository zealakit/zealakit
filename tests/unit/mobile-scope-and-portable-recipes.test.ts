import "../register.js";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";

import {
  getRecipe,
  getStepOptions,
  getTemplate,
  PACKAGE_ROOT,
  SCOPES,
  STEPS_BY_SCOPE,
  UI_FRAMEWORKS,
} from "@zealakit/core/internal";

import { docsLayoutForTemplate } from "../../internal/core/src/scaffold/docs-profile.js";

describe("mobile scope and portable recipes foundation", () => {
  it("registers mobile scope and react-native UI framework", () => {
    assert.ok(SCOPES.includes("mobile"));
    assert.ok(UI_FRAMEWORKS.includes("react-native"));

    const mobileSteps = STEPS_BY_SCOPE.mobile;
    assert.ok(mobileSteps.length > 0);
    const rnTemplate = getTemplate("react-native");
    assert.ok(rnTemplate);
    assert.equal(
      mobileSteps.some((step) => step.kind === "select" && step.category === "orm"),
      false,
      "mobile wizard must not prompt ORMs",
    );
    const uiStep = mobileSteps.find((step) => step.kind === "select" && step.category === "ui");
    const cssStep = mobileSteps.find((step) => step.kind === "select" && step.category === "css");
    assert.ok(uiStep && uiStep.kind === "select");
    assert.ok(cssStep && cssStep.kind === "select");
    assert.equal(cssStep.when, "no-ui");
    assert.deepEqual(
      getStepOptions(uiStep, rnTemplate).map((r: { id: string }) => r.id),
      ["react-native-reusables"],
    );
    assert.deepEqual(
      getStepOptions(cssStep, rnTemplate).map((r: { id: string }) => r.id),
      ["nativewind"],
    );
    const fetcherStep = mobileSteps.find(
      (step) => step.kind === "select" && step.category === "fetcher",
    );
    assert.ok(fetcherStep && fetcherStep.kind === "select");
    assert.deepEqual(
      getStepOptions(fetcherStep, rnTemplate)
        .map((r: { id: string }) => r.id)
        .sort(),
      ["axios", "kyjs"],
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

    for (const portable of ["axios", "kyjs", "zustand", "hookform-zod"]) {
      const recipe = getRecipe(portable);
      assert.ok(recipe, `${portable} should exist`);
      assert.ok(
        recipe.supportedScopes === "all" || recipe.supportedScopes.includes("mobile"),
        `${portable} should support mobile scope`,
      );
    }
  });

  it("ships runtime-safe TokenStorage adapter in axios fetcher without unconditional localStorage", () => {
    const fetcherPath = path.join(
      PACKAGE_ROOT,
      "recipes/node/axios/overlays/react-native/src/libs/fetcher/index.ts",
    );
    const content = fs.readFileSync(fetcherPath, "utf8");
    assert.match(content, /typeof globalThis\.localStorage !== "undefined"/);
    assert.match(content, /export function configureTokenStorage/);
    assert.match(content, /export function configureApiBaseUrl/);
    assert.doesNotMatch(content, /(?<!globalThis\.)\blocalStorage\.(?:getItem|setItem)/);
  });
});
