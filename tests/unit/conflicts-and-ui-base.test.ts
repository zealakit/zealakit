import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, it } from "node:test";

import {
  applyAddPlan,
  buildScaffoldPlan,
  executeScaffoldPlan,
  planAddRecipes,
  planIsReady,
  validateRecipeConflicts,
} from "@zealakit/core/internal";
import { registerNodeEcosystem } from "@zealakit/ecosystem-node";

registerNodeEcosystem();

const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "zealakit-uibase-"));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe("cross-category conflictsWith, zealakit-ui-base & isolated barrel (Plan 33-1)", () => {
  it("enforces symmetric cross-category conflictsWith between Zealakit UI wrappers and third-party UI kits", () => {
    assert.equal(validateRecipeConflicts(["shadcn-ui", "zealakit-ui-base"]).valid, false);
    assert.equal(validateRecipeConflicts(["zealakit-ui-base", "shadcn-ui"]).valid, false);
    assert.equal(validateRecipeConflicts(["shadcn-vue", "zealakit-headless-kit"]).valid, false);
    assert.equal(
      validateRecipeConflicts(["zealakit-ui-base", "zealakit-headless-kit"]).valid,
      false,
    );
    assert.equal(validateRecipeConflicts(["shadcn-ui", "zealakit-datagrid"]).valid, true);
  });

  it("scaffolds zealakit-ui-base alone with zero @zealakit/* primitive packages", async () => {
    const base = makeTempDir();
    const plan = buildScaffoldPlan(
      {
        projectName: "lean-base",
        templateId: "vite-react",
        recipeIds: ["zealakit-ui-base", "tailwindcss"],
      },
      base,
    );
    assert.ok(planIsReady(plan), plan.blockers.join("; "));
    const deps = Object.keys(plan.packages.dependencies);
    assert.equal(
      deps.filter((d) => d.startsWith("@zealakit/")).length,
      0,
      `zealakit-ui-base must install 0 @zealakit/* deps, got: ${deps.join(", ")}`,
    );
    assert.ok(deps.includes("class-variance-authority"));
    assert.ok(deps.includes("clsx"));
    assert.ok(deps.includes("lucide-react"));

    const appDir = await executeScaffoldPlan(plan);
    const uiDir = path.join(appDir, "src/components/ui");
    const files = new Set(fs.readdirSync(uiDir));
    for (const expected of [
      "badge.tsx",
      "button.tsx",
      "card.tsx",
      "checkbox.tsx",
      "field-error.tsx",
      "index.ts",
      "input.tsx",
      "radio-group.tsx",
      "textarea.tsx",
      "zealakit.generated.ts",
    ]) {
      assert.ok(files.has(expected), `missing ${expected}`);
    }
    assert.equal(files.has("datagrid.tsx"), false);
    assert.equal(files.has("calendar.tsx"), false);
    assert.equal(files.has("overlay.tsx"), false);
    assert.equal(
      fs.readFileSync(path.join(uiDir, "index.ts"), "utf-8").trim(),
      'export * from "./zealakit.generated";',
    );
  });

  it("emits ONLY base + installed primitive wrappers and merges incremental zealakit add without conflicts", async () => {
    const base = makeTempDir();
    const plan = buildScaffoldPlan(
      {
        projectName: "selective-ui",
        templateId: "vite-react",
        recipeIds: ["zealakit-ui-base", "zealakit-overlay", "tailwindcss"],
      },
      base,
    );
    assert.ok(planIsReady(plan), plan.blockers.join("; "));
    const appDir = await executeScaffoldPlan(plan);
    const uiDir = path.join(appDir, "src/components/ui");
    assert.ok(fs.existsSync(path.join(uiDir, "overlay.tsx")));
    assert.ok(fs.existsSync(path.join(uiDir, "dialog.tsx")));
    assert.ok(fs.existsSync(path.join(uiDir, "sheet.tsx")));
    assert.equal(fs.existsSync(path.join(uiDir, "calendar.tsx")), false);
    assert.equal(fs.existsSync(path.join(uiDir, "datagrid.tsx")), false);

    // Simulate user customizing components/ui/index.ts
    const indexPath = path.join(uiDir, "index.ts");
    const customBarrel =
      'export * from "./zealakit.generated";\nexport * from "./keyword-input";\n';
    fs.writeFileSync(indexPath, customBarrel, "utf-8");

    const addPlan = planAddRecipes(appDir, ["zealakit-chrono"]);
    assert.equal(addPlan.blockers.length, 0, addPlan.blockers.join("; "));
    const conflicts = addPlan.changes.filter((c) => c.kind === "conflict");
    assert.equal(
      conflicts.length,
      0,
      `unexpected conflicts: ${conflicts.map((c) => c.path).join(", ")}`,
    );
    assert.ok(
      addPlan.changes.some(
        (c) => c.path === "src/components/ui/zealakit.generated.ts" && c.kind === "modify",
      ),
    );
    applyAddPlan(addPlan);
    assert.equal(fs.readFileSync(indexPath, "utf-8"), customBarrel);
    assert.ok(fs.existsSync(path.join(uiDir, "calendar.tsx")));
  });

  it("flags conflict when user removes @generated header from zealakit.generated.ts", async () => {
    const base = makeTempDir();
    const plan = buildScaffoldPlan(
      {
        projectName: "tampered-barrel",
        templateId: "vite-react",
        recipeIds: ["zealakit-ui-base", "tailwindcss"],
      },
      base,
    );
    const appDir = await executeScaffoldPlan(plan);
    fs.writeFileSync(
      path.join(appDir, "src/components/ui/zealakit.generated.ts"),
      'export { Button } from "./button";\n',
      "utf-8",
    );

    const addPlan = planAddRecipes(appDir, ["zealakit-notice"]);
    assert.ok(
      addPlan.changes.some(
        (c) => c.path === "src/components/ui/zealakit.generated.ts" && c.kind === "conflict",
      ),
    );
  });

  it("omits barrel files on Nuxt to keep component auto-imports clean", async () => {
    const base = makeTempDir();
    const plan = buildScaffoldPlan(
      {
        projectName: "nuxt-ui-base",
        templateId: "nuxt",
        recipeIds: ["zealakit-ui-base", "tailwindcss"],
      },
      base,
    );
    assert.ok(planIsReady(plan), plan.blockers.join("; "));
    const appDir = await executeScaffoldPlan(plan);
    const uiDir = path.join(appDir, "app/components/ui");
    assert.equal(fs.existsSync(path.join(uiDir, "index.ts")), false);
    assert.equal(fs.existsSync(path.join(uiDir, "zealakit.generated.ts")), false);
    assert.ok(fs.existsSync(path.join(uiDir, "badge.vue")));
  });

  it("keeps legacy zealakit-headless-kit manifests safe without injecting zealakit-ui-base on add", async () => {
    const base = makeTempDir();
    const plan = buildScaffoldPlan(
      {
        projectName: "legacy-kit",
        templateId: "vite-react",
        recipeIds: ["zealakit-headless-kit", "tailwindcss"],
      },
      base,
    );
    assert.ok(planIsReady(plan), plan.blockers.join("; "));
    const appDir = await executeScaffoldPlan(plan);
    const addPlan = planAddRecipes(appDir, ["kyjs"]);
    assert.equal(addPlan.blockers.length, 0);
    assert.equal(addPlan.autoInjected.includes("zealakit-ui-base"), false);
    assert.equal(addPlan.changes.filter((c) => c.kind === "conflict").length, 0);
  });
});
