import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, it } from "node:test";

import {
  buildScaffoldPlan,
  checkProjectStructure,
  executeScaffoldPlan,
  getStepOptions,
  planIsReady,
  queryMetadata,
  shouldRunStep,
  STEPS_BY_SCOPE,
} from "@zealakit/core/internal";
import { registerNodeEcosystem } from "@zealakit/ecosystem-node";

registerNodeEcosystem();

const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "zealakit-modular-ui-"));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe("segmented 3+4 zealakit-headless-ui, parity & 3-layer wizard UX (Plan 33-2)", () => {
  it("supports Vue and Svelte base parity plus dialog/sheet/toast across all 4 CSS modes", async () => {
    for (const [templateId, ext, srcDir] of [
      ["vite-react", ".tsx", "src"],
      ["vite-vue", ".vue", "src"],
      ["vite-svelte", ".svelte", "src"],
    ] as const) {
      for (const cssRecipe of ["tailwindcss", "unocss", "sass", undefined] as const) {
        const base = makeTempDir();
        const plan = buildScaffoldPlan(
          {
            projectName: `m-${templateId}-${cssRecipe ?? "none"}`,
            templateId,
            recipeIds: [
              "zealakit-ui-base",
              "zealakit-overlay",
              "zealakit-notice",
              ...(cssRecipe ? [cssRecipe] : []),
            ],
          },
          base,
        );
        assert.ok(planIsReady(plan), plan.blockers.join("; "));
        const appDir = await executeScaffoldPlan(plan);
        const uiDir = path.join(appDir, srcDir, "components/ui");
        for (const name of [
          "button",
          "input",
          "textarea",
          "badge",
          "card",
          "field-error",
          "dialog",
          "sheet",
          "toast",
        ]) {
          assert.ok(
            fs.existsSync(path.join(uiDir, `${name}${ext}`)),
            `${templateId}/${cssRecipe}: missing ${name}${ext}`,
          );
        }
        const buttonSrc = fs.readFileSync(path.join(uiDir, `button${ext}`), "utf-8");
        assert.match(buttonSrc, /secondary/);
        assert.match(buttonSrc, /icon/);
        const inputSrc = fs.readFileSync(path.join(uiDir, `input${ext}`), "utf-8");
        assert.match(inputSrc, /invalid/);

        const sheetSrc = fs.readFileSync(path.join(uiDir, `sheet${ext}`), "utf-8");
        assert.equal(/cms-sheet-enter|border-border-strong/.test(sheetSrc), false);

        const check = checkProjectStructure(appDir, { strict: true });
        const sizeIssues = check.diagnostics.filter((d) => d.code === "ARCH_FILE_SIZE_EXCEEDED");
        assert.equal(
          sizeIssues.length,
          0,
          `${templateId}/${cssRecipe}: generated files exceeded SLOC budget: ${sizeIssues.map((d) => d.path).join(", ")}`,
        );
      }
    }
  });

  it("surfaces recipes via component keywords (sheet -> overlay, toast -> notice, badge -> ui-base)", () => {
    for (const [query, expected] of [
      ["sheet", "zealakit-overlay"],
      ["toast", "zealakit-notice"],
      ["badge", "zealakit-ui-base"],
    ] as const) {
      const res = queryMetadata({ query });
      assert.equal(res.ok, true);
      if (res.ok) {
        assert.ok(
          res.data.recipes.some((r) => r.id === expected),
          `query '${query}' should include '${expected}'`,
        );
      }
    }
  });

  it("gates the 3-layer zealakit-primitives multiselect step exclusively behind zealakit-ui-base", () => {
    const primStep = STEPS_BY_SCOPE.client.find(
      (s) => s.kind === "multiselect" && s.promptGroup === "zealakit-primitives",
    );
    assert.ok(
      primStep && primStep.kind === "multiselect",
      "missing zealakit-primitives multiselect step",
    );
    assert.equal(primStep.when, "ui-base");
    assert.equal(shouldRunStep(primStep, []), false);
    assert.equal(shouldRunStep(primStep, ["shadcn-ui"]), false);
    assert.equal(shouldRunStep(primStep, ["zealakit-headless-kit"]), false);
    assert.equal(shouldRunStep(primStep, ["zealakit-ui-base"]), true);

    const dummyTpl = {
      id: "vite-react",
      name: "Vite React",
      label: "Vite React",
      scope: "client" as const,
      uiFramework: "react" as const,
      description: "",
      path: "node/vite-react",
    };
    const options = getStepOptions(primStep, dummyTpl).map((r) => r.id);
    assert.equal(options.length, 10);
    assert.ok(options.includes("zealakit-overlay"));
    assert.ok(options.includes("zealakit-datagrid"));
  });
});
